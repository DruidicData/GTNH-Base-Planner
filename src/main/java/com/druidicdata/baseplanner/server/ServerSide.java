package com.druidicdata.baseplanner.server;

import java.io.File;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.Queue;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedQueue;

import net.minecraft.entity.player.EntityPlayerMP;
import net.minecraft.nbt.CompressedStreamTools;
import net.minecraft.nbt.NBTSizeTracker;
import net.minecraft.nbt.NBTTagCompound;
import net.minecraft.server.MinecraftServer;
import net.minecraftforge.common.config.Configuration;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.net.Net;

import cpw.mods.fml.common.FMLCommonHandler;
import cpw.mods.fml.common.Loader;
import cpw.mods.fml.common.eventhandler.EventPriority;
import cpw.mods.fml.common.eventhandler.SubscribeEvent;
import cpw.mods.fml.common.gameevent.PlayerEvent;
import cpw.mods.fml.common.gameevent.TickEvent;

/**
 * The server half (MOD-PLAN.md phase 6), on a dedicated server and on the integrated server of single player or a
 * LAN: it tells each client what it offers, takes a placed base from a client in parts, and either puts it in the
 * player's WorldEdit clipboard (where {@code //paste -o} puts it at the placement) or builds it in the world
 * ("Build now", for ops and, if the server allows, players in creative mode), with an undo of the last build. And
 * where the server allows it, it places a base's LittleTiles blocks for a player who pays for them ({@link Tiler}).
 */
public final class ServerSide {

    /** Build now: off, ops only, or ops and players in creative mode. */
    enum Who {
        OFF,
        OPS,
        CREATIVE
    }

    /** Place tiles: off, ops only, or everyone. Whoever may use Build now may use it too. */
    enum Tiles {
        OFF,
        OPS,
        EVERYONE
    }

    static Tiles survivalTiles = Tiles.OFF;
    static boolean worldEditUpload = true;
    /** The most anyone may send, and what the owner of a single player world always may. */
    private static final int MOST_KB = 65536;
    static int maxUploadBytes = 32 << 20;
    static int maxCells = 8 << 20;
    static Who buildNow = Who.CREATIVE;
    static int blocksPerTick = 2000;

    private static final Queue<Runnable> work = new ConcurrentLinkedQueue<>();
    private static final Map<UUID, Upload> uploads = new HashMap<>();

    private ServerSide() {}

    /** Whether Build now or its undo holds a chunk loaded at the moment (for the autotest). */
    public static boolean holds(int dim, int cx, int cz) {
        return Builder.holds(dim, cx, cz);
    }

    /** Reads config/baseplanner.cfg and listens for players and ticks. */
    public static void start(File cfg) {
        Configuration c = new Configuration(cfg);
        String cat = "server";
        c.setCategoryComment(
            cat,
            "The server half of GTNH Base Planner: what it does for players whose game has the mod too. Players without"
                + " the mod are not affected.");
        worldEditUpload = c.getBoolean(
            "worldEditUpload",
            cat,
            true,
            "Let players send a placed base to their WorldEdit clipboard (needs WorldEdit for GTNH on the server, and"
                + " WorldEdit's own permission to load schematics).");
        // (up to 1.1.1 it was called maxUploadKB and began at 4096: too little for a large base with fine detail. One
        // set
        // by hand is kept)
        int before = c.hasKey(cat, "maxUploadKB") ? c.get(cat, "maxUploadKB", 4096)
            .getInt(4096) : 4096;
        c.getCategory(cat)
            .remove("maxUploadKB");
        maxUploadBytes = c.getInt(
            "maxBaseKB",
            cat,
            before == 4096 ? 32768 : Math.max(16, Math.min(MOST_KB, before)),
            16,
            MOST_KB,
            "The largest base a player may send, in KB as sent (gzipped). Most are under 1 MB, large ones with fine detail"
                + " 5 to 15 MB. The owner of a single player world may always send "
                + MOST_KB
                + ".")
            * 1024;
        maxCells = c.getInt(
            "maxBlocks",
            cat,
            8 << 20,
            1024,
            64 << 20,
            "The largest base a player may send, in blocks (width x height x length, air included).");
        String who = c.getString(
            "buildNow",
            cat,
            "creative",
            "Who may build a placed base straight into the world: off, ops (operators only) or creative (operators and"
                + " players in creative mode). In single player 'operator' means cheats are on.",
            new String[] { "off", "ops", "creative" });
        buildNow = "off".equals(who) ? Who.OFF : "ops".equals(who) ? Who.OPS : Who.CREATIVE;
        String tiles = c.getString(
            "survivalTiles",
            cat,
            "off",
            "Who may have a placed base's LittleTiles blocks put in the world round them as they walk through it, paid"
                + " for from their inventory: off, ops (operators only) or everyone. In single player you always may.",
            new String[] { "off", "ops", "everyone" });
        survivalTiles = "everyone".equals(tiles) ? Tiles.EVERYONE : "ops".equals(tiles) ? Tiles.OPS : Tiles.OFF;
        blocksPerTick = c.getInt(
            "blocksPerTick",
            cat,
            2000,
            50,
            100000,
            "How many blocks Build now and its undo change per server tick (20 ticks a second).");
        if (c.hasChanged()) c.save();
        FMLCommonHandler.instance()
            .bus()
            .register(new ServerSide.Events());
    }

