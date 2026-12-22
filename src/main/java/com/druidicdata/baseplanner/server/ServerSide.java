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
 * ("Build now", for ops and, if the server allows, players in creative mode), with an undo of the last build.
 */
public final class ServerSide {

    /** Build now: off, ops only, or ops and players in creative mode. */
    enum Who {
        OFF,
        OPS,
        CREATIVE
    }

    static boolean worldEditUpload = true;
    static int maxUploadBytes = 4 << 20;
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
        maxUploadBytes = c.getInt(
            "maxUploadKB",
            cat,
            4096,
            16,
            65536,
            "The largest base a player may send, in KB as sent (gzipped); planner bases are well under 1 MB.") * 1024;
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

    static void hello(EntityPlayerMP p) {
        int flags = (worldEdit() ? Net.WORLDEDIT : 0) | (mayBuild(p) ? Net.CAN_BUILD : 0)
            | (Builder.canUndo(p) ? Net.CAN_UNDO : 0)
            | (Builder.busy(p) ? Net.BUSY : 0);
        Net.toClient(
            p,
            Net.HELLO,
            new Net.Out().i(Net.PROTOCOL)
                .i(flags)
                .i(maxUploadBytes)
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
                    || u.total > maxUploadBytes
                        ? "baseplanner.server.tooBig"
                        : u.purpose == Net.CLIPBOARD ? (worldEdit() ? null : "baseplanner.server.noWorldEdit")
                            : u.purpose == Net.BUILD
                                ? (!mayBuild(p) ? "baseplanner.server.mayNotBuild"
                                    : Builder.busy(p) ? "baseplanner.server.busy" : null)
                                : "baseplanner.server.bad";
                if (no != null) {
                    done(p, u.id, false, no, maxUploadBytes / 1024);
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
                if (!mayBuild(p)) done(p, Net.UNDO_ID, false, "baseplanner.server.mayNotBuild");
                else if (Builder.busy(p)) done(p, Net.UNDO_ID, false, "baseplanner.server.busy");
                else if (!Builder.undo(p)) done(p, Net.UNDO_ID, false, "baseplanner.server.nothingToUndo");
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
            done(p, u.id, false, "baseplanner.server.tooBig", maxUploadBytes / 1024);
            return;
        }
        if (u.purpose == Net.CLIPBOARD) {
            String problem = WorldEditServer.load(p, u.bytes);
            if (problem == null) done(p, u.id, true, "baseplanner.server.inClipboard", u.name);
            else done(p, u.id, false, problem);
        } else {
            String problem = Builder.start(p, u.id, nbt, u.x, u.y, u.z);
            if (problem != null) done(p, u.id, false, problem);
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
        }

        @SubscribeEvent
        public void onTick(TickEvent.ServerTickEvent e) {
            if (e.phase != TickEvent.Phase.END) return;
            for (Runnable r; (r = work.poll()) != null;) r.run();
            Builder.tick(MinecraftServer.getServer());
        }

        @SubscribeEvent(priority = EventPriority.LOWEST)
        public void beforeWorlds(TickEvent.ServerTickEvent e) {
            if (e.phase == TickEvent.Phase.START) Builder.beforeWorlds();
        }
    }
}
