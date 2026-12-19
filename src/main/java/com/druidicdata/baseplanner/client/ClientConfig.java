package com.druidicdata.baseplanner.client;

import java.io.File;

import net.minecraftforge.common.config.Configuration;
import net.minecraftforge.common.config.Property;

import com.druidicdata.baseplanner.BasePlanner;

/**
 * The player's own settings for how the planner runs on their computer (the performance settings), in
 * {@code config/baseplanner-client.cfg}, apart from the server's {@code baseplanner.cfg}. Changed in game from the
 * About section; the file can be edited too.
 */
final class ClientConfig {

    /** Rebuild the base as settings change; off, it is built only when Build is pressed. */
    static boolean autoBuild = true;
    /** Ticks to wait after the last change before building (a twentieth of a second each). */
    static int buildDelay = 6;
    /** The 3D view turns slowly on its own. */
    static boolean spin = true;
    /** Bases with more blocks than this aren't drawn in the 3D view (0: never draw it). */
    static int maxBlocks3d = 400_000;

    /** Set when automatic building is turned back on, for the planner screen to build what waited. */
    static boolean turnedOn;

    static final int MIN_DELAY = 1, MAX_DELAY = 100, MAX_3D = 2_000_000;

    private static Configuration cfg;

    static void load(File dir) {
        try {
            cfg = new Configuration(new File(dir, "baseplanner-client.cfg"));
            autoBuild = prop(
                "autoBuild",
                autoBuild,
                "Rebuild the base as settings change (off: only when Build is pressed)").getBoolean();
            buildDelay = clamp(
                prop(
                    "buildDelay",
                    buildDelay,
                    "Ticks to wait after the last change before building",
                    MIN_DELAY,
                    MAX_DELAY).getInt(),
                MIN_DELAY,
                MAX_DELAY);
            spin = prop("spin3d", spin, "The 3D view turns slowly on its own").getBoolean();
            maxBlocks3d = clamp(
                prop(
                    "maxBlocks3d",
                    maxBlocks3d,
                    "Bases with more blocks aren't drawn in the 3D view (0: never)",
                    0,
                    MAX_3D).getInt(),
                0,
                MAX_3D);
            if (cfg.hasChanged()) cfg.save();
        } catch (RuntimeException e) {
            BasePlanner.LOG.warn("Could not read baseplanner-client.cfg; using the defaults", e);
            cfg = null;
        }
    }

    /** The defaults, saved (for the autotest, so a run starts from them). */
    static void reset() {
        autoBuild = true;
        buildDelay = 6;
        spin = true;
        maxBlocks3d = 400_000;
        save();
    }

    static void save() {
        if (cfg == null) return;
        try {
            prop("autoBuild", autoBuild, "").set(autoBuild);
            prop("buildDelay", buildDelay, "", MIN_DELAY, MAX_DELAY).set(buildDelay);
            prop("spin3d", spin, "").set(spin);
            prop("maxBlocks3d", maxBlocks3d, "", 0, MAX_3D).set(maxBlocks3d);
            cfg.save();
        } catch (RuntimeException e) {
            BasePlanner.LOG.warn("Could not save baseplanner-client.cfg", e);
        }
    }

    private static Property prop(String key, boolean def, String comment) {
        return cfg.get("performance", key, def, comment);
    }

    private static Property prop(String key, int def, String comment, int min, int max) {
        return cfg.get("performance", key, def, comment, min, max);
    }

    static int clamp(int v, int min, int max) {
        return Math.max(min, Math.min(max, v));
    }
}
