package com.druidicdata.baseplanner.server;

import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.WeakHashMap;

import net.minecraft.entity.player.EntityPlayer;
import net.minecraft.item.Item;
import net.minecraft.item.ItemStack;
import net.minecraft.nbt.NBTTagCompound;
import net.minecraft.tileentity.TileEntity;
import net.minecraft.util.MathHelper;
import net.minecraft.world.World;
import net.minecraft.world.WorldServer;
import net.minecraft.world.chunk.Chunk;

import com.druidicdata.baseplanner.BasePlanner;

/**
 * The doors, chairs, beds and ladders of a base, which are LittleTiles structures. A file can't hold two things about
 * them: where a door's hinge is (LittleTiles counts it in the whole world, so the planner marks it instead, see
 * {@link #MARK}), and LittleTiles' own item, which breaking one gives. Both are put right as soon as a player is near,
 * however the base came into the world: Build now, Place tiles, WorldEdit or Schematica. LittleTiles is reached
 * through reflection, as it need not be there.
 */
public final class WorkingTiles {

    /** How far down the planner puts a hinge that still counts from its door's main block (detail.js). */
    static final int MARK = -1600000;
    private static final int NEAR = 8;
    private static final String PKG = "com.creativemd.littletiles.";

    private static boolean looked;
    private static Class<?> entity, door;
    private static Method hit, load, hinge, cut, tilesOf, copy, forItem, offset, structureTiles, loaded, saveStructure,
        destroyed, write;
    private static Field structure, main, inStructure, box, te, drop, axis, turns, vx, vy, vz, minX, minY, minZ, maxX,
        maxY, maxZ, corner;
    private static java.lang.reflect.Constructor<?> vec;
    private static Item item;
    private static int most;
    /** What needs no other look. */
    private static final Set<TileEntity> seen = Collections.newSetFromMap(new WeakHashMap<>());

    private WorkingTiles() {}

    static synchronized boolean here() {
        if (!looked) {
            looked = true;
            if (Tiler.block() != null) try {
                find();
            } catch (ReflectiveOperationException | LinkageError e) {
                entity = null;
                BasePlanner.LOG.error("This LittleTiles is not one whose doors we know: they will not open", e);
            }
        }
        return entity != null;
    }

    private static void find() throws ReflectiveOperationException {
        Class<?> tile = Class.forName(PKG + "common.utils.LittleTile"),
            v = Class.forName(PKG + "common.utils.small.LittleTileVec"),
            b = Class.forName(PKG + "common.utils.small.LittleTileBox"),
            s = Class.forName(PKG + "common.structure.LittleStructure"),
            e = Class.forName(PKG + "common.tileentity.TileEntityLittleTiles");
        door = Class.forName(PKG + "common.structure.LittleDoor");
        tilesOf = e.getMethod("getTiles");
        copy = tile.getMethod("copy");
        forItem = tile.getMethod("saveTileForItem", NBTTagCompound.class);
        structure = tile.getField("structure");
        main = tile.getField("isMainBlock");
        inStructure = tile.getField("isStructureBlock");
        box = tile.getField("boundingBox");
        corner = tile.getField("cornerVec");
        te = tile.getField("te");
        offset = b.getMethod("addOffset", v);
        minX = b.getField("minX");
        minY = b.getField("minY");
        minZ = b.getField("minZ");
        vec = v.getConstructor(int.class, int.class, int.class);
        vx = v.getField("x");
        vy = v.getField("y");
        vz = v.getField("z");
        structureTiles = s.getMethod("getTiles");
        loaded = s.getMethod("hasLoaded");
        saveStructure = s.getMethod("writeToNBT", NBTTagCompound.class);
        destroyed = s.getMethod("onLittleTileDestory", e);
        drop = s.getField("dropStack");
        axis = door.getField("axisVec");
        turns = door.getField("axis");
        hinge = door.getMethod("getAxisVec");
        hit = e.getMethod("getHitTile", EntityPlayer.class);
        load = tile.getMethod("checkForStructure");
        cut = tile.getMethod("getCutoutInfo");
        maxX = b.getField("maxX");
        maxY = b.getField("maxY");
        maxZ = b.getField("maxZ");
        write = Class.forName(PKG + "common.items.ItemRecipe")
            .getMethod("writeTiles", NBTTagCompound.class, List.class);
        item = (Item) Class.forName("com.creativemd.littletiles.LittleTiles")
            .getField("multiTiles")
            .get(null);
        most = Class.forName(PKG + "LittleTilesConfig")
            .getField("maxRecipeTiles")
            .getInt(null);
        entity = e;
    }

    static void clear() {
        seen.clear();
    }

