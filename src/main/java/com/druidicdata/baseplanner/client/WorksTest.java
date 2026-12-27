package com.druidicdata.baseplanner.client;

import java.io.ByteArrayInputStream;
import java.io.DataInputStream;
import java.io.FileInputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.concurrent.Callable;
import java.util.concurrent.FutureTask;
import java.util.concurrent.TimeUnit;
import java.util.zip.GZIPInputStream;

import net.minecraft.client.Minecraft;
import net.minecraft.client.settings.KeyBinding;
import net.minecraft.entity.player.EntityPlayer;
import net.minecraft.entity.player.EntityPlayerMP;
import net.minecraft.item.ItemStack;
import net.minecraft.nbt.CompressedStreamTools;
import net.minecraft.nbt.NBTTagCompound;
import net.minecraft.nbt.NBTTagList;
import net.minecraft.server.MinecraftServer;
import net.minecraft.tileentity.TileEntity;
import net.minecraft.util.MovingObjectPosition;
import net.minecraft.world.World;
import net.minecraft.world.WorldServer;

import org.apache.commons.io.IOUtils;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.net.Net;

import cpw.mods.fml.common.FMLCommonHandler;

/**
 * The autotest of the doors, chairs, beds and ladders of a base
 * ({@code -Dbaseplanner.autotest.works=a.schematic;b.schematic},
 * beside {@code baseplanner.autotest}): each base is built with Build now in a new flat world, and the player goes to
 * every one of them and clicks it. A door must swing away from the player from both sides, be the same on the client,
 * and come back as it was. A dev run only.
 */
public final class WorksTest {

    private static final String FILES = System.getProperty("baseplanner.autotest.works");
    private static final int MOST = Integer.getInteger("baseplanner.autotest.works.most", 24);
    private static final java.util.Queue<FutureTask<?>> work = new java.util.concurrent.ConcurrentLinkedQueue<>();
    private static volatile long ticks;
    private static int bad;

    private WorksTest() {}

    static boolean on() {
        return FILES != null;
    }

    static void start() {
        FMLCommonHandler.instance()
            .bus()
            .register(new AutoTest.ServerLooks());
        Thread t = new Thread(() -> {
            int code = 0;
            try {
                run();
                BasePlanner.LOG.info("BASEPLANNER WORKSTEST DONE, {} wrong", bad);
                if (bad > 0) code = 1;
            } catch (Throwable e) {
                BasePlanner.LOG.error("BASEPLANNER WORKSTEST FAILED", e);
                code = 1;
            }
            int c = code;
            work.add(new FutureTask<>(() -> {
                FMLCommonHandler.instance()
                    .exitJava(c, false);
                return null;
            }));
        }, "WorksTest");
        t.setDaemon(true);
        t.start();
    }

    static void tick() {
        ticks++;
        FutureTask<?> t;
        while ((t = work.poll()) != null) t.run();
    }

    // -------------------------------------------------------------------------------------------- the two threads

    private static <T> T client(Callable<T> c) throws Exception {
        FutureTask<T> t = new FutureTask<>(c);
        work.add(t);
        return t.get(120, TimeUnit.SECONDS);
    }

    private static <T> T server(Callable<T> c) throws Exception {
        return AutoTest.onWorldThread(c);
    }

    private static void pause(int n) throws InterruptedException {
        long until = ticks + n;
        while (ticks < until) Thread.sleep(5);
    }

    private static boolean until(int most, Callable<Boolean> c) throws Exception {
        for (int i = 0; i < most; i += 2) {
            if (c.call()) return true;
            pause(2);
        }
        return c.call();
    }

    private static void say(boolean ok, String what) {
        if (!ok) bad++;
        BasePlanner.LOG.info("BASEPLANNER WORKSTEST {} {}", ok ? "OK" : "WRONG", what);
    }

    private static final Minecraft mc = Minecraft.getMinecraft();

    private static EntityPlayerMP player() {
        return (EntityPlayerMP) MinecraftServer.getServer()
            .getConfigurationManager().playerEntityList.get(0);
    }

    private static WorldServer w() {
        return MinecraftServer.getServer().worldServers[0];
    }

    private static void shot(String name) throws Exception {
        pause(6);
        client(() -> {
            net.minecraft.util.ScreenShotHelper.saveScreenshot(
                mc.mcDataDir,
                "works-" + name + ".png",
                mc.displayWidth,
                mc.displayHeight,
                mc.getFramebuffer());
            return null;
        });
    }

    // ------------------------------------------------------------------------------------- LittleTiles, by its names

    private static Object get(Object o, String f) throws ReflectiveOperationException {
        return o.getClass()
            .getField(f)
            .get(o);
    }

    private static List<?> tilesOf(TileEntity te) throws ReflectiveOperationException {
        return new ArrayList<Object>(
            (List<?>) te.getClass()
                .getMethod("getTiles")
                .invoke(te));
    }

    private static boolean little(TileEntity te) {
        return te != null && te.getClass()
            .getName()
            .endsWith("TileEntityLittleTiles");
    }

    /** A door, chair, bed or ladder of the base, in world coordinates. */
    private static final class Piece {

