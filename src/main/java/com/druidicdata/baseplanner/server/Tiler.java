package com.druidicdata.baseplanner.server;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;
import java.util.UUID;

import net.minecraft.block.Block;
import net.minecraft.entity.player.EntityPlayerMP;
import net.minecraft.init.Blocks;
import net.minecraft.nbt.NBTTagCompound;
import net.minecraft.nbt.NBTTagList;
import net.minecraft.server.MinecraftServer;
import net.minecraft.tileentity.TileEntity;
import net.minecraft.util.AxisAlignedBB;
import net.minecraft.util.MathHelper;
import net.minecraft.world.WorldServer;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.common.util.BlockSnapshot;
import net.minecraftforge.common.util.ForgeDirection;
import net.minecraftforge.event.ForgeEventFactory;
import net.minecraftforge.event.world.BlockEvent;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.net.Net;

/**
 * Place tiles: puts a base's LittleTiles blocks in the world round a player who walks through it, and takes what they
 * are cut from out of the player's inventory (nothing in creative). The rest of the base is for Schematica's printer
 * or the player's hands. Only air and what gives way to a block is built on, and each block is the player's own, as
 * with Build now. The undo gives back what every block still as it was placed cost; it is kept until the player leaves.
 */
final class Tiler {

    private static final Map<UUID, Tiler> running = new HashMap<>();
    private static final Map<UUID, List<Laid>> laid = new HashMap<>();
    private static final Map<UUID, Undo> undoing = new HashMap<>();
    /** How far a player reaches, as by hand; the ticks between looks; and the most blocks placed in one. */
    private static final double REACH = 5;
    private static final int EVERY = 2, AT_ONCE = 8;

    private final int dim, ox, oy, oz, w, h, l;
    /** The LittleTiles blocks still to place, by cell: as they were sent, and as read once a player is near them. */
    private final Map<Integer, NBTTagCompound> sent = new HashMap<>();
    private final Map<Integer, TileBlock> read = new HashMap<>();
    /** The metadata of those that have any: which way a bed lies. */
    private final Map<Integer, Integer> metas = new HashMap<>();
    /** When a refused block may be tried again. */
    private final Map<Integer, Integer> later = new HashMap<>();
    private int placed;
    // the last look: blocks in reach that were refused, stand in the way of something or need what is not there
    private int blocked, refused, bad;
    private boolean full;
    private String told = "";

    /** A block placed: where, what was there, what it is and what it cost. */
    private static final class Laid {

        final int dim, x, y, z, meta;
        final Block was;
        /** The blocks placed with it, itself among them: more than one for a door or a bed. */
        final List<Laid> set;
        final TileBlock block;
        final Map<Purse.Cut, Integer> paid;
        /** What fills it as it was placed. */
        int[] tiles;
        boolean gone;

        Laid(int dim, int x, int y, int z, Block was, int meta, List<Laid> set, TileBlock block, boolean free) {
            this.dim = dim;
            this.x = x;
            this.y = y;
            this.z = z;
            this.was = was;
            this.meta = meta;
            this.set = set;
            this.block = block;
            paid = free ? Collections.<Purse.Cut, Integer>emptyMap() : block.cost;
        }
    }

    private static final class Undo {

        final List<Laid> list;
        final int total;
        int back;

        Undo(List<Laid> list) {
            this.list = list;
            total = list.size();
        }
    }

    private Tiler(EntityPlayerMP p, NBTTagCompound nbt, int x, int y, int z) {
        dim = p.dimension;
        ox = x;
        oy = y;
        oz = z;
        w = nbt.getShort("Width");
        h = nbt.getShort("Height");
        l = nbt.getShort("Length");
        byte[] data = nbt.getByteArray("Data");
        NBTTagList tes = nbt.getTagList("TileEntities", 10);
        for (int i = 0; i < tes.tagCount(); i++) {
            NBTTagCompound t = tes.getCompoundTagAt(i);
            int tx = t.getInteger("x"), ty = t.getInteger("y"), tz = t.getInteger("z");
            if (tx >= 0 && tx < w
                && ty >= 0
                && ty < h
                && tz >= 0
                && tz < l
                && TileBlock.SAVED_ID.equals(t.getString("id"))) {
                int i1 = tx + w * (tz + l * ty);
                sent.put(i1, t);
                if (i1 < data.length && (data[i1] & 3) != 0) metas.put(i1, data[i1] & 3);
            }
        }
    }

