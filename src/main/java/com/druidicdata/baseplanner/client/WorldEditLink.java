package com.druidicdata.baseplanner.client;

import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

import net.minecraft.client.Minecraft;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.engine.SchematicFile;

import cpw.mods.fml.common.Loader;

/**
 * Hands a base to WorldEdit for GTNH (an add-on, not in the pack) in single player or on a LAN the player hosts: the
 * integrated server runs in this game, so the mod writes the file into WorldEdit's schematics folder and has WorldEdit
 * load it into the player's clipboard. The file carries WorldEdit's origin, set to the placement, so {@code //paste -o}
 * puts the base exactly where it was placed wherever the player stands, and a plain {@code //paste} puts the main
 * floor at the player's feet. On a dedicated server WorldEdit's files are on the server: there the base goes through
 * the server half instead ({@link ServerLink}, {@code server.WorldEditServer}).
 */
final class WorldEditLink {

    private WorldEditLink() {}

    static boolean installed() {
        return Loader.isModLoaded("worldedit");
    }

    /** WorldEdit is installed and its server is this game's own (single player, or a LAN this game hosts). */
    static boolean usable() {
        Minecraft mc = Minecraft.getMinecraft();
        return installed() && mc.isSingleplayer() && mc.getIntegratedServer() != null;
    }

    /** WorldEdit's schematics folder: from its configuration if it can be read, else config/worldedit/schematics. */
    static File folder() {
        try {
            Class<?> we = Class.forName("com.sk89q.worldedit.WorldEdit");
            Object inst = we.getMethod("getInstance")
                .invoke(null);
            Object config = we.getMethod("getConfiguration")
                .invoke(inst);
            String dir = (String) config.getClass()
                .getField("saveDir")
                .get(config);
            return (File) we.getMethod("getWorkingDirectoryFile", String.class)
                .invoke(inst, dir);
        } catch (Throwable t) {
            return new File(Minecraft.getMinecraft().mcDataDir, "config/worldedit/schematics");
        }
    }

    /** A file name WorldEdit's commands take as one word. */
    static String safeName(String name) {
        return name.replaceAll("[^A-Za-z0-9_-]+", "_");
    }

    /**
     * Writes the base for WorldEdit into its folder, with its origin at the placement's lowest north-west corner (x, y,
     * z); on any thread. Returns the file, for {@link #load}.
     */
    static File write(File folder, String name, byte[] nbt, int x, int y, int z) throws IOException {
        return SchematicFile.write(folder, safeName(name), withOrigin(nbt, x, y, z));
    }

    /** Asks WorldEdit to load the file into the clipboard. */
    static void load(File f) {
        command(
            "//schem load " + f.getName()
                .replaceAll("\\.schematic$", ""));
    }

    /** Pastes the clipboard where it was placed. */
    static void paste() {
        command("//paste -o");
    }

    private static void command(String c) {
        Minecraft mc = Minecraft.getMinecraft();
        if (mc.thePlayer == null) return;
        BasePlanner.LOG.info("Asking WorldEdit: {}", c);
        mc.thePlayer.sendChatMessage(c);
    }

    /**
     * The schematic's NBT with WorldEdit's origin tags (WEOriginX/Y/Z) added: the root compound's tags are followed by
     * one end byte, so three int tags go in just before it. WorldEdit reads the region's corner from them.
     */
    static byte[] withOrigin(byte[] nbt, int x, int y, int z) throws IOException {
        if (nbt.length < 1 || nbt[nbt.length - 1] != 0) throw new IOException("not a compound");
        ByteArrayOutputStream b = new ByteArrayOutputStream(64);
        DataOutputStream out = new DataOutputStream(b);
        String[] names = { "WEOriginX", "WEOriginY", "WEOriginZ" };
        int[] values = { x, y, z };
        for (int i = 0; i < 3; i++) {
            out.writeByte(3); // TAG_Int
            byte[] n = names[i].getBytes(StandardCharsets.UTF_8);
            out.writeShort(n.length);
            out.write(n);
            out.writeInt(values[i]);
        }
        out.writeByte(0);
        out.flush();
        byte[] tags = b.toByteArray(), all = Arrays.copyOf(nbt, nbt.length - 1 + tags.length); // (one copy: it can be
                                                                                               // 100 MB)
        System.arraycopy(tags, 0, all, nbt.length - 1, tags.length);
        return all;
    }
}