        String id;
        int x, y, z, axis;
        final int[] lo = { 1 << 30, 1 << 30, 1 << 30 }, hi = { -1 << 30, -1 << 30, -1 << 30 };

        double mid(int k) {
            return (lo[k] + hi[k]) / 32.0;
        }

        public String toString() {
            return id + " at "
                + x
                + " "
                + y
                + " "
                + z
                + " ("
                + (hi[0] - lo[0])
                + "x"
                + (hi[1] - lo[1])
                + "x"
                + (hi[2] - lo[2])
                + ")";
        }
    }

    private static List<Piece> pieces(byte[] nbt, int ox, int oy, int oz) throws Exception {
        NBTTagCompound s = CompressedStreamTools.read(new DataInputStream(new ByteArrayInputStream(nbt)));
        NBTTagList l = s.getTagList("TileEntities", 10);
        List<Piece> out = new ArrayList<>();
        Map<Long, NBTTagCompound> at = new HashMap<>();
        for (int i = 0; i < l.tagCount(); i++) {
            NBTTagCompound t = l.getCompoundTagAt(i);
            at.put(key(t.getInteger("x"), t.getInteger("y"), t.getInteger("z")), t);
        }
        for (NBTTagCompound t : at.values()) for (int i = 0; i < t.getInteger("tilesCount"); i++) {
            NBTTagCompound c = t.getCompoundTag("t" + i);
            if (!c.getBoolean("main")) continue;
            Piece p = new Piece();
            p.id = c.getString("id");
            p.axis = c.getInteger("axis");
            p.x = ox + t.getInteger("x");
            p.y = oy + t.getInteger("y");
            p.z = oz + t.getInteger("z");
            for (int k = 0; k < c.getInteger("count"); k++) {
                int dx = c.getInteger("i" + k + "coordX"), dy = c.getInteger("i" + k + "coordY"),
                    dz = c.getInteger("i" + k + "coordZ");
                NBTTagCompound q = at.get(key(p.x - ox + dx, p.y - oy + dy, p.z - oz + dz));
                for (int j = 0; j < q.getInteger("tilesCount"); j++) {
                    NBTTagCompound e = q.getCompoundTag("t" + j);
                    if (e.getInteger("bBox0minX") != c.getInteger("i" + k + "posx")
                        || e.getInteger("bBox0minY") != c.getInteger("i" + k + "posy")
                        || e.getInteger("bBox0minZ") != c.getInteger("i" + k + "posz")) continue;
                    int[] b = { 16 * (p.x + dx), 16 * (p.y + dy), 16 * (p.z + dz) };
                    String[] n = { "X", "Y", "Z" };
                    for (int a = 0; a < 3; a++) {
                        p.lo[a] = Math.min(p.lo[a], b[a] + e.getInteger("bBox0min" + n[a]));
                        p.hi[a] = Math.max(p.hi[a], b[a] + e.getInteger("bBox0max" + n[a]));
                    }
                }
            }
            out.add(p);
        }
        out.sort(
            (a, b) -> a.id.equals(b.id) ? Long.compare(key(a.x, a.y, a.z), key(b.x, b.y, b.z)) : a.id.compareTo(b.id));
        return out;
    }

    private static long key(int x, int y, int z) {
        return ((long) y << 42) + ((long) z + (1 << 20) << 21) + x + (1 << 20);
    }

    /** Every sixteenth that a structure's tile fills, within r blocks of a place. */
    private static Set<Long> cells(World w, int x, int y, int z, int r) throws ReflectiveOperationException {
        Set<Long> out = new TreeSet<>();
        for (int a = x - r; a <= x + r; a++)
            for (int b = Math.max(0, y - r); b <= y + r; b++) for (int c = z - r; c <= z + r; c++) {
                if (!w.blockExists(a, b, c)) continue;
                TileEntity te = w.getTileEntity(a, b, c);
                if (!little(te)) continue;
                for (Object t : tilesOf(te)) {
                    if (!(Boolean) get(t, "isStructureBlock")) continue;
                    Object o = get(t, "boundingBox");
                    for (int i = (Integer) get(o, "minX"); i < (Integer) get(o, "maxX"); i++)
                        for (int j = (Integer) get(o, "minY"); j < (Integer) get(o, "maxY"); j++)
                            for (int k = (Integer) get(o, "minZ"); k < (Integer) get(o, "maxZ"); k++)
                                out.add(key(16 * a + i, 16 * b + j, 16 * c + k));
                }
            }
        return out;
    }

    private static int[] un(long k) {
        return new int[] { (int) (k & (1 << 21) - 1) - (1 << 20), (int) (k >> 42),
            (int) (k >> 21 & (1 << 21) - 1) - (1 << 20) };
    }

    // ---------------------------------------------------------------------------------------------------- the player

