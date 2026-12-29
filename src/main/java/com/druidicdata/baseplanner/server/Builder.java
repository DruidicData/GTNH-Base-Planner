package com.druidicdata.baseplanner.server;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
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
import net.minecraft.world.WorldServer;
import net.minecraftforge.common.DimensionManager;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.common.util.BlockSnapshot;
import net.minecraftforge.common.util.ForgeDirection;
import net.minecraftforge.event.ForgeEventFactory;
import net.minecraftforge.event.world.BlockEvent;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.net.Net;

import cpw.mods.fml.common.Loader;

/**
 * Build now: a placed base, built in the world a few thousand blocks a tick, as WorldEdit's {@code //paste} would (air
 * included, so the ground inside the base is cleared). Each change is the player's own: spawn protection and other
 * mods' protections (claims) are asked through Forge's place and break events, and a refused block is left as it is.
 * What each changed block was is kept, so the player's last build can be undone. Chests and machines that are
 * replaced keep their contents in the undo and drop nothing.
 */
final class Builder {

    private static final Map<UUID, Builder> running = new HashMap<>();
    private static final Map<UUID, Builder> last = new HashMap<>();
    // builds and undos just over, and for how many more ticks their chunks stay loaded: see keepLoaded
    private static final Map<Builder, Integer> settling = new HashMap<>();
    private static final int SETTLE = 600;

    private final UUID who;
    private final int id, dim, ox, oy, oz, w, h, l;
    private final byte[] blocks, data;
    private final Block[] local;
    private final Map<Integer, NBTTagCompound> tiles = new HashMap<>();
    // what each changed cell was, in the order they were changed
    private final List<Old> old = new ArrayList<>();
    private int at, placed, refused, unknown;
    private boolean undoing;
    private int undoAt;

    private static final class Old {

        final int x, y, z, meta;
        final Block block;
        final NBTTagCompound tile;
        /** Not a block of the build, but one that a door or the like in its way stood in too. */
        boolean beside;

        Old(int x, int y, int z, Block block, int meta, NBTTagCompound tile) {
            this.x = x;
            this.y = y;
            this.z = z;
            this.block = block;
            this.meta = meta;
            this.tile = tile;
        }
    }

    private Builder(EntityPlayerMP p, int id, NBTTagCompound nbt, int x, int y, int z) {
        who = p.getUniqueID();
        this.id = id;
        dim = p.dimension;
        ox = x;
        oy = y;
        oz = z;
        w = nbt.getShort("Width");
        h = nbt.getShort("Height");
        l = nbt.getShort("Length");
        blocks = nbt.getByteArray("Blocks");
        data = nbt.getByteArray("Data");
        // the schematic's own block numbers, by name (as Schematica reads them); a name this game lacks is skipped
        local = new Block[256];
        NBTTagCompound map = nbt.getCompoundTag("SchematicaMapping");
        for (Object k : map.func_150296_c()) {
            String name = (String) k;
            int n = map.getShort(name) & 0xFFFF;
            if (n > 0 && n < 256 && Block.blockRegistry.containsKey(name))
                local[n] = (Block) Block.blockRegistry.getObject(name);
        }
        local[0] = Blocks.air;
        NBTTagList tes = nbt.getTagList("TileEntities", 10);
        for (int i = 0; i < tes.tagCount(); i++) {
            NBTTagCompound t = tes.getCompoundTagAt(i);
            int tx = t.getInteger("x"), ty = t.getInteger("y"), tz = t.getInteger("z");
            if (tx >= 0 && tx < w && ty >= 0 && ty < h && tz >= 0 && tz < l) tiles.put(tx + w * (tz + l * ty), t);
        }
    }

    /** Starts building; null, or why not (a lang key). */
    static String start(EntityPlayerMP p, int id, NBTTagCompound nbt, int x, int y, int z) {
        Builder b = new Builder(p, id, nbt, x, y, z);
        int n = b.w * b.h * b.l;
        if (b.blocks.length < n || b.data.length < n) return "baseplanner.server.unreadable";
        if (y < 0 || y + b.h > 256) return "baseplanner.server.height";
        running.put(b.who, b);
        last.remove(b.who); // a new build replaces the undo of the one before
        BasePlanner.LOG.info(
            "{} builds a base of {}x{}x{} at {} {} {} in dimension {}",
            p.getCommandSenderName(),
            b.w,
            b.h,
            b.l,
            x,
            y,
            z,
            b.dim);
        ServerSide.progress(p, id, 0, n);
        return null;
    }