    static Block block() {
        return (Block) (Block.blockRegistry.containsKey(TileBlock.BLOCK)
            ? Block.blockRegistry.getObject(TileBlock.BLOCK)
            : null);
    }

    /** LittleTiles is here, in a version with partial tiles to give as change. */
    static boolean usable() {
        return block() != null && Purse.partial() != null;
    }

    /** Starts placing; null, or why not (a lang key). */
    static String start(EntityPlayerMP p, NBTTagCompound nbt, int x, int y, int z) {
        Tiler t = new Tiler(p, nbt, x, y, z);
        if (t.sent.isEmpty()) return "baseplanner.tiles.none";
        running.put(p.getUniqueID(), t);
        BasePlanner.LOG.info(
            "{} places the {} LittleTiles blocks of a base at {} {} {} in dimension {}",
            p.getCommandSenderName(),
            t.sent.size(),
            x,
            y,
            z,
            t.dim);
        return null;
    }

    static boolean active(EntityPlayerMP p) {
        return running.containsKey(p.getUniqueID());
    }

    static void stop(UUID who) {
        running.remove(who);
    }

    /** A Build now begins: it is what undo is for from now on. */
    static void forget(UUID who) {
        running.remove(who);
        laid.remove(who);
    }

    static boolean canUndo(EntityPlayerMP p) {
        return laid.containsKey(p.getUniqueID());
    }

    static boolean busy(EntityPlayerMP p) {
        return undoing.containsKey(p.getUniqueID());
    }

    /** Starts taking back every tile block the player has placed since they came (or since the last undo). */
    static boolean undo(EntityPlayerMP p) {
        List<Laid> list = laid.remove(p.getUniqueID());
        if (list == null) return false;
        running.remove(p.getUniqueID());
        undoing.put(p.getUniqueID(), new Undo(list));
        return true;
    }

    /** The player left: what is placed stays. */
    static void left(UUID who) {
        running.remove(who);
        laid.remove(who);
        undoing.remove(who);
    }

    static void clear() {
        running.clear();
        laid.clear();
        undoing.clear();
    }

    static void tick(MinecraftServer server) {
        for (Object o : server.getConfigurationManager().playerEntityList.toArray()) {
            EntityPlayerMP p = (EntityPlayerMP) o;
            Undo u = undoing.get(p.getUniqueID());
            if (u != null) {
                if (p.isDead) continue; // what it gives back needs someone to have it
                undoStep(server, p, u);
                continue;
            }
            Tiler t = running.get(p.getUniqueID());
            if (t == null || server.getTickCounter() % EVERY != 0) continue;
            if (!ServerSide.mayPlaceTiles(p)) {
                running.remove(p.getUniqueID());
                ServerSide.done(p, Net.TILES_ID, false, "baseplanner.server.mayNotTile");
                continue;
            }
            try {
                t.look(server, p);
            } catch (RuntimeException e) {
                BasePlanner.LOG.error("Place tiles failed", e);
                running.remove(p.getUniqueID());
                ServerSide.done(p, Net.TILES_ID, false, "baseplanner.server.failed", e.toString());
                continue;
            }
            if (t.sent.isEmpty()) {
                running.remove(p.getUniqueID());
                ServerSide.done(p, Net.TILES_ID, true, "baseplanner.tiles.done", t.placed);
            }
        }
    }

