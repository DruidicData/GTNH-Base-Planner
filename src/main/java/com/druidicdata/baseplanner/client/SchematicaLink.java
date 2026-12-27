package com.druidicdata.baseplanner.client;

import java.io.File;
import java.lang.reflect.Field;
import java.lang.reflect.Method;

import com.druidicdata.baseplanner.BasePlanner;

/**
 * Hands a base to Schematica (GTNH's fork, 1.13.4-GTNH) by reflection, so the mod runs without it: loads the file as
 * Schematica's own Load menu does ({@code Schematica.proxy.loadSchematic}) and moves it to the placement
 * ({@code ClientProxy.moveSchematic}). The file is already turned to its facing by the planner, so Schematica's own
 * rotation, which breaks ArchitectureCraft shapes, is never used. If anything here differs (another fork), the
 * caller falls back to the saved file and a chat line.
 */
final class SchematicaLink {

    private static boolean looked, ok;
    private static Object proxy;
    private static Method load, move;
    private static Field current, position, name;
    private static Field px, py, pz;

    private SchematicaLink() {}

    static boolean present() {
        if (!looked) {
            looked = true;
            try {
                Class<?> mod = Class.forName("com.github.lunatrius.schematica.Schematica");
                Class<?> client = Class.forName("com.github.lunatrius.schematica.proxy.ClientProxy");
                Class<?> world = Class.forName("com.github.lunatrius.schematica.client.world.SchematicWorld");
                proxy = mod.getField("proxy")
                    .get(null);
                load = proxy.getClass()
                    .getMethod(
                        "loadSchematic",
                        net.minecraft.entity.player.EntityPlayer.class,
                        File.class,
                        String.class);
                move = client.getMethod("moveSchematic", world, Integer.class, Integer.class, Integer.class);
                current = client.getField("schematic");
                position = world.getField("position");
                name = world.getField("name");
                Class<?> v = position.getType();
                px = v.getField("x");
                py = v.getField("y");
                pz = v.getField("z");
                ok = client.isInstance(proxy);
            } catch (Throwable t) {
                if (!(t instanceof ClassNotFoundException))
                    BasePlanner.LOG.warn("Schematica is installed but not as expected; saving files only", t);
                ok = false;
            }
        }
        return ok;
    }

    /**
     * Whether its hologram draws LittleTiles: from 1.12.9-GTNH, which tells Forge the render pass it draws (for
     * microblocks), and LittleTiles draws nothing without. The class it came with tells the versions apart.
     */
    static boolean drawsTiles() {
        if (!present()) return false;
        try {
            Class.forName(
                "com.github.lunatrius.schematica.client.compat.MicroblockSupport",
                false,
                SchematicaLink.class.getClassLoader());
            return true;
        } catch (ClassNotFoundException | LinkageError e) {
            return false;
        }
    }

    /**
     * Reads {@code file} for Schematica, on any thread ({@link #present} must have been asked before). Null if it can't
     * be read that way: {@link #load} then has Schematica read it itself.
     */
    static Object read(File file) {
        if (!ok) return null;
        try {
            return SchematicaPreview.read(file);
        } catch (Throwable t) {
            BasePlanner.LOG.warn("Schematica could not read {} ahead", file, t);
            return null;
        }
    }

    /** Loads {@code file} into Schematica, from what {@link #read} gave; true if it did. */
    static boolean load(File file, Object read) {
        if (!present()) return false;
        if (read != null) try {
            SchematicaPreview.show(read, file.getName());
            return true;
        } catch (Throwable t) {
            BasePlanner.LOG.warn("Schematica could not show {} as read ahead; it loads the file itself", file, t);
        }
        try {
            return (Boolean) load.invoke(proxy, null, file.getParentFile(), file.getName());
        } catch (Throwable t) {
            BasePlanner.LOG.warn("Schematica could not load {}", file, t);
            return false;
        }
    }

    /** Moves Schematica's loaded schematic so its lowest north-west corner is at x, y, z. */
    static boolean move(int x, int y, int z) {
        if (!present()) return false;
        try {
            Object s = current.get(null);
            if (s == null) return false;
            move.invoke(null, s, x, y, z);
            return true;
        } catch (Throwable t) {
            BasePlanner.LOG.warn("Schematica could not move the schematic", t);
            return false;
        }
    }

    /** Unloads Schematica's schematic, if it is the one this mod loaded (named {@code name}). */
    static void unload(String fileName) {
        if (!present()) return;
        try {
            Object s = current.get(null);
            if (s != null && bare(fileName).equals(bare(String.valueOf(name.get(s))))) proxy.getClass()
                .getMethod("unloadSchematic")
                .invoke(proxy);
        } catch (Throwable t) {
            BasePlanner.LOG.warn("Schematica could not unload the schematic", t);
        }
    }

    /** A file name without ".schematic" (Schematica names a loaded schematic without it). */
    static String bare(String fileName) {
        return fileName.replaceAll("\\.schematic$", "");
    }

    /** The loaded schematic's name and position, as "name@x,y,z", or null (for the autotest and the screen). */
    static String loaded() {
        if (!present()) return null;
        try {
            Object s = current.get(null);
            if (s == null) return null;
            Object p = position.get(s);
            return name.get(s) + "@" + px.get(p) + "," + py.get(p) + "," + pz.get(p);
        } catch (Throwable t) {
            return null;
        }
    }
}