    /** Starts undoing the player's last build; false if there is none. */
    static boolean undo(EntityPlayerMP p) {
        Builder b = last.remove(p.getUniqueID());
        if (b == null) return false;
        b.undoing = true;
        b.undoAt = b.old.size();
        running.put(b.who, b);
        ServerSide.progress(p, Net.UNDO_ID, 0, b.old.size());
        return true;
    }

    /** The server stopped: what was built is in a world that may not be the next one. */
    static void clear() {
        running.clear();
        last.clear();
        settling.clear();
    }

    static boolean busy(EntityPlayerMP p) {
        return running.containsKey(p.getUniqueID());
    }

    static boolean canUndo(EntityPlayerMP p) {
        return last.containsKey(p.getUniqueID());
    }

    /** The player left: a build stops where it is, and can still be undone when they are back. */
    static void stop(UUID who) {
        Builder b = running.remove(who);
        if (b == null) return;
        settling.put(b, SETTLE);
        if (!b.undoing) last.put(who, b);
    }

    static void tick(MinecraftServer server) {
        for (Iterator<Builder> it = running.values()
            .iterator(); it.hasNext();) {
            Builder b = it.next();
            EntityPlayerMP p = player(server, b.who);
            WorldServer world = server.worldServerForDimension(b.dim);
            if (p == null) continue; // logged out: stop() takes it
            boolean end;
            try {
                end = b.undoing ? b.undoStep(world) : b.buildStep(server, world, p);
            } catch (RuntimeException e) {
                BasePlanner.LOG.error("Build now failed", e);
                it.remove();
                settling.put(b, SETTLE);
                if (!b.undoing) last.put(b.who, b);
                ServerSide.done(p, b.undoing ? Net.UNDO_ID : b.id, false, "baseplanner.server.failed", e.toString());
                continue;
            }
            if (end) {
                it.remove();
                settling.put(b, SETTLE);
                if (b.undoing) ServerSide.done(p, Net.UNDO_ID, true, "baseplanner.server.undone", b.old.size());
                else {
                    last.put(b.who, b);
                    BasePlanner.LOG.info(
                        "{} built a base: {} changed, {} refused, {} unknown",
                        p.getCommandSenderName(),
                        b.placed,
                        b.refused,
                        b.unknown);
                    ServerSide.done(p, b.id, true, "baseplanner.server.built", b.placed, b.refused, b.unknown);
                }
            } else if (server.getTickCounter() % 10 == 0) {
                if (b.undoing) ServerSide.progress(p, Net.UNDO_ID, b.old.size() - b.undoAt, b.old.size());
                else ServerSide.progress(p, b.id, b.at, b.w * b.h * b.l);
            }
        }
        for (Iterator<Map.Entry<Builder, Integer>> it = settling.entrySet()
            .iterator(); it.hasNext();) {
            Map.Entry<Builder, Integer> e = it.next();
            WorldServer world = DimensionManager.getWorld(e.getKey().dim);
            if (world == null || e.getValue() <= 0) {
                it.remove();
                continue;
            }
            if (e.getValue() == SETTLE) e.getKey()
                .save(world);
            e.setValue(e.getValue() - 1);
        }
    }

    // Keeps the base's chunks loaded, those the player is too far from too. The game unloads such chunks at each
    // autosave, and one loaded again while its file is still being written comes back as it was in the file before,
    // without the blocks just set. So they stay until the base is done, and then until it is saved: from then on the
    // file has the whole base whenever it is read. Loading a chunk that is loaded only takes it off the list to
    // unload. Those round it stay as well until the build starts: a game that unloads what is out of view at once
    // (GTNH's does) would let go of them faster than they are loaded, and the build would never start.
    private void keepLoaded() {
        WorldServer world = DimensionManager.getWorld(dim);
        if (world == null) return;
        int rim = rim();
        for (int cx = (ox >> 4) - rim; cx <= (ox + w - 1 >> 4) + rim; cx++)
            for (int cz = (oz >> 4) - rim; cz <= (oz + l - 1 >> 4) + rim; cz++)
                if (world.theChunkProviderServer.chunkExists(cx, cz)) world.theChunkProviderServer.loadChunk(cx, cz);
    }