    /** Looks at the LittleTiles blocks round every player. */
    static void tick(List<?> players) {
        if (players.isEmpty() || !here()) return;
        for (Object o : players) {
            EntityPlayer p = (EntityPlayer) o;
            if (!(p.worldObj instanceof WorldServer)) continue;
            int px = MathHelper.floor_double(p.posX), py = MathHelper.floor_double(p.posY),
                pz = MathHelper.floor_double(p.posZ);
            List<TileEntity> found = new ArrayList<>();
            for (int cx = px - NEAR >> 4; cx <= px + NEAR >> 4; cx++)
                for (int cz = pz - NEAR >> 4; cz <= pz + NEAR >> 4; cz++) {
                    if (!((WorldServer) p.worldObj).theChunkProviderServer.chunkExists(cx, cz)) continue;
                    Chunk c = p.worldObj.getChunkFromChunkCoords(cx, cz);
                    for (Object t : c.chunkTileEntityMap.values()) if (t.getClass() == entity) {
                        TileEntity e = (TileEntity) t;
                        if (Math.abs(e.xCoord - px) <= NEAR && Math.abs(e.yCoord - py) <= NEAR
                            && Math.abs(e.zCoord - pz) <= NEAR
                            && !seen.contains(e)) found.add(e);
                    }
                }
            for (TileEntity e : found) if (settle(p.worldObj, e)) seen.add(e);
        }
    }

    // Puts right what this block has the main tile of; false while some of its other blocks are not there yet
    private static boolean settle(World world, TileEntity e) {
        try {
            boolean all = true, changed = false;
            for (Object t : ((List<?>) tilesOf.invoke(e)).toArray()) {
                Object s = structure.get(t);
                if (s == null || !main.getBoolean(t)) continue;
                if (door.isInstance(s)) {
                    Object a = axis.get(s);
                    if (a != null && vy.getInt(a) < MARK / 2) {
                        vx.setInt(a, vx.getInt(a) + 16 * e.xCoord);
                        vy.setInt(a, vy.getInt(a) + 16 * e.yCoord - MARK);
                        vz.setInt(a, vz.getInt(a) + 16 * e.zCoord);
                        changed = true;
                    }
                }
                ItemStack d = (ItemStack) drop.get(s);
                if (d != null && d.getItem() == item) continue;
                if (!(Boolean) loaded.invoke(s)) {
                    all = false;
                    continue;
                }
                ItemStack own = item(s);
                if (own == null) continue;
                drop.set(s, own);
                changed = true;
            }
            if (changed) {
                e.markDirty();
                world.markBlockForUpdate(e.xCoord, e.yCoord, e.zCoord);
            }
            return all;
        } catch (ReflectiveOperationException | RuntimeException x) {
            BasePlanner.LOG.error("Could not look at the tiles at " + e.xCoord + " " + e.yCoord + " " + e.zCoord, x);
            return true;
        }
    }

    // LittleTiles' own item for a structure, to be put up again elsewhere; null if it is too large for one
    private static ItemStack item(Object s) throws ReflectiveOperationException {
        List<?> tiles = (List<?>) structureTiles.invoke(s);
        if (tiles.isEmpty() || tiles.size() > most) return null;
        int[] lo = { Integer.MAX_VALUE, Integer.MAX_VALUE, Integer.MAX_VALUE };
        for (Object t : tiles) {
            TileEntity e = (TileEntity) te.get(t);
            lo[0] = Math.min(lo[0], e.xCoord);
            lo[1] = Math.min(lo[1], e.yCoord);
            lo[2] = Math.min(lo[2], e.zCoord);
        }
        List<NBTTagCompound> saved = new ArrayList<>();
        for (Object t : tiles) {
            TileEntity e = (TileEntity) te.get(t);
            Object c = copy.invoke(t);
            inStructure.setBoolean(c, false);
            main.setBoolean(c, false);
            structure.set(c, null);
            offset.invoke(
                box.get(c),
                vec.newInstance(16 * (e.xCoord - lo[0]), 16 * (e.yCoord - lo[1]), 16 * (e.zCoord - lo[2])));
            NBTTagCompound n = new NBTTagCompound();
            forItem.invoke(c, n);
            saved.add(n);
        }
        NBTTagCompound all = new NBTTagCompound(), what = new NBTTagCompound();
        write.invoke(null, all, saved);
        saveStructure.invoke(s, what);
        for (Object k : new HashSet<Object>(what.func_150296_c())) {
            String key = (String) k;
            if ("stack".equals(key) || "count".equals(key) || key.matches("i\\d+(coord|pos).*")) what.removeTag(key);
        }
        if (door.isInstance(s)) { // the hinge, counted in the item as its tiles are
            Object m = null, a = axis.get(s);
            for (Object t : tiles) if (main.getBoolean(t)) m = t;
            Object c = corner.get(m);
            what.setInteger("avx", vx.getInt(a) + vx.getInt(c) - 16 * lo[0]);
            what.setInteger("avy", vy.getInt(a) + vy.getInt(c) - 16 * lo[1]);
            what.setInteger("avz", vz.getInt(a) + vz.getInt(c) - 16 * lo[2]);
        }
        all.setTag("structure", what);
        ItemStack out = new ItemStack(item);
        out.stackTagCompound = all;
        return out;
    }

