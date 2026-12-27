package com.druidicdata.baseplanner.client;

import java.io.FileInputStream;
import java.util.zip.GZIPInputStream;

import net.minecraft.client.Minecraft;

import org.apache.commons.io.IOUtils;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.net.Net;

import cpw.mods.fml.common.FMLCommonHandler;

/**
 * The autotest of a very large base alone ({@code ./gradlew runClient -PautotestBig=C:/some.schematic}): sends the
 * schematic to Build now in a new flat world and waits until it is built. A dev run only.
 */
final class BigTest {

    private static final String FILE = System.getProperty("baseplanner.autotest.big");
    private static int step, wait;
    private static Boolean built;

    private BigTest() {}

    static boolean on() {
        return FILE != null;
    }

    static void start() {
        FMLCommonHandler.instance()
            .bus()
            .register(new AutoTest.ServerLooks());
        step = 1;
        wait = 40;
    }

    static void tick() {
        if (step == 0 || --wait > 0) return;
        wait = 10;
        try {
            Minecraft mc = Minecraft.getMinecraft();
            if (step == 1) {
                AutoTest.world(mc);
                step = 2;
            } else if (step == 2) {
                if (mc.theWorld == null || mc.thePlayer == null || !ServerLink.canBuild()) return;
                byte[] nbt;
                try (GZIPInputStream in = new GZIPInputStream(new FileInputStream(FILE))) {
                    nbt = IOUtils.toByteArray(in);
                }
                int x = (int) mc.thePlayer.posX + 4, z = (int) mc.thePlayer.posZ + 4;
                if (!ServerLink.send(Net.BUILD, "big", nbt, x, 62, z, ok -> built = ok))
                    throw new IllegalStateException("could not send it: " + ServerLink.status);
                BasePlanner.LOG.info("BASEPLANNER BIGTEST sent {} bytes of NBT", nbt.length);
                step = 3;
            } else if (built != null) {
                if (!built) throw new IllegalStateException(ServerLink.status);
                BasePlanner.LOG.info("BASEPLANNER BIGTEST DONE: {}", ServerLink.status);
                end(0);
            }
        } catch (Throwable t) {
            BasePlanner.LOG.error("BASEPLANNER BIGTEST FAILED at step " + step, t);
            end(1);
        }
    }

    private static void end(int code) {
        step = 0;
        FMLCommonHandler.instance()
            .exitJava(code, false);
    }
}