    // how many chunks round the base's own are needed: one before the build starts, so their trees grow before it
    private int rim() {
        return undoing || at > 0 ? 0 : 1;
    }

    /** Whether a build or undo holds this chunk loaded now. */
    static boolean holds(int dim, int cx, int cz) {
        for (Builder b : running.values()) if (b.covers(dim, cx, cz)) return true;
        for (Builder b : settling.keySet()) if (b.covers(dim, cx, cz)) return true;
        return false;
    }

    private boolean covers(int d, int cx, int cz) {
        return d == dim && cx >= ox >> 4 && cx <= ox + w - 1 >> 4 && cz >= oz >> 4 && cz <= oz + l - 1 >> 4;
    }

    // Has the game write the base's chunks to their files (it does so in the background, within a few seconds).
    private void save(WorldServer world) {
        if (world.levelSaving || world.theChunkProviderServer.currentChunkLoader == null) return; // (/save-off)
        try {
            for (int cx = ox >> 4; cx <= ox + w - 1 >> 4; cx++) for (int cz = oz >> 4; cz <= oz + l - 1 >> 4; cz++)
                if (world.theChunkProviderServer.chunkExists(cx, cz)) world.theChunkProviderServer.currentChunkLoader
                    .saveChunk(world, world.theChunkProviderServer.loadChunk(cx, cz));
        } catch (java.io.IOException | net.minecraft.world.MinecraftException e) {
            BasePlanner.LOG.error("Could not save a base's chunks; the game saves them again later", e);
        }
    }

    /**
     * The last thing before the worlds tick, which is when the game goes through its list of chunks to unload: so
     * whatever put a base's chunks on it since (an autosave, a player moving off, another mod's backup), they stay.
     */
    static void beforeWorlds() {
        for (Builder b : running.values()) b.keepLoaded();
        for (Builder b : settling.keySet()) b.keepLoaded();
    }

    private static EntityPlayerMP player(MinecraftServer server, UUID who) {
        for (Object o : server.getConfigurationManager().playerEntityList) {
            EntityPlayerMP p = (EntityPlayerMP) o;
            if (p.getUniqueID()
                .equals(who)) return p;
        }
        return null;
    }

    // Loads the base's chunks that are not, a few a tick; true once all are. Asking the world for a block does not do
    // it everywhere: in GTNH a chunk that is not loaded reads as air, and what is set in it is lost.
    private boolean allLoaded(WorldServer world) {
        int few = 8, rim = rim();
        for (int cx = (ox >> 4) - rim; cx <= (ox + w - 1 >> 4) + rim; cx++)
            for (int cz = (oz >> 4) - rim; cz <= (oz + l - 1 >> 4) + rim; cz++) {
                if (world.theChunkProviderServer.chunkExists(cx, cz)) continue;
                if (few-- == 0) return false;
                world.theChunkProviderServer.loadChunk(cx, cz);
            }
        return true;
    }

