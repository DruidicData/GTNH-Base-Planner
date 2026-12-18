package com.druidicdata.baseplanner.client;

import java.io.File;
import java.security.MessageDigest;

import net.minecraft.client.Minecraft;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.engine.Built;

import cpw.mods.fml.common.FMLCommonHandler;

/**
 * A check for dev runs only, with -Dbaseplanner.autotest=true: at the main menu, opens the planner screen, presses
 * Randomize with a fixed seed, saves the base as a .schematic, logs its file and the SHA-256 of its NBT, loads the
 * file back with Schematica's own reader when Schematica is installed (the dev run has it), leaves the screen up for
 * a few seconds (for a screenshot), then quits the game.
 */
final class AutoTest {

    static final int SEED = Integer.getInteger("baseplanner.autotest.seed", 2026);
    private static PlannerScreen screen;
    private static int step, wait;

    private AutoTest() {}

    // Schematica's reader, by reflection: Schematica is optional
    private static void schematica(File f) throws Exception {
        Class<?> format;
        try {
            format = Class.forName("com.github.lunatrius.schematica.world.schematic.SchematicFormat");
        } catch (ClassNotFoundException e) {
            BasePlanner.LOG.info("BASEPLANNER AUTOTEST schematica=absent");
            return;
        }
        Object s = format.getMethod("readFromFile", File.class)
            .invoke(null, f);
        if (s == null) throw new IllegalStateException("Schematica could not read " + f);
        Class<?> api = Class.forName("com.github.lunatrius.schematica.api.ISchematic");
        int w = (Integer) api.getMethod("getWidth")
            .invoke(s),
            h = (Integer) api.getMethod("getHeight")
                .invoke(s),
            l = (Integer) api.getMethod("getLength")
                .invoke(s);
        java.lang.reflect.Method block = api.getMethod("getBlock", int.class, int.class, int.class);
        int solid = 0;
        for (int x = 0; x < w; x++) for (int y = 0; y < h; y++)
            for (int z = 0; z < l; z++) if (block.invoke(s, x, y, z) != net.minecraft.init.Blocks.air) solid++;
        BasePlanner.LOG.info(
            "BASEPLANNER AUTOTEST schematica=read size={}x{}x{} blocks={} (blocks of mods not in this run read as air)",
            w,
            h,
            l,
            solid);
    }

    static void start() {
        step = 1;
        BasePlanner.LOG.info("BASEPLANNER AUTOTEST start java={} seed={}", System.getProperty("java.version"), SEED);
    }

    static void tick() {
        if (step == 0) return;
        Minecraft mc = Minecraft.getMinecraft();
        try {
            if (step == 1) {
                screen = new PlannerScreen(ClientProxy.session());
                mc.displayGuiScreen(screen);
                step = 2;
            } else if (step == 2 && !screen.isBusy()
                && ClientProxy.session()
                    .settings() != null) {
                        screen.randomize(SEED);
                        step = 3;
                    } else
                if (step == 3 && !screen.isBusy()
                    && ClientProxy.session()
                        .built() != null) {
                            Built b = ClientProxy.session()
                                .built();
                            File f = screen.save();
                            StringBuilder hex = new StringBuilder();
                            for (byte x : MessageDigest.getInstance("SHA-256")
                                .digest(b.nbt)) hex.append(String.format("%02x", x));
                            BasePlanner.LOG.info(
                                "BASEPLANNER AUTOTEST saved file={} size={}x{}x{} ms={} sha256={} settings={}",
                                f,
                                b.width,
                                b.height,
                                b.length,
                                b.millis,
                                hex,
                                ClientProxy.session()
                                    .settings());
                            schematica(f);
                            step = 4;
                            wait = 100;
                        } else
                    if (step == 4 && --wait <= 0) {
                        BasePlanner.LOG.info("BASEPLANNER AUTOTEST DONE");
                        step = 0;
                        FMLCommonHandler.instance()
                            .exitJava(0, false);
                    }
        } catch (Exception e) {
            BasePlanner.LOG.error("BASEPLANNER AUTOTEST FAILED", e);
            step = 0;
            FMLCommonHandler.instance()
                .exitJava(1, false);
        }
    }
}