    /** Once every mod is there: WorldEdit's edits are watched for dirt paths. */
    public static void ready() {
        if (Loader.isModLoaded("worldedit")) try {
            WorldEditPaths.start();
        } catch (Exception | LinkageError e) {
            BasePlanner.LOG.error("Could not watch WorldEdit's edits: dirt paths may turn to dirt in hillsides", e);
        }
    }

    /** From the network thread: handled on the next server tick. */
    public static void receive(EntityPlayerMP p, byte kind, byte[] data) {
        work.add(() -> {
            try {
                handle(p, kind, new Net.In(data));
            } catch (IOException | RuntimeException e) {
                BasePlanner.LOG.warn("Bad message {} from {}: {}", kind, p.getCommandSenderName(), e.toString());
            }
        });
    }

    static boolean worldEdit() {
        return worldEditUpload && Loader.isModLoaded("worldedit");
    }

    static boolean mayBuild(EntityPlayerMP p) {
        if (buildNow == Who.OFF) return false;
        if (p.canCommandSenderUseCommand(2, "")) return true;
        return buildNow == Who.CREATIVE && p.capabilities.isCreativeMode;
    }

    // playing in a world of their own
    private static boolean owner(EntityPlayerMP p) {
        MinecraftServer s = MinecraftServer.getServer();
        return s.isSinglePlayer() && p.getCommandSenderName()
            .equals(s.getServerOwner());
    }

    static int maxBytes(EntityPlayerMP p) {
        return owner(p) ? MOST_KB * 1024 : maxUploadBytes;
    }

    static boolean mayPlaceTiles(EntityPlayerMP p) {
        if (!Tiler.usable()) return false;
        if (owner(p)) return true;
        return mayBuild(p) || survivalTiles == Tiles.EVERYONE
            || survivalTiles == Tiles.OPS && p.canCommandSenderUseCommand(2, "");
    }

    private static boolean busy(EntityPlayerMP p) {
        return Builder.busy(p) || Tiler.busy(p);
    }

    /** The server stopped (in single player, the world was left). */
    public static void stopped() {
        work.clear();
        uploads.clear();
        Builder.clear();
        Tiler.clear();
        WorkingTiles.clear();
    }

    static void hello(EntityPlayerMP p) {
        int flags = (worldEdit() ? Net.WORLDEDIT : 0) | (mayBuild(p) ? Net.CAN_BUILD : 0)
            | (Tiler.canUndo(p) || Builder.canUndo(p) && mayBuild(p) ? Net.CAN_UNDO : 0)
            | (busy(p) ? Net.BUSY : 0)
            | (mayPlaceTiles(p) ? Net.CAN_TILES : 0)
            | (Tiler.active(p) ? Net.TILING : 0);
        Net.toClient(
            p,
            Net.HELLO,
            new Net.Out().i(Net.PROTOCOL)
                .i(flags)
                .i(maxBytes(p))
                .done());
    }

    static void done(EntityPlayerMP p, int id, boolean ok, String key, Object... args) {
        Net.Out o = new Net.Out().i(id)
            .i(ok ? 1 : 0)
            .s(key)
            .i(args.length);
        for (Object a : args) o.s(String.valueOf(a));
        Net.toClient(p, Net.DONE, o.done());
        hello(p); // what the player may do now (undo, busy)
    }

    static void progress(EntityPlayerMP p, int id, int done, int total) {
        Net.toClient(
            p,
            Net.PROGRESS,
            new Net.Out().i(id)
                .i(done)
                .i(total)
                .done());
    }

    private static final class Upload {

        int id, purpose, total, got, x, y, z;
        String name;
        byte[] bytes;
    }