    // up to blocksPerTick changes (and sixteen times as many cells looked at); true when the whole base is done
    private boolean buildStep(MinecraftServer server, WorldServer world, EntityPlayerMP p) {
        if (!allLoaded(world)) return false;
        int n = w * h * l, changes = 0, looked = 0, most = ServerSide.blocksPerTick;
        while (at < n && changes < most && looked < 16 * most) {
            int i = at++;
            looked++;
            int x = ox + i % w, z = oz + (i / w) % l, y = oy + i / (w * l);
            Block want = local[blocks[i] & 0xFF];
            int meta = want == null ? 0 : data[i] & 15;
            NBTTagCompound tile = tiles.get(i);
            if (want == null) { // a block this game lacks: its cell is cleared, as WorldEdit pastes it
                unknown++;
                want = Blocks.air;
                tile = null;
            }
            Block was = world.getBlock(x, y, z);
            int wasMeta = world.getBlockMetadata(x, y, z);
            if (was == want && wasMeta == meta && tile == null) continue;
            if (was == Blocks.air && want == Blocks.air) continue;
            changes++;
            if (server.isBlockProtected(world, x, y, z, p)) {
                refused++;
                continue;
            }
            TileEntity te = world.getTileEntity(x, y, z);
            NBTTagCompound wasTile = null;
            if (te != null) {
                wasTile = new NBTTagCompound();
                te.writeToNBT(wasTile);
            }
            if (want == Blocks.air) {
                BlockEvent.BreakEvent ev = new BlockEvent.BreakEvent(x, y, z, world, was, wasMeta, p);
                MinecraftForge.EVENT_BUS.post(ev);
                if (ev.isCanceled()) {
                    refused++;
                    continue;
                }
            }
            // what was there of a door or the like stands in other blocks too: all of it goes, and comes back
            WorkingTiles.takeAway(te, o -> {
                if (o == te) return;
                NBTTagCompound t = new NBTTagCompound();
                o.writeToNBT(t);
                Old b = new Old(
                    o.xCoord,
                    o.yCoord,
                    o.zCoord,
                    world.getBlock(o.xCoord, o.yCoord, o.zCoord),
                    world.getBlockMetadata(o.xCoord, o.yCoord, o.zCoord),
                    t);
                b.beside = true;
                old.add(b);
            });
            // the old tile entity goes first, so a replaced chest or machine drops nothing (the undo keeps it)
            if (te != null) world.removeTileEntity(x, y, z);
            world.setBlock(x, y, z, want, meta, 2);
            if (te != null) world.func_147451_t(x, y, z);
            if (want != Blocks.air) {
                BlockSnapshot snap = new BlockSnapshot(world, x, y, z, was, wasMeta, wasTile);
                if (ForgeEventFactory.onPlayerBlockPlace(p, snap, ForgeDirection.UP)
                    .isCanceled()) {
                    world.setBlock(x, y, z, was, wasMeta, 2);
                    putTile(world, x, y, z, wasTile);
                    refused++;
                    continue;
                }
                if (tile != null) {
                    NBTTagCompound t = (NBTTagCompound) tile.copy();
                    t.setInteger("x", x);
                    t.setInteger("y", y);
                    t.setInteger("z", z);
                    putTile(world, x, y, z, t);
                }
            }
            old.add(new Old(x, y, z, was, wasMeta, wasTile));
            placed++;
        }
        return at >= n;
    }

    // the last build's changes taken back, the last first
    private boolean undoStep(WorldServer world) {
        if (!allLoaded(world)) return false;
        int most = ServerSide.blocksPerTick;
        for (int k = 0; k < most && undoAt > 0; k++) {
            Old o = old.get(--undoAt);
            if (!o.beside) WorkingTiles.takeAway(world.getTileEntity(o.x, o.y, o.z), null);
            boolean tile = world.getTileEntity(o.x, o.y, o.z) != null;
            if (tile) world.removeTileEntity(o.x, o.y, o.z);
            world.setBlock(o.x, o.y, o.z, o.block, o.meta, 2);
            if (tile) world.func_147451_t(o.x, o.y, o.z);
            putTile(world, o.x, o.y, o.z, o.tile);
        }
        if (undoAt > 0) return false;
        // (a chest put down turns by what is beside it, and turns the chest next to it)
        for (int k = old.size() - 1; k >= 0; k--) {
            Old o = old.get(k);
            if (o.tile != null && world.getBlock(o.x, o.y, o.z) == o.block
                && world.getBlockMetadata(o.x, o.y, o.z) != o.meta)
                world.setBlockMetadataWithNotify(o.x, o.y, o.z, o.meta, 2);
        }
        return true;
    }

    // Puts a block's saved tile entity in the world. Some blocks (LittleTiles, microblocks) give the light their tile
    // entity says, so the light is worked out again once it is there; setBlock only sees the empty block.
    static void putTile(WorldServer world, int x, int y, int z, NBTTagCompound t) {
        if (t == null) return;
        boolean multipart = Multiparts.SAVED_ID.equals(t.getString("id")) && Loader.isModLoaded("ForgeMultipart");
        TileEntity te = multipart ? Multiparts.load(world, t) : TileEntity.createAndLoadEntity(t);
        if (te == null) return;
        world.setTileEntity(x, y, z, te);
        if (multipart) Multiparts.placed(world, te);
        world.markBlockForUpdate(x, y, z);
        world.func_147451_t(x, y, z);
    }
}
