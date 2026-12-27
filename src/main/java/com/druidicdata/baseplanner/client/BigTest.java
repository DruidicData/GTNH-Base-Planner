package com.druidicdata.baseplanner.client;

import java.io.FileInputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.zip.GZIPInputStream;

import net.minecraft.client.Minecraft;

import org.apache.commons.io.IOUtils;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.net.Net;

import cpw.mods.fml.common.FMLCommonHandler;
import cpw.mods.fml.common.eventhandler.SubscribeEvent;
import cpw.mods.fml.common.gameevent.TickEvent;

/**
 * The autotest of a very large base alone, in a new flat world. With a schematic
 * ({@code ./gradlew runClient -PautotestBig=C:/some.schematic}) it goes to Build now and the test waits until it is
 * built. With a plan ({@code ...=C:/some-plan.json}) the base is placed, and the test logs how long the game's frames
 * take while its preview comes up, stands there, is nudged and is gone again, and what the long ones were spent on. A
 * dev run only.
 */
public final class BigTest {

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
        FMLCommonHandler.instance()
            .bus()
            .register(new BigTest());
        step = 1;
        wait = 40;
    }

    static void tick() {
        if (step == 0 || --wait > 0) return;
        wait = 10;
        try {
            if (FILE.endsWith(".json")) preview(Minecraft.getMinecraft());
            else build(Minecraft.getMinecraft());
        } catch (Throwable t) {
            BasePlanner.LOG.error("BASEPLANNER BIGTEST FAILED at step " + step, t);
            end(1);
        }
    }

    private static boolean ready(Minecraft mc) {
        if (step == 1) {
            AutoTest.world(mc);
            step = 2;
            return false;
        }
        return mc.theWorld != null && mc.thePlayer != null && ServerLink.canBuild();
    }

    private static void build(Minecraft mc) throws Exception {
        if (!ready(mc)) return;
        if (step == 2) {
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
    }

    private static void preview(Minecraft mc) throws Exception {
        if (!ready(mc)) return;
        switch (step) {
            case 2:
                mc.gameSettings.limitFramerate = 260;
                mc.gameSettings.enableVsync = false;
                org.lwjgl.opengl.Display.setVSyncEnabled(false);
                mc.displayGuiScreen(null);
                mc.thePlayer.capabilities.isFlying = true;
                mc.thePlayer.setLocationAndAngles(mc.thePlayer.posX, 80, mc.thePlayer.posZ, 0, 20);
                step = 3;
                wait = 200;
                break;
            case 3:
                watch("nothing placed");
                step = 4;
                wait = 200;
                break;
            case 4: {
                Session s = ClientProxy.session();
                before = s.settings();
                s.setSettings(new String(Files.readAllBytes(Paths.get(FILE)), StandardCharsets.UTF_8));
                watch("the base being built and the preview coming up");
                Placement
                    .placeAt(s, (int) Math.floor(mc.thePlayer.posX), 63, (int) Math.floor(mc.thePlayer.posZ) + 20, 2);
                step = 5;
                break;
            }
            case 5:
                if (!Placement.buildable() || Placement.previewing()) return;
                BasePlanner.LOG.info(
                    "BASEPLANNER BIGTEST base {}x{}x{}, {} bytes of NBT",
                    Placement.current().width,
                    Placement.current().height,
                    Placement.current().length,
                    Placement.current().nbt.length);
                step = 6;
                wait = 400;
                break;
            case 6:
                watch("the preview standing");
                step = 7;
                wait = 300;
                break;
            case 7:
                watch("the preview nudged");
                Placement.nudge(1, 0, 0, 0);
                step = 8;
                wait = 200;
                break;
            case 8:
                still = true;
                step = 81;
                wait = 20;
                break;
            case 81:
                net.minecraft.util.ScreenShotHelper.saveScreenshot(
                    mc.mcDataDir,
                    "big-preview.png",
                    mc.displayWidth,
                    mc.displayHeight,
                    mc.getFramebuffer());
                still = false;
                stands();
                watch("the preview turned");
                Placement.nudge(0, 0, 0, 1);
                step = 82;
                break;
            case 82:
                if (!Placement.buildable() || Placement.previewing()) return;
                stands();
                Placement.nudge(0, 0, 0, 1);
                step = 83;
                wait = 100; // let go while the next one loads
                break;
            case 83:
                Placement.cancel();
                if (before != null) ClientProxy.session()
                    .setSettings(before); // the next test starts from the plan there was
                step = 9;
                wait = 300;
                break;
            case 9:
                if (SchematicaLink.loaded() != null)
                    throw new IllegalStateException("the preview is still there: " + SchematicaLink.loaded());
                watch("the preview gone");
                step = 10;
                wait = 200;
                break;
            case 10:
                watch(null);
                BasePlanner.LOG.info("BASEPLANNER BIGTEST DONE");
                end(0);
                break;
            default:
        }
    }

    // Schematica shows the base where it is placed
    private static void stands() {
        String want = SchematicaLink.bare(
            Placement.fileName()) + "@" + Placement.x0 + "," + Placement.y0 + "," + Placement.z0;
        if (!want.equals(SchematicaLink.loaded()))
            throw new IllegalStateException("the preview is " + SchematicaLink.loaded() + ", not " + want);
    }

    private static boolean still;
    private static String before;

    private static void end(int code) {
        step = 0;
        watching = null;
        FMLCommonHandler.instance()
            .exitJava(code, false);
    }

    // ---- how long the frames take, and where the time goes: the game's thread looked at every few milliseconds

    private static volatile String watching;
    private static volatile long frameAt;
    private static final List<Long> frames = new ArrayList<>();
    private static final Map<String, Integer> all = new HashMap<>(), slow = new HashMap<>();
    private static final Map<String, Integer> now = new HashMap<>();
    private static final Map<String, Integer> longest = new HashMap<>();
    private static int looks, slowLooks, nowLooks, longestLooks;
    private static long longestTook;
    private static Thread looker;

    @SubscribeEvent
    public void onFrame(TickEvent.RenderTickEvent e) {
        if (e.phase != TickEvent.Phase.START) return;
        Minecraft mc = Minecraft.getMinecraft();
        if (step > 2 && mc.thePlayer != null)
            mc.thePlayer.rotationYaw = still ? 0 : System.nanoTime() / 40_000_000L % 360;
        long t = System.nanoTime();
        synchronized (all) {
            if (frameAt != 0 && watching != null) {
                long took = t - frameAt;
                frames.add(took);
                for (Map.Entry<String, Integer> k : now.entrySet()) {
                    all.merge(k.getKey(), k.getValue(), Integer::sum);
                    if (took > 50_000_000L) slow.merge(k.getKey(), k.getValue(), Integer::sum);
                }
                looks += nowLooks;
                if (took > longestTook) {
                    longestTook = took;
                    longestLooks = nowLooks;
                    longest.clear();
                    longest.putAll(now);
                }
                if (took > 50_000_000L) slowLooks += nowLooks;
            }
            now.clear();
            nowLooks = 0;
        }
        frameAt = t;
    }

    private static void watch(String what) {
        synchronized (all) {
            if (watching != null) report();
            frames.clear();
            all.clear();
            slow.clear();
            now.clear();
            looks = slowLooks = nowLooks = 0;
            frameAt = longestTook = 0;
            watching = what;
        }
        if (looker != null) return;
        Thread game = Thread.currentThread();
        looker = new Thread(() -> {
            while (step != 0) {
                try {
                    Thread.sleep(4);
                } catch (InterruptedException e) {
                    return;
                }
                Set<String> on = new HashSet<>();
                for (StackTraceElement s : game.getStackTrace()) {
                    String c = s.getClassName();
                    if (on.isEmpty() || c.startsWith("com.github")
                        || c.startsWith("com.creativemd")
                        || c.startsWith("com.druidic")
                        || c.contains("tileentity")
                        || c.contains("RenderBlocks"))
                        on.add(c.substring(c.lastIndexOf('.') + 1) + "." + s.getMethodName());
                }
                synchronized (all) {
                    nowLooks++;
                    for (String s : on) now.merge(s, 1, Integer::sum);
                }
            }
        }, "BigTest looker");
        looker.setDaemon(true);
        looker.start();
    }

    private static void report() {
        if (frames.isEmpty()) return;
        List<Long> f = new ArrayList<>(frames);
        Collections.sort(f);
        long sum = 0;
        int over = 0;
        for (long t : f) {
            sum += t;
            if (t > 50_000_000L) over++;
        }
        BasePlanner.LOG.info(
            "BASEPLANNER BIGTEST {}: {} frames, mean {} ms, 1 in 100 over {} ms, longest {} ms, {} over 50 ms",
            watching,
            f.size(),
            sum / f.size() / 100_000 / 10.0,
            f.get(f.size() * 99 / 100) / 100_000 / 10.0,
            f.get(f.size() - 1) / 1_000_000,
            over);
        top("all", all, looks);
        if (slowLooks > 0) {
            top("the long frames", slow, slowLooks);
            top("the longest frame", longest, longestLooks);
            StringBuilder s = new StringBuilder();
            for (long t : f) if (t > 50_000_000L) s.append(' ')
                .append(t / 1_000_000);
            BasePlanner.LOG.info("BASEPLANNER BIGTEST   the long frames, in ms:{}", s);
        }
    }

    private static void top(String what, Map<String, Integer> m, int of) {
        if (of == 0) return;
        List<Map.Entry<String, Integer>> l = new ArrayList<>(m.entrySet());
        l.sort((a, b) -> b.getValue() - a.getValue());
        StringBuilder s = new StringBuilder();
        for (int i = 0; i < Math.min(26, l.size()); i++) s.append("\n      ")
            .append(
                100 * l.get(i)
                    .getValue() / of)
            .append("% ")
            .append(
                l.get(i)
                    .getKey());
        BasePlanner.LOG.info("BASEPLANNER BIGTEST   where {} went:{}", what, s);
    }
}