    /**
     * Whether the door this player points at has something in its way whichever way it turns. LittleTiles then loses
     * the
     * parts of it that have a block to themselves, so such a click is not let through (on the client, which turns the
     * door first and tells the server).
     */
    public static boolean stuck(World w, int x, int y, int z, EntityPlayer p) {
        TileEntity e = w.getTileEntity(x, y, z);
        if (e == null || !here() || e.getClass() != entity) return false;
        try {
            Object t = hit.invoke(e, p);
            if (t == null || !inStructure.getBoolean(t)) return false;
            load.invoke(t);
            Object s = structure.get(t);
            if (!door.isInstance(s) || turns.get(s) == null || !(Boolean) loaded.invoke(s)) return false;
            Object h = hinge.invoke(s);
            int[] at = { vx.getInt(h), vy.getInt(h), vz.getInt(h) };
            int k = ((Enum<?>) turns.get(s)).name()
                .contains("X") ? 0
                    : ((Enum<?>) turns.get(s)).name()
                        .contains("Y") ? 1 : 2;
            List<int[]> boxes = new ArrayList<>();
            for (Object q : (List<?>) structureTiles.invoke(s)) if (cut.invoke(q) == null) {
                TileEntity o = (TileEntity) te.get(q);
                int[] b = box(q);
                for (int i = 0; i < 6; i++) b[i] += 16 * (i % 3 == 0 ? o.xCoord : i % 3 == 1 ? o.yCoord : o.zCoord);
                boxes.add(b);
            }
            return !free(w, s, boxes, at, k, 1) && !free(w, s, boxes, at, k, -1);
        } catch (ReflectiveOperationException | RuntimeException x2) {
            BasePlanner.LOG.error("Could not look at the door at " + x + " " + y + " " + z, x2);
            return false;
        }
    }

    private static int[] box(Object tile) throws IllegalAccessException {
        Object b = box.get(tile);
        return new int[] { minX.getInt(b), minY.getInt(b), minZ.getInt(b), maxX.getInt(b), maxY.getInt(b),
            maxZ.getInt(b) };
    }

    // Whether these boxes find room after a quarter turn round the middle of the sixteenth at h
    private static boolean free(World w, Object own, List<int[]> boxes, int[] h, int k, int s)
        throws ReflectiveOperationException {
        int i = k == 0 ? 1 : 0, j = k == 2 ? 1 : 2;
        for (int[] b : boxes) {
            int[] r = b.clone();
            // (the middle is at h + 1/2: a sixteenth c goes to h - s * (c - h) on the other line)
            r[i] = s > 0 ? h[i] - (b[j + 3] - 1 - h[j]) : h[i] + (b[j] - h[j]);
            r[i + 3] = r[i] + b[j + 3] - b[j];
            r[j] = s > 0 ? h[j] + (b[i] - h[i]) : h[j] - (b[i + 3] - 1 - h[i]);
            r[j + 3] = r[j] + b[i + 3] - b[i];
            for (int x = r[0] >> 4; x <= r[3] - 1 >> 4; x++)
                for (int y = r[1] >> 4; y <= r[4] - 1 >> 4; y++) for (int z = r[2] >> 4; z <= r[5] - 1 >> 4; z++) {
                    TileEntity e = w.getTileEntity(x, y, z);
                    if (e == null || e.getClass() != entity) {
                        if (!w.getBlock(x, y, z)
                            .getMaterial()
                            .isReplaceable()) return false;
                        continue;
                    }
                    int[] o = { 16 * x, 16 * y, 16 * z };
                    for (Object t : ((List<?>) tilesOf.invoke(e)).toArray()) {
                        if (structure.get(t) == own || box.get(t) == null || cut.invoke(t) != null) continue;
                        int[] q = box(t);
                        boolean meets = true;
                        for (int n = 0; n < 3; n++) meets &= q[n] + o[n] < r[n + 3] && q[n + 3] + o[n] > r[n];
                        if (meets) return false;
                    }
                }
        }
        return true;
    }

    /**
     * Takes all of the doors and the like that have a tile in this block away, wherever they stand open; drops nothing.
     * Before one goes, each block it stands in is shown.
     */
    static void takeAway(TileEntity e, java.util.function.Consumer<TileEntity> before) {
        if (e == null || !here() || e.getClass() != entity) return;
        try {
            Set<Object> gone = Collections.newSetFromMap(new java.util.IdentityHashMap<>());
            for (Object t : ((List<?>) tilesOf.invoke(e)).toArray()) {
                if (!inStructure.getBoolean(t)) continue;
                t.getClass()
                    .getMethod("checkForStructure")
                    .invoke(t);
                Object s = structure.get(t);
                if (s == null || !gone.add(s)) continue;
                if (before != null) {
                    Set<Object> seen = Collections.newSetFromMap(new java.util.IdentityHashMap<>());
                    for (Object q : (List<?>) structureTiles.invoke(s)) {
                        Object o = te.get(q);
                        if (o != null && seen.add(o)) before.accept((TileEntity) o);
                    }
                }
                destroyed.invoke(s, e);
            }
        } catch (ReflectiveOperationException | RuntimeException x) {
            BasePlanner.LOG.error("Could not take the tiles away at " + e.xCoord + " " + e.yCoord + " " + e.zCoord, x);
        }
    }
}