    private void look(MinecraftServer server, EntityPlayerMP p) {
        if (p.isDead || p.dimension != dim || !p.capabilities.allowEdit) return;
        WorldServer world = p.getServerForPlayer();
        Block tiles = block();
        double ex = p.posX, ey = p.posY + p.getEyeHeight(), ez = p.posZ;
        boolean free = p.capabilities.isCreativeMode;
        int done = 0;
        blocked = refused = bad = 0;
        full = false;
        Map<Purse.Cut, Long> purse = new HashMap<>(), lack = new LinkedHashMap<>();
        for (int y = floor(ey - REACH - 1); y <= floor(ey + REACH); y++)
            for (int z = floor(ez - REACH - 1); z <= floor(ez + REACH); z++)
                for (int x = floor(ex - REACH - 1); x <= floor(ex + REACH); x++) {
                    double dx = x + 0.5 - ex, dy = y + 0.5 - ey, dz = z + 0.5 - ez;
                    int cx = x - ox, cy = y - oy, cz = z - oz;
                    if (dx * dx + dy * dy + dz * dz > REACH * REACH || y < 0 || y > 255) continue;
                    if (cx < 0 || cx >= w || cy < 0 || cy >= h || cz < 0 || cz >= l) continue;
                    Integer cell = cx + w * (cz + l * cy);
                    NBTTagCompound raw = sent.get(cell);
                    if (raw == null || !world.blockExists(x, y, z)) continue;
                    Block was = world.getBlock(x, y, z);
                    if (was == tiles && !was.isReplaceable(world, x, y, z)) { // there already
                        sent.remove(cell);
                        read.remove(cell);
                        continue;
                    }
                    // the block, and those a door or a bed goes on in: all at once or not at all
                    Map<List<Integer>, TileBlock> set = together(cx, cy, cz);
                    if (set == null) { // not ours, or a block this game lacks
                        bad++;
                        continue;
                    }
                    if (!clear(world, set)) {
                        blocked++;
                        continue;
                    }
                    if (done >= AT_ONCE) continue;
                    Map<Purse.Cut, Integer> cost = new LinkedHashMap<>();
                    for (TileBlock t : set.values()) t.cost.forEach((k, n) -> cost.merge(k, n, Integer::sum));
                    if (!free && !affords(p, cost, purse, lack)) continue;
                    Integer wait = later.get(cell);
                    if (wait != null && server.getTickCounter() < wait) {
                        refused++;
                        continue;
                    }
                    if (!free && !Purse.take(p, cost, false)) {
                        full = true;
                        continue;
                    }
                    boolean stands = false; // someone in it: once they have moved
                    for (Map.Entry<List<Integer>, TileBlock> e : set.entrySet()) {
                        List<Integer> c = e.getKey();
                        stands |= someone(world, ox + c.get(0), oy + c.get(1), oz + c.get(2), e.getValue());
                    }
                    if (stands) continue;
                    if (!place(server, world, p, set, cost, free)) {
                        refused++;
                        later.put(cell, server.getTickCounter() + 100);
                    } else {
                        done += set.size();
                        placed += set.size();
                        for (List<Integer> c : set.keySet()) {
                            sent.remove(cell(c));
                            read.remove(cell(c));
                        }
                        purse.clear();
                    }
                }
        if (server.getTickCounter() % 10 == 0) tell(p, lack);
    }

    private static int floor(double v) {
        return MathHelper.floor_double(v);
    }

    private int cell(List<Integer> c) {
        return c.get(0) + w * (c.get(2) + l * c.get(1));
    }

    // A block to place with all that its doors and the like go on in, by their cells; null if one of them can't be read
    // or
    // is missing, or they don't fit together
    private Map<List<Integer>, TileBlock> together(int cx, int cy, int cz) {
        Map<List<Integer>, TileBlock> set = new LinkedHashMap<>();
        List<List<Integer>> todo = new ArrayList<>();
        todo.add(Arrays.asList(cx, cy, cz));
        while (!todo.isEmpty()) {
            List<Integer> c = todo.remove(todo.size() - 1);
            if (set.containsKey(c)) continue;
            int x = c.get(0), y = c.get(1), z = c.get(2);
            if (set.size() == 64 || x < 0 || x >= w || y < 0 || y >= h || z < 0 || z >= l) return null;
            TileBlock t = read.get(cell(c));
            if (t == null) {
                NBTTagCompound raw = sent.get(cell(c));
                t = raw == null ? null : TileBlock.read(raw);
                if (t == null) return null;
                read.put(cell(c), t);
            }
            set.put(c, t);
            for (List<Integer> o : t.links) todo.add(Arrays.asList(x + o.get(0), y + o.get(1), z + o.get(2)));
        }
        return TileBlock.whole(set) ? set : null;
    }

    private boolean clear(WorldServer world, Map<List<Integer>, TileBlock> set) {
        for (List<Integer> c : set.keySet()) {
            int x = ox + c.get(0), y = oy + c.get(1), z = oz + c.get(2);
            if (y < 0 || y > 255
                || !world.blockExists(x, y, z)
                || !world.getBlock(x, y, z)
                    .isReplaceable(world, x, y, z)
                || world.getTileEntity(x, y, z) != null) return false;
        }
        return true;
    }

