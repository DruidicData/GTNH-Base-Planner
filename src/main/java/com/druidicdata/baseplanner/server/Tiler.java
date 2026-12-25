package com.druidicdata.baseplanner.server;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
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
        final NBTTagCompound tile;
        final Map<Purse.Cut, Integer> paid;

        Laid(int dim, int x, int y, int z, Block was, int meta, NBTTagCompound tile, Map<Purse.Cut, Integer> paid) {
            this.dim = dim;
            this.x = x;
            this.y = y;
            this.z = z;
            this.was = was;
            this.meta = meta;
            this.tile = tile;
            this.paid = paid;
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
        NBTTagList tes = nbt.getTagList("TileEntities", 10);
        for (int i = 0; i < tes.tagCount(); i++) {
            NBTTagCompound t = tes.getCompoundTagAt(i);
            int tx = t.getInteger("x"), ty = t.getInteger("y"), tz = t.getInteger("z");
            if (tx >= 0 && tx < w
                && ty >= 0
                && ty < h
                && tz >= 0
                && tz < l
                && TileBlock.SAVED_ID.equals(t.getString("id"))) sent.put(tx + w * (tz + l * ty), t);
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
                    TileBlock t = read.get(cell);
                    if (t == null) {
                        t = TileBlock.read(raw);
                        if (t == null) { // not one of ours, or a block this game lacks
                            bad++;
                            continue;
                        }
                        read.put(cell, t);
                    }
                    if (!was.isReplaceable(world, x, y, z) || world.getTileEntity(x, y, z) != null) {
                        blocked++;
                        continue;
                    }
                    if (done >= AT_ONCE) continue;
                    if (!free && !affords(p, t, purse, lack)) continue;
                    Integer wait = later.get(cell);
                    if (wait != null && server.getTickCounter() < wait) {
                        refused++;
                        continue;
                    }
                    if (!free && !Purse.take(p, t.cost, false)) {
                        full = true;
                        continue;
                    }
                    if (someone(world, x, y, z, t)) continue; // stands in it: once they have moved
                    if (!place(server, world, p, x, y, z, was, t, free)) {
                        refused++;
                        later.put(cell, server.getTickCounter() + 100);
                    } else {
                        done++;
                        placed++;
                        sent.remove(cell);
                        read.remove(cell);
                        purse.clear();
                    }
                }
        if (server.getTickCounter() % 10 == 0) tell(p, lack);
    }

    private static int floor(double v) {
        return MathHelper.floor_double(v);
    }

    private static boolean affords(EntityPlayerMP p, TileBlock t, Map<Purse.Cut, Long> purse,
        Map<Purse.Cut, Long> lack) {
        boolean all = true;
        for (Map.Entry<Purse.Cut, Integer> c : t.cost.entrySet()) {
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

    // false if a protection refused it
    private boolean place(MinecraftServer server, WorldServer world, EntityPlayerMP p, int x, int y, int z, Block was,
        TileBlock t, boolean free) {
        if (server.isBlockProtected(world, x, y, z, p)) return false;
        int wasMeta = world.getBlockMetadata(x, y, z);
        BlockSnapshot snap = new BlockSnapshot(world, x, y, z, was, wasMeta);
        world.setBlock(x, y, z, block(), 0, 2);
        if (ForgeEventFactory.onPlayerBlockPlace(p, snap, ForgeDirection.UP)
            .isCanceled() || !free && !Purse.take(p, t.cost, true)) {
            world.setBlock(x, y, z, was, wasMeta, 2);
            return false;
        }
        NBTTagCompound saved = (NBTTagCompound) t.saved.copy();
        saved.setInteger("x", x);
        saved.setInteger("y", y);
        saved.setInteger("z", z);
        Builder.putTile(world, x, y, z, saved);
        world.notifyBlockChange(x, y, z, block());
        boolean first = !laid.containsKey(p.getUniqueID());
        laid.computeIfAbsent(p.getUniqueID(), k -> new ArrayList<>())
            .add(
                new Laid(
                    dim,
                    x,
                    y,
                    z,
                    was,
                    wasMeta,
                    now(world, x, y, z),
                    free ? Collections.<Purse.Cut, Integer>emptyMap() : t.cost));
        if (first) ServerSide.hello(p); // there is something to undo now
        return true;
    }

    // a block's tile entity as it is now
    private static NBTTagCompound now(WorldServer world, int x, int y, int z) {
        TileEntity te = world.getTileEntity(x, y, z);
        NBTTagCompound t = new NBTTagCompound();
        if (te != null) te.writeToNBT(t);
        return t;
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
            WorldServer world = server.worldServerForDimension(a.dim);
            // only a block still just as it was placed: one that lost a tile has given that tile already
            if (world == null || world.getBlock(a.x, a.y, a.z) != block() || !a.tile.equals(now(world, a.x, a.y, a.z)))
                continue;
            if (server.isBlockProtected(world, a.x, a.y, a.z, p)) continue;
            BlockEvent.BreakEvent ev = new BlockEvent.BreakEvent(a.x, a.y, a.z, world, block(), 0, p);
            MinecraftForge.EVENT_BUS.post(ev);
            if (ev.isCanceled()) continue;
            world.removeTileEntity(a.x, a.y, a.z);
            if (!world.setBlock(a.x, a.y, a.z, a.was == null ? Blocks.air : a.was, a.meta, 3)) continue;
            world.func_147451_t(a.x, a.y, a.z);
            Purse.add(give, a.paid);
            u.back++;
        }
        Purse.give(p, give);
        if (u.list.isEmpty()) {
            undoing.remove(p.getUniqueID());
            ServerSide.done(p, Net.UNDO_ID, true, "baseplanner.tiles.undone", u.back, u.total - u.back);
        } else if (server.getTickCounter() % 10 == 0)
            ServerSide.progress(p, Net.UNDO_ID, u.total - u.list.size(), u.total);
    }
}