    private static void handle(EntityPlayerMP p, byte kind, Net.In in) throws IOException {
        UUID who = p.getUniqueID();
        switch (kind) {
            case Net.QUERY:
                hello(p);
                break;
            case Net.START: {
                Upload u = new Upload();
                u.id = in.i();
                u.purpose = in.i();
                u.total = in.i();
                u.x = in.i();
                u.y = in.i();
                u.z = in.i();
                u.name = in.s();
                uploads.remove(who);
                String no = u.total <= 0
                    || u.total > maxBytes(p)
                        ? "baseplanner.server.tooBig"
                        : u.purpose == Net.CLIPBOARD ? (worldEdit() ? null : "baseplanner.server.noWorldEdit")
                            : u.purpose == Net.BUILD
                                ? (!mayBuild(p) ? "baseplanner.server.mayNotBuild"
                                    : busy(p) ? "baseplanner.server.busy" : null)
                                : u.purpose == Net.PLACE_TILES
                                    ? (!mayPlaceTiles(p) ? "baseplanner.server.mayNotTile"
                                        : busy(p) ? "baseplanner.server.busy" : null)
                                    : "baseplanner.server.bad";
                if (no != null) {
                    done(p, u.id, false, no, maxBytes(p) / 1024, u.total / 1024);
                    return;
                }
                u.bytes = new byte[u.total];
                uploads.put(who, u);
                break;
            }
            case Net.PART_OF: {
                Upload u = uploads.get(who);
                int id = in.i(), off = in.i();
                byte[] b = in.bytes(Net.PART);
                if (u == null || u.id != id) return; // refused at its start, or replaced by a newer one
                if (off != u.got || u.got + b.length > u.total) {
                    uploads.remove(who);
                    done(p, id, false, "baseplanner.server.bad");
                    return;
                }
                System.arraycopy(b, 0, u.bytes, off, b.length);
                u.got += b.length;
                if (u.got == u.total) {
                    uploads.remove(who);
                    arrived(p, u);
                }
                break;
            }
            case Net.UNDO:
                if (busy(p)) done(p, Net.UNDO_ID, false, "baseplanner.server.busy");
                else if (Tiler.undo(p)) progress(p, Net.UNDO_ID, 0, 1); // the tiles placed since the last build, first
                else if (!mayBuild(p)) done(p, Net.UNDO_ID, false, "baseplanner.server.mayNotBuild");
                else if (!Builder.undo(p)) done(p, Net.UNDO_ID, false, "baseplanner.server.nothingToUndo");
                break;
            case Net.TILES_OFF:
                Tiler.stop(who);
                hello(p);
                break;
            default:
        }
    }

    // a whole upload: read it (with a cap on its unpacked size) and do what it is for
    private static void arrived(EntityPlayerMP p, Upload u) {
        NBTTagCompound nbt;
        try {
            nbt = CompressedStreamTools.func_152457_a(u.bytes, new NBTSizeTracker(8L * 4 * maxCells + (64L << 23)));
        } catch (IOException | RuntimeException e) {
            done(p, u.id, false, "baseplanner.server.unreadable", e.getMessage());
            return;
        }
        long cells = (long) nbt.getShort("Width") * nbt.getShort("Height") * nbt.getShort("Length");
        if (cells <= 0 || cells > maxCells) {
            done(p, u.id, false, "baseplanner.server.tooManyBlocks", cells, maxCells);
            return;
        }
        if (u.purpose == Net.CLIPBOARD) {
            String problem = WorldEditServer.load(p, u.bytes);
            if (problem == null) done(p, u.id, true, "baseplanner.server.inClipboard", u.name);
            else done(p, u.id, false, problem);
        } else if (u.purpose == Net.PLACE_TILES) {
            String problem = busy(p) ? "baseplanner.server.busy" : Tiler.start(p, nbt, u.x, u.y, u.z);
            done(p, u.id, problem == null, problem == null ? "baseplanner.tiles.on" : problem);
        } else {
            String problem = busy(p) ? "baseplanner.server.busy" : Builder.start(p, u.id, nbt, u.x, u.y, u.z);
            if (problem == null) Tiler.forget(p.getUniqueID());
            else done(p, u.id, false, problem);
        }
    }

    public static final class Events {

        @SubscribeEvent
        public void onLogin(PlayerEvent.PlayerLoggedInEvent e) {
            if (e.player instanceof EntityPlayerMP) hello((EntityPlayerMP) e.player);
        }

        @SubscribeEvent
        public void onLogout(PlayerEvent.PlayerLoggedOutEvent e) {
            uploads.remove(e.player.getUniqueID());
            Builder.stop(e.player.getUniqueID());
            Tiler.left(e.player.getUniqueID());
        }

        @SubscribeEvent
        public void onTick(TickEvent.ServerTickEvent e) {
            if (e.phase != TickEvent.Phase.END) return;
            for (Runnable r; (r = work.poll()) != null;) r.run();
            Builder.tick(MinecraftServer.getServer());
            Tiler.tick(MinecraftServer.getServer());
            if (MinecraftServer.getServer()
                .getTickCounter() % 10 == 0) WorkingTiles.tick(
                    MinecraftServer.getServer()
                        .getConfigurationManager().playerEntityList);
        }

        @SubscribeEvent(priority = EventPriority.LOWEST)
        public void beforeWorlds(TickEvent.ServerTickEvent e) {
            if (e.phase == TickEvent.Phase.START) Builder.beforeWorlds();
        }
    }
}
