package com.druidicdata.baseplanner.client;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Queue;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.function.Consumer;
import java.util.zip.GZIPOutputStream;

import net.minecraft.client.Minecraft;
import net.minecraft.client.resources.I18n;
import net.minecraft.util.ChatComponentText;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.net.Net;

/**
 * The client's end of the server half (MOD-PLAN.md phase 6): what the server offers (learnt from its HELLO; a
 * server without the mod never sends one, and then nothing here is offered), sending a placed base to it in parts,
 * and what it answers. Single player and a LAN this game hosts have the server half too, in this game.
 */
final class ServerLink {

    private ServerLink() {}

    private static final Queue<Runnable> inbox = new ConcurrentLinkedQueue<>();
    private static boolean hello;
    private static int flags, maxBytes;
    private static int nextId = 1;
    /** The upload or build in flight, and what to do when it ends (with ok). */
    private static int sentId;
    private static Consumer<Boolean> then;
    /** The last word from the server, for the Export section; and a build's or undo's progress. */
    static String status;
    static int doneOf = -1, totalOf;
    /** How Place tiles goes, for the screen while walking and the Export section; null when it is off. */
    static List<String> tiles;
    /** For the autotest: send to the server even where the file path to WorldEdit would do. */
    static boolean forceUpload;
    private static boolean startingTiles, unwanted;

    /** From the network thread: handled on the next client tick. */
    static void receive(byte kind, byte[] data) {
        inbox.add(() -> {
            try {
                handle(kind, new Net.In(data));
            } catch (IOException | RuntimeException e) {
                BasePlanner.LOG.warn("Bad message {} from the server: {}", kind, e.toString());
            }
        });
    }

    static void tick() {
        Minecraft mc = Minecraft.getMinecraft();
        if (mc.theWorld == null) { // left the server: what it offered goes with it
            hello = false;
            flags = 0;
            then = null;
            sentId = 0;
            status = null;
            doneOf = -1;
            tiles = null;
            inbox.clear();
            return;
        }
        for (Runnable r; (r = inbox.poll()) != null;) r.run();
    }

    /** Asks the server what it offers (the planner asks each time it opens). */
    static void query() {
        if (Minecraft.getMinecraft().theWorld != null) Net.toServer(Net.QUERY, new byte[0]);
    }

    static boolean known() {
        return hello;
    }

    /** The server can put a base in this player's WorldEdit clipboard. */
    static boolean worldEdit() {
        return hello && (flags & Net.WORLDEDIT) != 0;
    }

    static boolean canBuild() {
        return hello && (flags & Net.CAN_BUILD) != 0;
    }

    static boolean canUndo() {
        return hello && (flags & Net.CAN_UNDO) != 0 && !busy();
    }

    /** This player may have a base's LittleTiles blocks placed round them. */
    static boolean canPlaceTiles() {
        return hello && (flags & Net.CAN_TILES) != 0;
    }

    /** Place tiles is on. */
    static boolean placingTiles() {
        return hello && (flags & Net.TILING) != 0;
    }

    /** Ends Place tiles, if it is on or about to be: the base is moved, changed or taken away. */
    static void stopTiles() {
        if (!placingTiles() && !startingTiles || Minecraft.getMinecraft().theWorld == null) return;
        if (startingTiles) { // still on its way: ended as soon as it is there
            unwanted = true;
            return;
        }
        flags &= ~Net.TILING;
        tiles = null;
        Net.toServer(Net.TILES_OFF, new byte[0]);
    }

    /** A build, an undo or an upload is under way. */
    static boolean busy() {
        return sentId != 0 || hello && (flags & Net.BUSY) != 0;
    }

    /**
     * Sends a base (its schematic NBT, not gzipped) to the server: for WorldEdit's clipboard or to build, with its
     * corner at x, y, z. {@code after} gets whether it worked. False if it could not be sent (busy). It is packed on
     * another thread first, as a large base takes a second.
     */
    static boolean send(int purpose, String name, byte[] nbt, int x, int y, int z, Consumer<Boolean> after) {
        if (!hello || sentId != 0) return false;
        int id = nextId++;
        sentId = id;
        then = after;
        doneOf = -1;
        startingTiles = purpose == Net.PLACE_TILES;
        unwanted = false;
        status = I18n.format(
            startingTiles ? "baseplanner.tiles.sending"
                : purpose == Net.BUILD ? "baseplanner.build.sending" : "baseplanner.we.sending");
        Background.run(() -> {
            byte[] gz = pack(nbt);
            inbox.add(() -> sendPacked(id, purpose, name, gz, x, y, z));
            return null;
        });
        return true;
    }