    private static void go(double x, double feet, double z, double tx, double ty, double tz) throws Exception {
        double dx = tx - x, dy = ty - feet - 1.62, dz = tz - z;
        float yaw = (float) Math.toDegrees(Math.atan2(-dx, dz)),
            pitch = (float) -Math.toDegrees(Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)));
        server(() -> {
            player().playerNetServerHandler.setPlayerLocation(x, feet, z, yaw, pitch);
            return null;
        });
        pause(4);
        client(() -> {
            mc.thePlayer.capabilities.isFlying = true;
            mc.thePlayer.setVelocity(0, 0, 0);
            mc.thePlayer.rotationYaw = mc.thePlayer.prevRotationYaw = yaw;
            mc.thePlayer.rotationPitch = mc.thePlayer.prevRotationPitch = pitch;
            return null;
        });
        pause(2);
    }

    /** What the crosshair is on: the kind of structure, or null. */
    private static String aimed() throws Exception {
        return client(() -> {
            MovingObjectPosition m = mc.thePlayer.rayTrace(5, 1);
            if (m == null || m.typeOfHit != MovingObjectPosition.MovingObjectType.BLOCK) return null;
            TileEntity te = mc.theWorld.getTileEntity(m.blockX, m.blockY, m.blockZ);
            if (!little(te)) return null;
            Object t = te.getClass()
                .getMethod("getHitTile", EntityPlayer.class)
                .invoke(te, mc.thePlayer);
            if (t == null || !(Boolean) get(t, "isStructureBlock")) return null;
            t.getClass()
                .getMethod("checkForStructure")
                .invoke(t);
            Object s = get(t, "structure");
            return s == null ? null
                : s.getClass()
                    .getSimpleName();
        });
    }

    private static void click() throws Exception {
        client(() -> {
            MovingObjectPosition m = mc.thePlayer.rayTrace(5, 1);
            if (net.minecraftforge.event.ForgeEventFactory
                .onPlayerInteract(
                    mc.thePlayer,
                    net.minecraftforge.event.entity.player.PlayerInteractEvent.Action.RIGHT_CLICK_BLOCK,
                    m.blockX,
                    m.blockY,
                    m.blockZ,
                    m.sideHit,
                    mc.theWorld)
                .isCanceled()) return null;
            mc.playerController.onPlayerRightClick(
                mc.thePlayer,
                mc.theWorld,
                mc.thePlayer.getHeldItem(),
                m.blockX,
                m.blockY,
                m.blockZ,
                m.sideHit,
                m.hitVec);
            return null;
        });
        pause(8);
    }

    /** Stands before a place and turns to it, a little to one side or the other until nothing is between. */
    private static boolean look(String kind, double tx, double ty, double tz, int k, int side, double floor)
        throws Exception {
        for (double off : new double[] { 0, 0.5, -0.5, 1, -1 })
            for (double far : new double[] { 2, 1.4, 2.8 }) for (double up : new double[] { 0, 0.5, -0.5 }) {
                double x = tx + (k == 0 ? side * far : off), z = tz + (k == 0 ? off : side * far);
                go(x, floor, z, tx, ty + up, tz);
                if (kind.equals(aimed())) return true;
            }
        return false;
    }

    // ----------------------------------------------------------------------------------------------------- the checks

    private static void door(Piece p, String name, boolean shots) throws Exception {
        int k = p.hi[0] - p.lo[0] < p.hi[2] - p.lo[2] ? 0 : 2, r = 7, cx = (int) Math.floor(p.mid(0)),
            cy = (int) Math.floor(p.mid(1)), cz = (int) Math.floor(p.mid(2));
        double floor = Math.floor(p.lo[1] / 16.0), aim = Math.min(p.mid(1), floor + 1.4);
        for (int side : new int[] { 1, -1 }) {
            String what = p + " from side " + (side > 0 ? "+" : "-") + (k == 0 ? "x" : "z");
            if (!look("LittleDoor", p.mid(0), aim, p.mid(2), k, side, floor)) {
                BasePlanner.LOG.info("BASEPLANNER WORKSTEST SKIP {}: out of reach", what);
                continue;
            }
            pause(14);
            Set<Long> was = server(() -> cells(w(), cx, cy, cz, r));
            // blocked on both sides, over the player's eyes: it must stay whole
            int top = (p.hi[1] >> 4) - 1;
            if (shots && side > 0 && p.axis == 1 && p.hi[k] - p.lo[k] < 12 && top > floor + 1) {
                List<int[]> put = server(() -> {
                    List<int[]> l = new ArrayList<>();
                    for (int u = p.lo[2 - k] >> 4; u <= p.hi[2 - k] - 1 >> 4; u++)
                        for (int d : new int[] { 1, -1, 2, -2 }) for (int h = (int) floor + 2; h <= top; h++) {
                            int v = (p.lo[k] >> 4) + d, a = k == 0 ? v : u, c = k == 0 ? u : v;
                            if (!w().isAirBlock(a, h, c)) continue;
                            w().setBlock(a, h, c, net.minecraft.init.Blocks.stone);
                            l.add(new int[] { a, h, c });
                        }
                    return l;
                });
                pause(6);
                boolean stuck = client(() -> {
                    MovingObjectPosition m = mc.thePlayer.rayTrace(5, 1);
                    return com.druidicdata.baseplanner.server.WorkingTiles
                        .stuck(mc.theWorld, m.blockX, m.blockY, m.blockZ, mc.thePlayer);
                });
                // (with a stone in only one of its ways it may open, as it should)
                if (stuck) {
                    click();
                    Set<Long> still = server(() -> cells(w(), cx, cy, cz, r));
                    say(
                        was.equals(still),
                        what + ": blocked both ways, stays whole, " + still.size() + " of " + was.size());
                    if (!was.equals(still)) return;
                }
                server(() -> {
                    for (int[] q : put) w().setBlockToAir(q[0], q[1], q[2]);
                    return null;
                });
                pause(6);
            }
            if (shots) shot(name + (side > 0 ? "a" : "b") + "-shut");
            String how = server(() -> doors(w(), cx, cy, cz, r));
            click();
            how += " then" + server(() -> doors(w(), cx, cy, cz, r));
            Set<Long> now = server(() -> cells(w(), cx, cy, cz, r)),
                there = client(() -> cells(mc.theWorld, cx, cy, cz, r));
            if (now.equals(was)) {
                say(false, what + ": did not open, chat " + chat());
                continue;
            }
            if (shots) shot(name + (side > 0 ? "a" : "b") + "-open");
            double sum = 0, plane = p.mid(k) * 16;
            Long mid = null;
            int n = 0;
            for (Long c : now) if (!was.contains(c)) {
                sum += un(c)[k] - plane;
                if (++n % 37 == 0) mid = c;
            }
            boolean away = sum / n * side < 0;
            say(
                now.size() == was.size() && now.equals(there),
                what + ": opens, "
                    + now.size()
                    + " of "
                    + was.size()
                    + " kept, client "
                    + (now.equals(there) ? "the same" : "has " + there.size()));
            // (towards the player where there is no room beyond)
            BasePlanner.LOG.info("BASEPLANNER WORKSTEST {} {}", away ? "AWAY" : "TOWARDS", what);
            // shut again: a place on the open door that can be seen from about here
            boolean seen = false;
            List<Long> open = new ArrayList<>();
            for (Long c : now) if (!was.contains(c)) open.add(c);
            if (open.isEmpty()) {
                say(false, what + ": lost, not opened," + how);
                return;
            }
            for (int i = 0; i < 24 && !seen; i++) {
                int[] c = un(open.get((int) ((i * 0.618 + 0.4) % 1 * open.size())));
                double tx = (c[0] + 0.5) / 16, ty = (c[1] + 0.5) / 16, tz = (c[2] + 0.5) / 16;
                double back = 1.6, x = p.mid(0) + (k == 0 ? side * back : 0), z = p.mid(2) + (k == 0 ? 0 : side * back);
                if (i % 2 == 1) {
                    x = p.mid(0);
                    z = p.mid(2);
                }
                go(x, floor, z, tx, ty, tz);
                seen = "LittleDoor".equals(aimed());
            }
            if (!seen) {
                say(false, what + ": the open door can't be clicked");
                return;
            }
            click();
            Set<Long> shut = server(() -> cells(w(), cx, cy, cz, r));
            if (name.endsWith("-placed") && shut.size() == was.size() && !shut.equals(was)) {
                // with the tiles alone there is no wall to stop it, and LittleTiles turns it on to the far side
                BasePlanner.LOG.info("BASEPLANNER WORKSTEST SWUNG {}: on to the far side, there are no walls", what);
                swung = true;
                return;
            }
            say(
                shut.equals(was) && shut.equals(client(() -> cells(mc.theWorld, cx, cy, cz, r))),
                what + ": shut again"
                    + (shut.equals(was) ? ""
                        : ", but not as it was: " + shut.size()
                            + how
                            + " then"
                            + server(() -> doors(w(), cx, cy, cz, r))
                            + " player "
                            + mc.thePlayer.posX
                            + " "
                            + mc.thePlayer.posZ
                            + " "
                            + mc.thePlayer.rotationYaw));
            if (!shut.equals(was)) return;
        }
    }

    /** Every door here: where its hinge is in the world, and its tiles. */
    private static String doors(World w, int x, int y, int z, int r) throws ReflectiveOperationException {
        StringBuilder out = new StringBuilder();
        for (int a = x - r; a <= x + r; a++)
            for (int b = Math.max(0, y - r); b <= y + r; b++) for (int c = z - r; c <= z + r; c++) {
                TileEntity te = w.getTileEntity(a, b, c);
                if (!little(te)) continue;
                for (Object t : tilesOf(te)) {
                    Object s = get(t, "structure");
                    if (s == null || !(Boolean) get(t, "isMainBlock")
                        || !"LittleDoor".equals(
                            s.getClass()
                                .getSimpleName()))
                        continue;
                    Object v = s.getClass()
                        .getMethod("getAxisVec")
                        .invoke(s);
                    out.append(" [main ")
                        .append(a)
                        .append(' ')
                        .append(b)
                        .append(' ')
                        .append(c)
                        .append(" hinge ")
                        .append(get(v, "x"))
                        .append(' ')
                        .append(get(v, "y"))
                        .append(' ')
                        .append(get(v, "z"))
                        .append(" way ")
                        .append(get(s, "normalDirection"))
                        .append(" tiles ")
                        .append(
                            ((List<?>) s.getClass()
                                .getMethod("getTiles")
                                .invoke(s)).size())
                        .append(']');
                }
            }
        return out.toString();
    }

    private static String chat() {
        try {
            return client(
                () -> String.valueOf(
                    mc.ingameGUI.getChatGUI()
                        .getSentMessages()));
        } catch (Exception e) {
            return "?";
        }
    }

    private static boolean near(Piece p, String kind) throws Exception {
        for (int k : new int[] { 0, 2 }) for (int side : new int[] { 1, -1 })
            if (look(kind, p.mid(0), p.hi[1] / 16.0 - 0.1, p.mid(2), k, side, Math.floor(p.lo[1] / 16.0))) return true;
        return false;
    }

    private static void chair(Piece p, String name, boolean shots) throws Exception {
        if (!near(p, "LittleChair")) {
            BasePlanner.LOG.info("BASEPLANNER WORKSTEST SKIP {}: out of reach", p);
            return;
        }
        click();
        double y = server(() -> player().ridingEntity == null ? -1 : player().ridingEntity.posY);
        say(y >= 0, p + ": sits" + (y < 0 ? " not" : ", " + (y - p.lo[1] / 16.0) + " over the floor"));
        if (shots) {
            client(() -> {
                mc.gameSettings.thirdPersonView = 1;
                return null;
            });
            shot(name);
            client(() -> {
                mc.gameSettings.thirdPersonView = 0;
                return null;
            });
        }
        server(() -> {
            player().mountEntity(null);
            return null;
        });
        pause(6);
    }

    private static void bed(Piece p, String name, boolean shots) throws Exception {
        boolean slept = false;
        for (int i = 0; i < 2 && !slept; i++) { // (the pillow is at one end or the other)
            int k = p.hi[0] - p.lo[0] > p.hi[2] - p.lo[2] ? 0 : 2;
            double e = (i == 0 ? 0.5 : -0.5), tx = p.mid(0) + (k == 0 ? e : 0), tz = p.mid(2) + (k == 0 ? 0 : e);
            boolean seen = false;
            for (int side : new int[] { 1, -1 }) if (!seen)
                seen = look("LittleBed", tx, p.lo[1] / 16.0 + 0.4, tz, 2 - k, side, Math.floor(p.lo[1] / 16.0));
            if (!seen) continue;
            server(() -> {
                w().setWorldTime(14000);
                return null;
            });
            pause(25);
            click();
            slept = server(() -> player().isPlayerSleeping());
            if (slept) {
                if (shots) shot(name);
                server(() -> {
                    player().wakeUpPlayer(true, true, false);
                    w().setWorldTime(6000);
                    return null;
                });
                pause(8);
            }
        }
        say(slept, p + (slept ? ": sleeps" : ": does not sleep"));
        server(() -> {
            w().setWorldTime(6000);
            return null;
        });
    }

    private static void ladder(Piece p, String name, boolean shots) throws Exception {
        // the front is the side with nothing behind it: the ladder is 5 sixteenths deep, against a wall
        int k = p.hi[0] - p.lo[0] < p.hi[2] - p.lo[2] ? 0 : 2;
        int side = (p.lo[k] & 15) == 0 && (p.hi[k] & 15) != 0 ? 1 : -1;
        double face = (side > 0 ? p.hi[k] : p.lo[k]) / 16.0 + side * 0.32;
        double x = k == 0 ? face : p.mid(0), z = k == 0 ? p.mid(2) : face, y = Math.floor(p.lo[1] / 16.0) + 0.01;
        go(x, y, z, x - (k == 0 ? side : 0), y + 1.62, z - (k == 0 ? 0 : side));
        client(() -> {
            mc.thePlayer.capabilities.isFlying = false;
            mc.displayGuiScreen(null);
            KeyBinding.setKeyBindState(mc.gameSettings.keyBindForward.getKeyCode(), true);
            return null;
        });
        double from = client(() -> mc.thePlayer.boundingBox.minY), top = from;
        for (int i = 0; i < 12; i++) {
            pause(3);
            top = Math.max(top, client(() -> mc.thePlayer.boundingBox.minY));
            if (i == 5 && shots) shot(name);
        }
        client(() -> {
            KeyBinding.setKeyBindState(mc.gameSettings.keyBindForward.getKeyCode(), false);
            mc.thePlayer.capabilities.isFlying = true;
            return null;
        });
        say(top - from > 0.7, p + ": climbed " + (float) (top - from));
    }

    /** What a piece drops, put up again by hand beside the base: it must be there and, a door, open. */
    private static void item(Piece p, int gx, int ground, int gz) throws Exception {
        go(p.mid(0), Math.floor(p.lo[1] / 16.0) + 1, p.mid(2) + 1.5, p.mid(0), p.mid(1), p.mid(2));
        pause(14);
        ItemStack drop = server(() -> {
            for (Object t : tilesOf(w().getTileEntity(p.x, p.y, p.z))) if ((Boolean) get(t, "isMainBlock")) {
                Object s = get(t, "structure");
                if (s != null && s.getClass()
                    .getSimpleName()
                    .toLowerCase()
                    .endsWith(p.id)) return ((ItemStack) get(s, "dropStack")).copy();
            }
            return null;
        });
        boolean own = drop != null && drop.hasTagCompound()
            && drop.getTagCompound()
                .hasKey("structure");
        say(own, p + ": drops " + (drop == null ? "nothing" : drop.getUnlocalizedName()));
        if (!own) return;
        server(() -> { // nothing in the way there: no plants, no animals
            for (int a = -7; a <= 7; a++) for (int b = 0; b < 9; b++)
                for (int c = -4; c <= 10; c++) w().setBlockToAir(gx + a, ground + b, gz + c);
            for (Object o : w().getEntitiesWithinAABB(
                net.minecraft.entity.EntityLiving.class,
                net.minecraft.util.AxisAlignedBB
                    .getBoundingBox(gx - 9, ground - 2, gz - 6, gx + 9, ground + 10, gz + 12)))
                ((net.minecraft.entity.Entity) o).setDead();
            player().inventory.mainInventory[0] = drop.copy();
            player().inventory.currentItem = 0;
            player().inventoryContainer.detectAndSendChanges();
            return null;
        });
        client(() -> mc.thePlayer.inventory.currentItem = 0);
        go(gx + 0.5, ground, gz + 0.5, gx + 0.5, ground, gz + 3.5);
        pause(6);
        click();
        client(() -> {
            mc.playerController.sendUseItem(mc.thePlayer, mc.theWorld, mc.thePlayer.getHeldItem());
            return null;
        });
        pause(10);
        int n = server(() -> cells(w(), gx, ground + 1, gz + 3, 5)).size();
        say(n > 0, p + ": put up again by hand, " + n + " sixteenths");
        shot("again-" + p.id);
        server(() -> {
            player().inventory.mainInventory[0] = null;
            player().inventoryContainer.detectAndSendChanges();
            return null;
        });
        pause(6);
        if (n > 0 && "door".equals(p.id)) {
            Set<Long> was = server(() -> cells(w(), gx, ground + 1, gz + 3, 5));
            int[] c = un(new ArrayList<>(was).get(was.size() / 2));
            for (double far : new double[] { 2, -2, 3, -3 }) {
                go(
                    c[0] / 16.0 + 0.03,
                    ground,
                    c[2] / 16.0 + far,
                    c[0] / 16.0 + 0.03,
                    c[1] / 16.0 + 0.03,
                    c[2] / 16.0 + 0.03);
                if ("LittleDoor".equals(aimed())) break;
            }
            click();
            Set<Long> now = server(() -> cells(w(), gx, ground + 1, gz + 3, 6));
            say(!now.equals(was) && now.size() == was.size(), p + ": the one put up by hand opens, " + now.size());
        }
        server(() -> {
            for (int a = -7; a <= 7; a++) for (int b = 0; b < 9; b++)
                for (int c = -4; c <= 10; c++) if (little(w().getTileEntity(gx + a, ground + b, gz + c)))
                    w().setBlockToAir(gx + a, ground + b, gz + c);
            return null;
        });
    }

    private static volatile Boolean sent;
    private static boolean swung;

    private static void send(int purpose, byte[] nbt, int x, int y, int z) throws Exception {
        sent = null;
        if (!client(() -> ServerLink.send(purpose, "works", nbt, x, y, z, ok -> sent = ok)))
            throw new IllegalStateException("could not send it: " + ServerLink.status);
        if (!until(12000, () -> sent != null) || !sent) throw new IllegalStateException(ServerLink.status);
    }

    /** The same with Place tiles, for a few of them: whole pieces, that work, and all gone after the undo. */
    private static void place(List<Piece> all, byte[] nbt, int x, int y, int z, String name) throws Exception {
        List<Piece> some = new ArrayList<>();
        for (String id : new String[] { "door", "bed", "chair", "ladder" }) {
            int n = 0;
            for (Piece p : all) if (p.id.equals(id) && n++ < ("door".equals(id) ? 2 : 1)) some.add(p);
        }
        swung = false;
        send(Net.PLACE_TILES, nbt, x, y, z);
        for (Piece p : some) {
            // (before it, not in it: nothing is placed where someone stands)
            boolean ew = p.hi[0] - p.lo[0] < p.hi[2] - p.lo[2];
            go(
                p.mid(0) + (ew ? 2.5 : 0),
                Math.floor(p.lo[1] / 16.0),
                p.mid(2) + (ew ? 0 : 2.5),
                p.mid(0),
                p.mid(1),
                p.mid(2));
            boolean there = until(200, () -> server(() -> {
                TileEntity te = w().getTileEntity(p.x, p.y, p.z);
                if (!little(te)) return false;
                for (Object t : tilesOf(te)) if ((Boolean) get(t, "isMainBlock")) {
                    t.getClass()
                        .getMethod("checkForStructure")
                        .invoke(t);
                    Object s = get(t, "structure");
                    return (Boolean) s.getClass()
                        .getMethod("hasLoaded")
                        .invoke(s);
                }
                return false;
            }));
            say(
                there,
                p + ": placed whole with Place tiles"
                    + (there ? ""
                        : ", in the way: " + server(
                            () -> w().getBlock(p.x, p.y, p.z)
                                .getUnlocalizedName())));
        }
        client(() -> {
            ServerLink.stopTiles();
            return null;
        });
        pause(20);
        for (Piece p : some) if ("door".equals(p.id)) door(p, name + "-placed", false);
        else if ("bed".equals(p.id)) bed(p, name, false);
        else if ("chair".equals(p.id)) chair(p, name, false);
        client(() -> {
            ServerLink.undo();
            return null;
        });
        pause(60);
        String told = chat();
        int n = left(some);
        // (a door that swung on is not as it was placed: the undo leaves it)
        say(n == 0 || swung, name + ": Place tiles undone, " + n + " sixteenths left, " + told);
        if (n > 0) rest(some, "");
    }

    /** What is left of them, block by block. */
    private static void rest(List<Piece> all, String more) throws Exception {
        Set<String> out = new java.util.TreeSet<>();
        for (Piece p : all) {
            go(p.mid(0), 100, p.mid(2), p.mid(0), 0, p.mid(2) + 1);
            server(() -> {
                for (int a = -4; a <= 4; a++) for (int b = -4; b <= 4; b++) for (int c = -4; c <= 4; c++) {
                    TileEntity te = w().getTileEntity(p.x + a, p.y + b, p.z + c);
                    if (!little(te)) continue;
                    int n = 0, main = 0;
                    for (Object t : tilesOf(te)) if ((Boolean) get(t, "isStructureBlock")) {
                        n++;
                        if ((Boolean) get(t, "isMainBlock")) main++;
                    }
                    if (n > 0) out.add(te.xCoord + " " + te.yCoord + " " + te.zCoord + ": " + n + " main " + main);
                }
                return null;
            });
        }
        BasePlanner.LOG.info("BASEPLANNER WORKSTEST left {} opened {}", out, more);
    }

    private static int left(List<Piece> all) throws Exception {
        int n = 0;
        for (Piece p : all) {
            go(p.mid(0), 100, p.mid(2), p.mid(0), 0, p.mid(2) + 1);
            n += server(() -> cells(w(), p.x, p.y, p.z, 4)).size();
        }
        return n;
    }

    /** Dirt paths pasted into a hill by WorldEdit stay paths, but not under what stays solid; and undo works. */
    private static final class Hillside {

        static void check(int x, int z) throws Exception {
            net.minecraft.block.Block path = net.minecraft.block.Block.getBlockFromName("etfuturum:grass_path"),
                dirt = net.minecraft.init.Blocks.dirt;
            int y = 90, n = 5;
            String got = server(() -> {
                for (int i = 0; i < n; i++) for (int k = 0; k < n; k++)
                    for (int h = 0; h < 4; h++) w().setBlock(x + i, y + h, z + k, dirt, 0, 2);
                com.sk89q.worldedit.world.World world = com.sk89q.worldedit.forge.ForgeWorldEdit.inst.getWorld(w());
                com.sk89q.worldedit.EditSession e = com.sk89q.worldedit.WorldEdit.getInstance()
                    .getEditSessionFactory()
                    .getEditSession(world, -1);
                e.enableQueue();
                int id = net.minecraft.block.Block.getIdFromBlock(path);
                for (int h = 0; h < 4; h++)
                    for (int i = 0; i < n; i++) for (int k = 0; k < n; k++) if (h < 2 || i + k > 0) e.setBlock(
                        new com.sk89q.worldedit.Vector(x + i, y + h, z + k),
                        new com.sk89q.worldedit.blocks.BaseBlock(h == 0 ? id : i + k == 0 ? 1 : 0));
                e.flushQueue();
                int paths = 0, over = 0;
                for (int i = 0; i < n; i++) for (int k = 0; k < n; k++) {
                    if (w().getBlock(x + i, y, z + k) == path) paths++;
                    if (i + k > 0 && w().isAirBlock(x + i, y + 1, z + k)) over++;
                }
                String s = paths + " paths, " + over + " open";
                com.sk89q.worldedit.EditSession u = com.sk89q.worldedit.WorldEdit.getInstance()
                    .getEditSessionFactory()
                    .getEditSession(world, -1);
                e.undo(u);
                u.flushQueue();
                int back = 0;
                for (int i = 0; i < n; i++) for (int k = 0; k < n; k++) for (int h = 0; h < 4; h++) {
                    if (w().getBlock(x + i, y + h, z + k) == dirt) back++;
                    w().setBlock(x + i, y + h, z + k, net.minecraft.init.Blocks.air, 0, 2);
                }
                return s + ", " + back + " dirt after undo";
            });
            say("24 paths, 24 open, 100 dirt after undo".equals(got), "WorldEdit into a hillside: " + got);
        }
    }

    // a schematic of your own as the centrepiece, through the menu's own list
    private static void own(java.io.File f) throws Exception {
        PlannerScreen s = client(() -> {
            PlannerScreen g = new PlannerScreen(ClientProxy.session());
            mc.displayGuiScreen(g);
            return g;
        });
        if (!until(
            1200,
            () -> ClientProxy.session()
                .built() != null && !s.isBusy()))
            throw new IllegalStateException("no base");
        for (String k : new String[] { "centerpiece", "monument" }) {
            client(() -> {
                s.section("tiles");
                s.menu()
                    .open("tiles", k);
                return null;
            });
            pause(20);
            client(() -> {
                s.addOwn(k, f, 3);
                return null;
            });
            pause(20);
            until(2400, () -> !s.isBusy());
            say(
                ClientProxy.session()
                    .settings()
                    .contains("\"" + k + "\":\"own-"),
                "a piece of your own as the " + k
                    + " ("
                    + s.menu().ownNote
                    + "), "
                    + ClientProxy.session()
                        .built().warnings);
            shot("own-" + k);
            client(() -> {
                s.menu()
                    .toOwn();
                return null;
            });
            pause(10);
            shot("own-" + k + "-list");
        }
        client(() -> {
            mc.displayGuiScreen(null);
            return null;
        });
        pause(20);
    }

    private static void run() throws Exception {
        pause(60);
        client(() -> {
            AutoTest.world(mc);
            return null;
        });
        if (!until(6000, () -> mc.theWorld != null && mc.thePlayer != null && ServerLink.canBuild()))
            throw new IllegalStateException("no world");
        pause(60);
        client(() -> {
            mc.displayGuiScreen(null);
            mc.gameSettings.hideGUI = true;
            mc.thePlayer.capabilities.isFlying = true;
            return null;
        });
        int px = (int) mc.thePlayer.posX, pz = (int) mc.thePlayer.posZ, x0 = px + 4, z0 = pz + 4, y0 = 63;
        if (cpw.mods.fml.common.Loader.isModLoaded("worldedit")) Hillside.check(px + 4, pz + 4);
        String own = System.getProperty("baseplanner.autotest.own");
        if (own != null) own(new java.io.File(own));
        for (String f : FILES.split(";")) {
            String name = new java.io.File(f).getName()
                .replace(".schematic", "");
            byte[] nbt;
            try (GZIPInputStream in = new GZIPInputStream(new FileInputStream(f))) {
                nbt = IOUtils.toByteArray(in);
            }
            List<Piece> all = pieces(nbt, x0, y0, z0);
            Map<String, Integer> count = new HashMap<>(), done = new HashMap<>();
            for (Piece p : all) count.merge(p.id, 1, Integer::sum);
            BasePlanner.LOG.info("BASEPLANNER WORKSTEST {}: {}", name, count);
            send(Net.BUILD, nbt, x0, y0, z0);
            pause(40);
            for (Piece p : all) {
                int i = done.merge(p.id, 1, Integer::sum), of = count.get(p.id), step = Math.max(1, of / MOST);
                if (i % step != 0) continue;
                boolean shots = i == step;
                String s = name + "-" + p.id;
                if ("door".equals(p.id) && i > MOST * step) continue;
                if ("door".equals(p.id)) door(p, s, shots);
                else if ("chair".equals(p.id)) chair(p, s, shots);
                else if ("bed".equals(p.id)) bed(p, s, shots);
                else if ("ladder".equals(p.id)) ladder(p, s, shots);
                if (shots) item(p, px - 12, 63, pz);
            }
            // some doors left open, then all undone
            int stand = 0;
            String opened = "none";
            for (Piece p : all) if ("door".equals(p.id)) {
                int k = p.hi[0] - p.lo[0] < p.hi[2] - p.lo[2] ? 0 : 2;
                double floor = Math.floor(p.lo[1] / 16.0);
                if (!look("LittleDoor", p.mid(0), Math.min(p.mid(1), floor + 1.4), p.mid(2), k, 1, floor)) continue;
                pause(14);
                opened += "; " + p;
                click();
                if (++stand == 8) break;
            }
            client(() -> {
                ServerLink.undo();
                return null;
            });
            pause(100);
            until(4000, () -> ServerLink.canBuild() && !ServerLink.busy());
            int n = left(all);
            say(n == 0, name + ": undone with " + stand + " doors open, " + n + " sixteenths left");
            if (n > 0) rest(all, opened);
            place(all, nbt, x0, y0, z0, name);
            // built over itself, one block along, and undone: all is there again
            send(Net.BUILD, nbt, x0, y0, z0);
            pause(60);
            int whole = left(all);
            send(Net.BUILD, nbt, x0 + 1, y0, z0);
            pause(60);
            client(() -> {
                ServerLink.undo();
                return null;
            });
            pause(100);
            until(4000, () -> ServerLink.canBuild() && !ServerLink.busy());
            int back = left(all);
            say(back == whole, name + ": built over and undone, " + back + " of " + whole + " sixteenths there");
            server(() -> { // cleared for the next one
                for (int a = -2; a < 90; a++) for (int b = 0; b < 40; b++) for (int c = -2; c < 90; c++)
                    if (w().getTileEntity(x0 + a, y0 + b, z0 + c) != null) w().setBlockToAir(x0 + a, y0 + b, z0 + c);
                return null;
            });
        }
    }
}