    private static boolean affords(EntityPlayerMP p, Map<Purse.Cut, Integer> cost, Map<Purse.Cut, Long> purse,
        Map<Purse.Cut, Long> lack) {
        boolean all = true;
        for (Map.Entry<Purse.Cut, Integer> c : cost.entrySet()) {
            Long has = purse.get(c.getKey());
            if (has == null) purse.put(c.getKey(), has = Purse.has(p, c.getKey()));
            if (has >= c.getValue()) continue;
            all = false;
            lack.merge(c.getKey(), (long) c.getValue(), Long::sum);
        }
        return all;
    }

    private static boolean someone(WorldServer world, int x, int y, int z, TileBlock t) {
        for (int[] b : t.boxes) if (!world.checkNoEntityCollision(
            AxisAlignedBB.getBoundingBox(
                x + b[0] / 16.0,
                y + b[1] / 16.0,
                z + b[2] / 16.0,
                x + b[3] / 16.0,
                y + b[4] / 16.0,
                z + b[5] / 16.0)))
            return true;
        return false;
    }

    // false if a protection refused any of it: then nothing is placed
    private boolean place(MinecraftServer server, WorldServer world, EntityPlayerMP p,
        Map<List<Integer>, TileBlock> set, Map<Purse.Cut, Integer> cost, boolean free) {
        List<Laid> list = new ArrayList<>();
        boolean ok = true;
        for (Map.Entry<List<Integer>, TileBlock> e : set.entrySet()) {
            List<Integer> c = e.getKey();
            int x = ox + c.get(0), y = oy + c.get(1), z = oz + c.get(2);
            if (server.isBlockProtected(world, x, y, z, p)) {
                ok = false;
                break;
            }
            Block was = world.getBlock(x, y, z);
            int wasMeta = world.getBlockMetadata(x, y, z);
            BlockSnapshot snap = new BlockSnapshot(world, x, y, z, was, wasMeta);
            world.setBlock(x, y, z, block(), metas.getOrDefault(cell(c), 0), 2);
            list.add(new Laid(dim, x, y, z, was, wasMeta, list, e.getValue(), free));
            if (ForgeEventFactory.onPlayerBlockPlace(p, snap, ForgeDirection.UP)
                .isCanceled()) {
                ok = false;
                break;
            }
        }
        if (!ok || !free && !Purse.take(p, cost, true)) {
            for (Laid a : list) world.setBlock(a.x, a.y, a.z, a.was, a.meta, 2);
            return false;
        }
        for (Laid a : list) {
            NBTTagCompound saved = (NBTTagCompound) a.block.saved.copy();
            saved.setInteger("x", a.x);
            saved.setInteger("y", a.y);
            saved.setInteger("z", a.z);
            Builder.putTile(world, a.x, a.y, a.z, saved);
        }
        for (Laid a : list) {
            world.notifyBlockChange(a.x, a.y, a.z, block());
            a.tiles = tiles(world, a);
        }
        boolean first = !laid.containsKey(p.getUniqueID());
        laid.computeIfAbsent(p.getUniqueID(), q -> new ArrayList<>())
            .addAll(list);
        if (first) ServerSide.hello(p); // there is something to undo now
        return true;
    }