    private static byte[] pack(byte[] nbt) {
        try {
            ByteArrayOutputStream b = new ByteArrayOutputStream(nbt.length / 4 + 64);
            try (GZIPOutputStream out = new GZIPOutputStream(b)) {
                out.write(nbt);
            }
            return b.toByteArray();
        } catch (IOException e) { // (never, in memory)
            throw new IllegalStateException(e);
        }
    }

    private static void sendPacked(int id, int purpose, String name, byte[] gz, int x, int y, int z) {
        if (id != sentId) return; // left the server meanwhile
        if (gz.length > maxBytes) {
            sentId = 0;
            startingTiles = false;
            Consumer<Boolean> t = then;
            then = null;
            say(status = I18n.format("baseplanner.server.tooBig", maxBytes / 1024, gz.length / 1024));
            if (t != null) t.accept(false);
            return;
        }
        Net.toServer(
            Net.START,
            new Net.Out().i(id)
                .i(purpose)
                .i(gz.length)
                .i(x)
                .i(y)
                .i(z)
                .s(name)
                .done());
        for (int off = 0; off < gz.length; off += Net.PART) {
            int n = Math.min(Net.PART, gz.length - off);
            Net.toServer(
                Net.PART_OF,
                new Net.Out().i(id)
                    .i(off)
                    .bytes(gz, off, n)
                    .done());
        }
    }

    /** Undoes this player's last build. */
    static void undo() {
        if (!canUndo()) return;
        sentId = Net.UNDO_ID;
        then = null;
        doneOf = -1;
        status = I18n.format("baseplanner.build.undoing");
        Net.toServer(Net.UNDO, new byte[0]);
    }

    private static void handle(byte kind, Net.In in) throws IOException {
        switch (kind) {
            case Net.HELLO: {
                int protocol = in.i();
                if (protocol != Net.PROTOCOL) {
                    BasePlanner.LOG.warn(
                        "The server's Base Planner speaks protocol {}, this one {}: not using it",
                        protocol,
                        Net.PROTOCOL);
                    hello = false;
                    return;
                }
                hello = true;
                flags = in.i();
                maxBytes = in.i();
                if (!placingTiles()) tiles = null;
                break;
            }
            case Net.PROGRESS: {
                int id = in.i();
                if (id != sentId) return;
                doneOf = in.i();
                totalOf = in.i();
                status = I18n.format(
                    id == Net.UNDO_ID ? "baseplanner.build.undoProgress" : "baseplanner.build.progress",
                    totalOf == 0 ? 100 : (int) (100L * doneOf / totalOf));
                break;
            }
            case Net.TILES: {
                if (!placingTiles()) return;
                List<String> t = new ArrayList<>();
                t.add(I18n.format("baseplanner.tiles.progress", in.i(), in.i()));
                for (String k : new String[] { "blocked", "refused", "bad" }) {
                    int n = in.i();
                    if (n > 0) t.add(I18n.format("baseplanner.tiles." + k, n));
                }
                if (in.i() == 1) t.add(I18n.format("baseplanner.tiles.full"));
                int n = in.i();
                StringBuilder lack = new StringBuilder();
                for (int i = 0; i < n; i++) {
                    if (i > 0) lack.append(", ");
                    lack.append(blockName(in.s(), in.i()))
                        .append(" x")
                        .append(in.i());
                }
                if (n > 0) t.add(I18n.format("baseplanner.tiles.lack", lack));
                tiles = t;
                break;
            }
            case Net.DONE: {
                int id = in.i();
                boolean ok = in.i() == 1;
                String key = in.s();
                int n = in.i();
                Object[] args = new Object[n];
                for (int i = 0; i < n; i++) args[i] = in.s();
                String text = I18n.format(key, args);
                BasePlanner.LOG.info("BASEPLANNER server done id={} ok={} {} ({})", id, ok, key, text);
                if (id == Net.TILES_ID) { // Place tiles has ended by itself
                    tiles = null;
                    say(text);
                    return;
                }
                if (id != sentId) return;
                sentId = 0;
                doneOf = -1;
                if (startingTiles) {
                    startingTiles = false;
                    if (ok && unwanted) {
                        Net.toServer(Net.TILES_OFF, new byte[0]);
                        status = null;
                        return;
                    }
                }
                status = text;
                say(text);
                Consumer<Boolean> t = then;
                then = null;
                if (t != null) t.accept(ok);
                break;
            }
            default:
        }
    }

    private static String blockName(String name, int meta) {
        net.minecraft.item.Item item = (net.minecraft.item.Item) net.minecraft.item.Item.itemRegistry.getObject(name);
        return item == null ? name : new net.minecraft.item.ItemStack(item, 1, meta).getDisplayName();
    }

    private static void say(String s) {
        Minecraft mc = Minecraft.getMinecraft();
        if (mc.thePlayer != null)
            mc.thePlayer.addChatMessage(new ChatComponentText("\u00a76[Base Planner]\u00a7r " + s));
    }
}