    // What fills each sixteenth of a block of tiles now: block, colour and whether it is part of a structure. Not the
    // tiles themselves, as LittleTiles joins those of a door together when it shuts. Null if it is no block of tiles
    private static int[] tiles(WorldServer world, Laid a) {
        TileEntity te = world.getBlock(a.x, a.y, a.z) == block() ? world.getTileEntity(a.x, a.y, a.z) : null;
        if (te == null) return null;
        NBTTagCompound t = new NBTTagCompound();
        te.writeToNBT(t);
        int[] out = new int[4096];
        for (int i = 0; i < t.getInteger("tilesCount"); i++) {
            NBTTagCompound c = t.getCompoundTag("t" + i);
            boolean cut = false;
            for (Object o : c.func_150296_c()) cut |= ((String) o).startsWith("cutout");
            StringBuilder b = new StringBuilder();
            for (Object o : new TreeSet<Object>(c.func_150296_c())) {
                String k = (String) o;
                // (a slope's shape goes by its whole box)
                if (cut && (k.startsWith("bBox") || k.startsWith("cutout")) || k.equals("block")
                    || k.equals("meta")
                    || k.equals("color")
                    || k.equals("isStructure"))
                    b.append(k)
                        .append('=')
                        .append(c.getTag(k))
                        .append(' ');
            }
            int is = b.toString()
                .hashCode() | 1;
            for (int x = Math.max(0, c.getInteger("bBox0minX")); x < Math.min(16, c.getInteger("bBox0maxX")); x++)
                for (int y = Math.max(0, c.getInteger("bBox0minY")); y < Math.min(16, c.getInteger("bBox0maxY")); y++)
                    for (int z = Math.max(0, c.getInteger("bBox0minZ")); z
                        < Math.min(16, c.getInteger("bBox0maxZ")); z++) out[x + 16 * (z + 16 * y)] += is;
        }
        return out;
    }

    // how it goes, when that changed: placed, still to place, and what holds up those in reach
    private void tell(EntityPlayerMP p, Map<Purse.Cut, Long> lack) {
        Net.Out o = new Net.Out().i(placed)
            .i(sent.size())
            .i(blocked)
            .i(refused)
            .i(bad)
            .i(full ? 1 : 0)
            .i(Math.min(4, lack.size()));
        int n = 0;
        StringBuilder key = new StringBuilder().append(placed)
            .append(' ')
            .append(sent.size())
            .append(' ')
            .append(blocked)
            .append(' ')
            .append(refused)
            .append(' ')
            .append(bad)
            .append(full);
        for (Map.Entry<Purse.Cut, Long> e : lack.entrySet()) {
            if (n++ == 4) break;
            int blocks = (int) Math.min(9999, (e.getValue() + Purse.WHOLE - 1) / Purse.WHOLE);
            o.s(e.getKey().name)
                .i(e.getKey().meta)
                .i(blocks);
            key.append(' ')
                .append(e.getKey().name)
                .append(e.getKey().meta)
                .append(' ')
                .append(blocks);
        }
        if (told.equals(key.toString())) return;
        told = key.toString();
        Net.toClient(p, Net.TILES, o.done());
    }

    private static void undoStep(MinecraftServer server, EntityPlayerMP p, Undo u) {
        Map<Purse.Cut, Long> give = Purse.amounts();
        int n = Math.min(100, ServerSide.blocksPerTick);
        for (; n > 0 && !u.list.isEmpty(); n--) {
            Laid a = u.list.remove(u.list.size() - 1);
            if (a.gone) continue;
            WorldServer world = server.worldServerForDimension(a.dim);
            // only what is still just as it was placed: a block that lost a tile has given that tile already, and a
            // door
            // that stands open stays
            boolean same = world != null;
            for (Laid b : a.set) {
                b.gone = true;
                same = same && b.tiles != null
                    && Arrays.equals(b.tiles, tiles(world, b))
                    && !server.isBlockProtected(world, b.x, b.y, b.z, p);
            }
            if (!same) continue;
            boolean may = true;
            for (Laid b : a.set) {
                BlockEvent.BreakEvent ev = new BlockEvent.BreakEvent(b.x, b.y, b.z, world, block(), 0, p);
                MinecraftForge.EVENT_BUS.post(ev);
                may &= !ev.isCanceled();
            }
            if (!may) continue;
            for (Laid b : a.set) {
                world.removeTileEntity(b.x, b.y, b.z);
                world.setBlock(b.x, b.y, b.z, b.was == null ? Blocks.air : b.was, b.meta, 3);
                world.func_147451_t(b.x, b.y, b.z);
                Purse.add(give, b.paid);
                u.back++;
            }
        }
        Purse.give(p, give);
        if (u.list.isEmpty()) {
            undoing.remove(p.getUniqueID());
            ServerSide.done(p, Net.UNDO_ID, true, "baseplanner.tiles.undone", u.back, u.total - u.back);
        } else if (server.getTickCounter() % 10 == 0)
            ServerSide.progress(p, Net.UNDO_ID, u.total - u.list.size(), u.total);
    }
}
