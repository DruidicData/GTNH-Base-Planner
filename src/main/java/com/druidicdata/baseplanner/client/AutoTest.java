package com.druidicdata.baseplanner.client;

import java.io.File;
import java.security.MessageDigest;

import net.minecraft.client.Minecraft;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.engine.Built;
import com.druidicdata.baseplanner.engine.Facing;

import cpw.mods.fml.common.FMLCommonHandler;

/**
 * A check for dev runs only, with -Dbaseplanner.autotest=true: at the main menu, opens the planner screen, presses
 * Randomize with a fixed seed, saves the base as a .schematic, logs its file and the SHA-256 of its NBT, and loads
 * the file back with Schematica's own reader. Then it makes a flat creative world, places the base in front of the
 * player as "Place here" would (facing from the look direction, front-centre on the block looked at), checks that
 * Schematica shows it at the right corner, pastes it with WorldEdit, compares the world block by block with the
 * schematic, does the same for the other three facings, leaves the view up for a few seconds (for a screenshot), and
 * quits the game. Schematica and WorldEdit
 * are both in the dev run.
 */
final class AutoTest {

    static final int SEED = Integer.getInteger("baseplanner.autotest.seed", 2026);
    private static PlannerScreen screen;
    private static int step, wait;
    // -PautotestPlans=C:/a.json;C:/b.json: only these plans are placed, pasted, built and undone, one after the other
    private static final java.util.ArrayDeque<String> PLANS = new java.util.ArrayDeque<>();
    static {
        String p = System.getProperty("baseplanner.autotest.plans");
        if (p != null) java.util.Collections.addAll(PLANS, p.split(";"));
    }
    private static final boolean ONLY_PLANS = !PLANS.isEmpty();
    private static String planName = "";

    // the next of those plans, built by the planner from the start
    private static void nextPlan() throws java.io.IOException {
        File f = new File(PLANS.poll());
        planName = f.getName()
            .replaceAll("\\.json$", "");
        String json = new String(java.nio.file.Files.readAllBytes(f.toPath()), java.nio.charset.StandardCharsets.UTF_8);
        com.google.gson.JsonObject plan = PlannerScreen.parse(
            ClientProxy.session()
                .settings());
        for (java.util.Map.Entry<String, com.google.gson.JsonElement> e : PlannerScreen.parse(json)
            .entrySet()) plan.add(e.getKey(), e.getValue());
        ClientProxy.session()
            .setSettings(plan.toString());
        BasePlanner.LOG.info("BASEPLANNER AUTOTEST plan {}", planName);
        tries = cycle = 0;
        facing = 3; // (pasted in the last facing, and then built with Build now in the first)
    }

    private static boolean widthWas; // whether the plan had the width locked before the padlock was pressed

    private AutoTest() {}

    // Schematica's reader, by reflection: Schematica is optional
    private static Object read(File f) throws Exception {
        Class<?> format;
        try {
            format = Class.forName("com.github.lunatrius.schematica.world.schematic.SchematicFormat");
        } catch (ClassNotFoundException e) {
            return null;
        }
        return format.getMethod("readFromFile", File.class)
            .invoke(null, f);
    }

    private static void schematica(File f) throws Exception {
        if (!SchematicaLink.present()) {
            BasePlanner.LOG.info("BASEPLANNER AUTOTEST schematica=absent");
            return;
        }
        Object s = read(f);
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

    private static final String WORLD = "baseplanner-autotest";
    private static final int GROUND = 63; // the flat world's grass
    private static int tx, tz, facing;

    // a fresh flat creative world with cheats (WorldEdit needs them), ground at Y 63
    static void world(Minecraft mc) {
        net.minecraft.world.storage.ISaveFormat saves = mc.getSaveLoader();
        saves.flushCache();
        saves.deleteWorldDirectory(WORLD);
        net.minecraft.world.WorldSettings ws = new net.minecraft.world.WorldSettings(
            2026L,
            net.minecraft.world.WorldSettings.GameType.CREATIVE,
            false,
            false,
            net.minecraft.world.WorldType.FLAT);
        ws.enableCommands();
        ws.func_82750_a("2;7,59x1,3x3,2;1;");
        mc.gameSettings.pauseOnLostFocus = false; // the test window may never have focus
        // no mobs: an enderman taking a block would change the world the test compares
        mc.gameSettings.difficulty = net.minecraft.world.EnumDifficulty.PEACEFUL;
        BasePlanner.LOG.info("BASEPLANNER AUTOTEST world=creating");
        mc.launchIntegratedServer(WORLD, "Base Planner autotest", ws);
    }

    /** host:port of a dedicated server to test on (-PautotestServer=...), instead of a single player world. */
    private static final String SERVER = System.getProperty("baseplanner.autotest.server");

    // a dedicated server with this mod and WorldEdit, a flat world and this player an operator (see README)
    private static void connect(Minecraft mc) {
        mc.gameSettings.pauseOnLostFocus = false;
        BasePlanner.LOG.info("BASEPLANNER AUTOTEST connecting to {}", SERVER);
        // through FML, as the --server launch option does (it pings the server and readies the mods' handshake)
        String[] hp = SERVER.split(":");
        cpw.mods.fml.client.FMLClientHandler.instance()
            .connectToServerAtStartup(hp[0], hp.length > 1 ? Integer.parseInt(hp[1]) : 25565);
    }

    // the world the base is checked in: the server's own in single player, else what the server sent this client
    private static net.minecraft.world.World checked() {
        Minecraft mc = Minecraft.getMinecraft();
        return mc.isSingleplayer() ? net.minecraft.server.MinecraftServer.getServer().worldServers[0] : mc.theWorld;
    }

    /**
     * A paused game's server does nothing, and the looks at its world wait for it: closes what paused the game (a click
     * outside the test's window, another mod's screen) and says to wait a tick.
     */
    static boolean paused() {
        Minecraft mc = Minecraft.getMinecraft();
        if (!mc.isGamePaused()) return false;
        if (mc.currentScreen != null)
            BasePlanner.LOG.info("BASEPLANNER AUTOTEST the game was paused by {}: going on", mc.currentScreen);
        mc.displayGuiScreen(null);
        return true;
    }

    /**
     * Runs a look at the world on the thread that owns it. In single player that is the server's, not this one:
     * reading its world from here can load a chunk while the server saves or changes that same chunk (a base reaches
     * past the view distance, where chunks come and go), and the changes to one of the two copies are lost.
     */
    static <T> T onWorldThread(java.util.concurrent.Callable<T> look) throws Exception {
        if (!Minecraft.getMinecraft()
            .isSingleplayer()) return look.call();
        java.util.concurrent.FutureTask<T> task = new java.util.concurrent.FutureTask<>(look);
        LOOKS.add(task);
        try {
            return task.get(60, java.util.concurrent.TimeUnit.SECONDS);
        } catch (java.util.concurrent.TimeoutException e) { // what the server is at instead
            for (java.util.Map.Entry<Thread, StackTraceElement[]> t : Thread.getAllStackTraces()
                .entrySet()) {
                if (!"Server thread".equals(
                    t.getKey()
                        .getName()))
                    continue;
                Throwable at = new Throwable(
                    "the server thread, " + t.getKey()
                        .getState());
                at.setStackTrace(t.getValue());
                BasePlanner.LOG.error("BASEPLANNER AUTOTEST the server did not answer for a minute", at);
            }
            throw e;
        } catch (java.util.concurrent.ExecutionException e) {
            throw e.getCause() instanceof Exception ? (Exception) e.getCause() : e;
        }
    }

    private static final java.util.Queue<java.util.concurrent.FutureTask<?>> LOOKS = new java.util.concurrent.ConcurrentLinkedQueue<>();

    /** Runs the looks asked for between two server ticks (registered only for the autotest). */
    public static final class ServerLooks {

        @cpw.mods.fml.common.eventhandler.SubscribeEvent
        public void onServerTick(cpw.mods.fml.common.gameevent.TickEvent.ServerTickEvent e) {
            if (e.phase != cpw.mods.fml.common.gameevent.TickEvent.Phase.END) return;
            chunks();
            java.util.concurrent.FutureTask<?> t;
            while ((t = LOOKS.poll()) != null) t.run();
        }
    }

    // chunks the game unloaded while Build now or its undo was to hold them: there must be none
    private static final java.util.concurrent.atomic.AtomicInteger DROPPED = new java.util.concurrent.atomic.AtomicInteger();

    /**
     * A slow disk, while Build now is tested: each chunk far from the player takes 60 ms to write. Not while the game
     * waits for all of it to be written, as JourneyMap has it do when a dimension unloads: that would take minutes.
     */
    public static final class SlowDisk {

        // the file writer's only boolean: something waits for it to finish
        private static final java.lang.reflect.Field WAITED_FOR = waitedFor();

        private static java.lang.reflect.Field waitedFor() {
            for (java.lang.reflect.Field f : net.minecraft.world.storage.ThreadedFileIOBase.class.getDeclaredFields())
                if (f.getType() == boolean.class) {
                    f.setAccessible(true);
                    return f;
                }
            throw new IllegalStateException("no flag in ThreadedFileIOBase");
        }

        private static boolean hurry() {
            try {
                return WAITED_FOR.getBoolean(net.minecraft.world.storage.ThreadedFileIOBase.threadedIOInstance);
            } catch (IllegalAccessException e) {
                return true;
            }
        }

        @cpw.mods.fml.common.eventhandler.SubscribeEvent
        public void onUnload(net.minecraftforge.event.world.ChunkEvent.Unload e) {
            net.minecraft.world.chunk.Chunk c = e.getChunk();
            if (step >= 22 && step <= 24
                && !e.world.isRemote
                && com.druidicdata.baseplanner.server.ServerSide
                    .holds(e.world.provider.dimensionId, c.xPosition, c.zPosition))
                DROPPED.incrementAndGet();
        }

        @cpw.mods.fml.common.eventhandler.SubscribeEvent
        public void onSave(net.minecraftforge.event.world.ChunkDataEvent.Save e) {
            if (step < 22 || step > 24 || !(e.world instanceof net.minecraft.world.WorldServer w)) return;
            net.minecraft.world.chunk.Chunk c = e.getChunk();
            if (w.getPlayerManager()
                .func_152621_a(c.xPosition, c.zPosition)) return;
            e.getData()
                .setTag("baseplannerSlow", new net.minecraft.nbt.NBTTagByte((byte) 0) {

                    @Override
                    public byte getId() { // asked for as the tag is written, by the thread that writes the files
                        if (Thread.currentThread()
                            .getName()
                            .contains("File IO") && !hurry()) try {
                                Thread.sleep(30); // (asked twice)
                            } catch (InterruptedException x) {
                                Thread.currentThread()
                                    .interrupt();
                            }
                        return super.getId();
                    }
                });
        }
    }

    // how many times to build and undo (-PautotestCycles=...)
    private static final int CYCLES = Integer.getInteger("baseplanner.autotest.cycles", 1);
    private static int cycle;

    // From Build now's first block to the end of its undo, the game's autosave (every 45 s) comes every few ticks and
    // unloads the chunks far from the player: Build now must not lose a block to it. For WorldEdit's paste, which
    // takes several ticks and is not this mod's to guard, the base's chunks stay loaded.
    private static void chunks() {
        net.minecraft.server.MinecraftServer server = net.minecraft.server.MinecraftServer.getServer();
        net.minecraft.world.WorldServer w = server.worldServers[0];
        if (step >= 22 && step <= 24) {
            if (server.getTickCounter() % 3 == 0) try {
                w.saveAllChunks(true, null);
            } catch (net.minecraft.world.MinecraftException e) {
                throw new RuntimeException(e);
            }
            return;
        }
        if (step != 8 && step != 9) return;
        Built b = Placement.current();
        if (b == null) return;
        for (int x = Placement.x0 >> 4; x <= Placement.x0 + b.width - 1 >> 4; x++)
            for (int z = Placement.z0 >> 4; z <= Placement.z0 + b.length - 1 >> 4; z++)
                w.theChunkProviderServer.loadChunk(x, z);
    }

    private static void inWorld(Minecraft mc) throws Exception {
        if (step == 5) {
            if (mc.theWorld == null || mc.thePlayer == null || mc.currentScreen != null) return;
            step = 6;
            wait = 60; // let the chunks load
            mc.thePlayer.sendChatMessage("/gamerule doMobSpawning false");
            if (SERVER != null) {
                BasePlanner.LOG.info(
                    "BASEPLANNER AUTOTEST on a dedicated server: server half {}, WorldEdit {}, Build now {}",
                    ServerLink.known() ? "here" : "absent",
                    ServerLink.worldEdit() ? "offered" : "not offered",
                    ServerLink.canBuild() ? "allowed" : "not allowed");
                mc.thePlayer.sendChatMessage("/gamemode 1");
            }
        } else if (step == 6 && --wait <= 0) {
            // stand looking at the ground ahead in each direction in turn: "Place here" puts the front-centre on the
            // block looked at, the front towards the player; each facing goes on fresh ground, 96 blocks apart
            int look = (facing + 2) & 3; // north, east, south, west: the turns 0, 1, 2, 3
            int[] ahead = { 0, 8, -8, 0, 0, -8, 8, 0 }; // ahead of the player, per look (south, west, north, east)
            tx = (int) Math.floor(mc.thePlayer.posX) + ahead[2 * look];
            tz = (int) Math.floor(mc.thePlayer.posZ) + ahead[2 * look + 1];
            mc.thePlayer.rotationYaw = look * 90f;
            // the last two facings go to WorldEdit through the server half, as on a dedicated server
            ServerLink.forceUpload = facing >= 2;
            Placement.placeAt(ClientProxy.session(), tx, GROUND, tz, Facing.fromLook(look));
            step = 7;
            wait = 2400;
        } else if (step == 7) {
            if (--wait <= 0) throw new IllegalStateException("placing took too long");
            Built b = Placement.current();
            if (b == null || Placement.previewing() || (Placement.worldEditReachable() && !Placement.inWorldEdit()))
                return;
            if (facing >= 2 || SERVER != null) BasePlanner.LOG.info(
                "BASEPLANNER AUTOTEST worldedit through the server: {}",
                ServerLink.worldEdit() ? "OK" : "not offered");
            int[] a = Facing.anchor(b.width, b.length, Placement.q);
            int x0 = tx - a[0], y0 = GROUND - b.floorY, z0 = tz - a[1];
            String want = SchematicaLink.bare(Placement.fileName()) + "@" + x0 + "," + y0 + "," + z0,
                got = SchematicaLink.loaded();
            BasePlanner.LOG.info(
                "BASEPLANNER AUTOTEST placed facing={} front={} size={}x{}x{} corner={},{},{} floorY={} schematica={} {}",
                Placement.q,
                Facing.front(Placement.q),
                b.width,
                b.height,
                b.length,
                Placement.x0,
                Placement.y0,
                Placement.z0,
                b.floorY,
                got,
                want.equals(got) ? "OK" : "WRONG, expected " + want);
            if (Placement.q != facing) throw new IllegalStateException("facing " + Placement.q + ", not " + facing);
            if (!want.equals(got)) throw new IllegalStateException("Schematica shows " + got + ", not " + want);
            if (!Placement.worldEditReachable()) {
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST worldedit=absent");
                next();
                return;
            }
            step = 8;
            wait = 40 + b.nbt.length / 100_000; // WorldEdit loads the clipboard in the background
        } else if (step == 8 && --wait <= 0) {
            WorldEditLink.paste();
            step = 9;
            wait = 1200;
        } else if (step == 9 && --wait % 20 == 0) {
            // WorldEdit pastes over several ticks: look every second until it matches, for up to a minute
            if (compare(Placement.current(), wait <= 0, "worldedit=pasted")) next();
        } else if (step == 10 && --wait <= 0) {
            if (NeiLink.loaded()) {
                // NEI: a block's recipes from the block picker (right-click a row), and Esc comes back to it
                PlannerScreen.side = false;
                screen = new PlannerScreen(ClientProxy.session());
                mc.displayGuiScreen(screen);
                com.google.gson.JsonObject part = new com.google.gson.JsonObject();
                part.addProperty("key", "wall");
                part.addProperty("label", "Walls");
                screen.pickPart(part);
                for (char c : "stone bricks".toCharArray()) screen.keyTyped(c, 0);
                step = 11;
                wait = 2400;
            } else step = 15;
        } else if (step == 11) {
            if (--wait <= 0) throw new IllegalStateException("NEI: the picker found no stone bricks");
            BlockPicker p = screen.picker();
            if (p == null || p.list() == null || !p.upToDate()) return;
            com.google.gson.JsonArray rows = p.list()
                .getAsJsonArray("rows");
            for (int i = 0; i < rows.size(); i++) {
                com.google.gson.JsonObject r = rows.get(i)
                    .getAsJsonObject();
                if ("minecraft:stonebrick".equals(SettingsColumn.str(r, "id")) && SettingsColumn.num(r, "meta") == 0) {
                    neiRow = "row:" + i;
                    scrolls = 0;
                    step = 12;
                    wait = 20;
                    return;
                }
            }
            throw new IllegalStateException("NEI: no minecraft:stonebrick in " + rows.size() + " rows");
        } else if (step == 12 && --wait <= 0) { // the mouse over the row, as a player's
            int[] r = screen.picker()
                .where(neiRow);
            if (r == null || r[3] < 20) { // not in view yet: scroll the list down to it
                screen.picker()
                    .wheel(-120);
                if (++scrolls > 200) throw new IllegalStateException("NEI: " + neiRow + " was not drawn");
                wait = 2;
                return;
            }
            neiX = r[0] + 30;
            neiY = r[1] + r[3] / 2;
            NeiLink.pretend(new int[] { neiX, neiY });
            step = 13;
            wait = 10;
        } else if (step == 13 && --wait <= 0) {
            if (!"minecraft:stonebrick:0".equals(NeiLink.hovered()))
                throw new IllegalStateException("NEI: the block under the mouse is " + NeiLink.hovered());
            screen.mouseClicked(neiX, neiY, 1);
            String opened = mc.currentScreen == null ? "none"
                : mc.currentScreen.getClass()
                    .getName();
            if (!opened.endsWith("GuiCraftingRecipe"))
                throw new IllegalStateException("NEI: right-click opened " + opened);
            BasePlanner.LOG.info("BASEPLANNER AUTOTEST nei recipes open for minecraft:stonebrick:0");
            step = 14;
            wait = 60;
        } else if (step == 14 && --wait <= 0) { // Esc in NEI: back to the planner, the picker still open
            java.lang.reflect.Method k = net.minecraft.client.gui.GuiScreen.class
                .getDeclaredMethod(deobf() ? "keyTyped" : "func_73869_a", char.class, int.class);
            k.setAccessible(true);
            k.invoke(mc.currentScreen, (char) 27, org.lwjgl.input.Keyboard.KEY_ESCAPE);
            if (mc.currentScreen != screen || screen.picker() == null)
                throw new IllegalStateException("NEI: Esc went to " + mc.currentScreen);
            NeiLink.pretend(null);
            BasePlanner.LOG.info("BASEPLANNER AUTOTEST nei OK: recipes from the picker, and back to the planner");
            screen.keyTyped((char) 27, org.lwjgl.input.Keyboard.KEY_ESCAPE);
            step = 15;
        } else if (step == 20 && --wait <= 0) {
            // Build now: on fresh ground, the server builds the locked base; then its undo puts the ground back
            ServerLink.forceUpload = false;
            tx = (int) Math.floor(mc.thePlayer.posX);
            tz = (int) Math.floor(mc.thePlayer.posZ) + 8;
            mc.thePlayer.rotationYaw = 0f;
            Placement.placeAt(ClientProxy.session(), tx, GROUND, tz, Facing.fromLook(0));
            // so the base's far side is past the view distance, wherever the player started (on a dedicated server only
            // what this client is sent can be compared, so there it stays in view)
            if (SERVER == null && !ONLY_PLANS) back(-96);
            step = 21;
            wait = 2400;
        } else if (step == 21) {
            if (--wait <= 0) throw new IllegalStateException("Build now: placing took too long");
            if (!Placement.buildable() || !ServerLink.canBuild() || ServerLink.busy()) return;
            Built b = Placement.current();
            if (SERVER == null && !ONLY_PLANS && !onWorldThread(() -> reachesOutOfView(b))) return; // the player is not
                                                                                                    // there yet
            before = onWorldThread(() -> {
                // (a chest in the way that faces where the game would not turn it: Undo has to bring it back as it was)
                int x = Placement.x0 + b.width / 2, y = Placement.y0 + 2, z = Placement.z0 + b.length / 2;
                checked().setBlock(x, y, z, net.minecraft.init.Blocks.chest, 5, 2);
                checked().setBlockMetadataWithNotify(x, y, z, 5, 2);
                return cells(b);
            });
            if (!Placement.build()) throw new IllegalStateException("Build now: could not send the base");
            step = 22;
            wait = 2400;
        } else if (step == 22) {
            if (--wait <= 0) throw new IllegalStateException("Build now took too long: " + ServerLink.status);
            if (ServerLink.busy() || wait % 20 != 0) return;
            // the server sends the last blocks just after it says it is done: look every second for up to 30 s
            if (!compare(Placement.current(), ++tries >= 30, "build=built")) return;
            tries = 0;
            BasePlanner.LOG.info("BASEPLANNER AUTOTEST build status: {}", ServerLink.status);
            Built b = Placement.current();
            onWorldThread(() -> shapes(b));
            if (ONLY_PLANS) { // a picture of it, from the air in front of a corner
                step = 25;
                wait = 1;
                return;
            }
            step = 23;
            wait = 200;
        } else if (step == 25 && --wait <= 0) {
            Built b = Placement.current();
            double far = 0.75 * Math.max(b.width, Math.max(b.length, b.height));
            mc.gameSettings.hideGUI = true;
            mc.gameSettings.renderDistanceChunks = 16;
            mc.thePlayer.capabilities.isFlying = true;
            look(
                Placement.x0 + b.width + far * 0.6,
                Placement.y0 + b.height * 0.9 + 6,
                Placement.z0 - far * 0.6,
                Placement.x0 + b.width / 2.0,
                Placement.y0 + b.height * 0.45,
                Placement.z0 + b.length / 2.0);
            step = 26;
            wait = 400; // the chunks are drawn
        } else if (step == 26 && --wait <= 0) {
            shot("plan-" + planName + ".png");
            mc.gameSettings.hideGUI = false;
            step = 23;
            wait = 200;
        } else if (step == 23) {
            if (--wait <= 0) throw new IllegalStateException("Build now: no undo offered");
            if (!ServerLink.canUndo()) return;
            ServerLink.undo();
            step = 24;
            wait = 2400;
        } else if (step == 24) {
            if (--wait <= 0) throw new IllegalStateException("Undo took too long: " + ServerLink.status);
            if (ServerLink.busy() || wait % 20 != 0) return;
            Built b = Placement.current();
            int[] after = onWorldThread(() -> cells(b));
            int i = 0, same = 0, turf = 0;
            String first = null;
            for (int x = 0; x < b.width; x++) for (int y = 0; y < b.height; y++) for (int z = 0; z < b.length; z++) {
                int was = before[i], now = after[i++];
                if (was == now || leaves(was, now)) same++;
                else if (turf(was) && turf(now)) { // grass the base covered, gone to dirt (Build now left it as it was)
                    same++;
                    turf++;
                } else if (first == null) first = (Placement.x0 + x) + ","
                    + (Placement.y0 + y)
                    + ","
                    + (Placement.z0 + z)
                    + " "
                    + now
                    + " not "
                    + was;
            }
            if (same != before.length && ++tries < 30) return; // look again in a second
            BasePlanner.LOG.info(
                "BASEPLANNER AUTOTEST undo cells={} restored={} grassToDirt={} firstDifference={} status: {}",
                before.length,
                same,
                turf,
                first,
                ServerLink.status);
            if (same != before.length)
                throw new IllegalStateException("Undo left " + (before.length - same) + " cells changed");
            if (DROPPED.get() > 0)
                throw new IllegalStateException("Build now let go of " + DROPPED + " chunks before it was done");
            BasePlanner.LOG.info("BASEPLANNER AUTOTEST build now OK: built as the schematic, and undone");
            if (++cycle < CYCLES) {
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST build cycle {} of {}", cycle, CYCLES);
                tries = 0;
                step = 21;
                wait = 2400;
                return;
            }
            if (ONLY_PLANS) {
                if (!PLANS.isEmpty()) {
                    nextPlan();
                    eastward();
                    step = 6;
                    wait = 80;
                } else step = 15;
                return;
            }
            Placement.cancel();
            if (SERVER == null) back(96);
            sidePanel();
        } else if (step == 15) {
            BasePlanner.LOG.info("BASEPLANNER AUTOTEST DONE");
            step = 0;
            FMLCommonHandler.instance()
                .exitJava(0, false);
        }
    }

    // the player at a place, looking at another
    private static void look(double x, double y, double z, double tx, double ty, double tz) {
        net.minecraft.client.entity.EntityClientPlayerMP p = Minecraft.getMinecraft().thePlayer;
        double dx = tx - x, dy = ty - y, dz = tz - z;
        p.sendChatMessage("/tp " + p.getCommandSenderName() + " " + x + " " + y + " " + z);
        p.rotationYaw = p.prevRotationYaw = (float) Math.toDegrees(Math.atan2(-dx, dz));
        p.rotationPitch = p.prevRotationPitch = (float) -Math.toDegrees(Math.atan2(dy, Math.hypot(dx, dz)));
    }

    // the player onto fresh ground east of the last base
    private static void eastward() {
        net.minecraft.client.entity.EntityClientPlayerMP p = Minecraft.getMinecraft().thePlayer;
        p.sendChatMessage(
            "/tp " + p.getCommandSenderName()
                + " "
                + (Placement.x0 + 2 * apart())
                + " "
                + (GROUND + 1)
                + " "
                + (Math.floor(p.posZ) + 0.5));
    }

    // what a built base's blocks keep beside their id: every ArchitectureCraft piece with its shape and turn, every
    // block of LittleTiles with its tiles
    private static boolean shapes(Built b) throws java.io.IOException {
        net.minecraft.nbt.NBTTagList l = net.minecraft.nbt.CompressedStreamTools
            .read(new java.io.DataInputStream(new java.io.ByteArrayInputStream(b.nbt)))
            .getTagList("TileEntities", 10);
        net.minecraft.world.World w = checked();
        int slopes = 0, slopesSame = 0, tiled = 0, tiledSame = 0, other = 0;
        String first = null;
        for (int i = 0; i < l.tagCount(); i++) {
            net.minecraft.nbt.NBTTagCompound t = l.getCompoundTagAt(i), is = new net.minecraft.nbt.NBTTagCompound();
            int x = Placement.x0 + t.getInteger("x"), y = Placement.y0 + t.getInteger("y"),
                z = Placement.z0 + t.getInteger("z");
            net.minecraft.tileentity.TileEntity te = w.getTileEntity(x, y, z);
            if (te != null) te.writeToNBT(is);
            boolean slope = t.hasKey("Shape"), little = t.hasKey("tilesCount"), ok = te != null;
            for (String k : slope ? new String[] { "Shape", "side", "turn", "BaseName", "BaseData" }
                : new String[] { "tilesCount" })
                // (a number that is 0 may be left out)
                if (t.hasKey(k) && (is.hasKey(k) || t.getInteger(k) != 0 || "BaseName".equals(k))
                    && !t.getTag(k)
                        .equals(is.getTag(k)))
                    ok = false;
            if (slope) {
                slopes++;
                if (ok) slopesSame++;
            } else if (little) {
                tiled++;
                if (ok) tiledSame++;
            } else other++;
            if (!ok && (slope || little) && first == null) first = x + "," + y + "," + z + " " + is + " not " + t;
        }
        BasePlanner.LOG.info(
            "BASEPLANNER AUTOTEST shapes slopes={} same={} tiled={} same={} other={} firstDifference={}",
            slopes,
            slopesSame,
            tiled,
            tiledSame,
            other,
            first == null ? null : first.substring(0, Math.min(600, first.length())));
        // (a dev run may lack ArchitectureCraft: its blocks then read as air)
        if (cpw.mods.fml.common.Loader.isModLoaded("ArchitectureCraft") && slopesSame != slopes)
            throw new IllegalStateException("ArchitectureCraft pieces differ: " + first);
        if (tiledSame != tiled) throw new IllegalStateException("LittleTiles differ: " + first);
        return true;
    }

    // how far east of the last base the next one goes: a path laid under a block still there turns to dirt
    private static double apart() {
        Built b = Placement.current();
        return Math.max(96, Math.max(b.width, b.length) + 32) + 0.5;
    }

    // the next facing, or the end
    private static void next() {
        // WorldEdit keeps each paste for its undo: four of a large base with LittleTiles fill the memory
        Minecraft.getMinecraft().thePlayer.sendChatMessage("//clearhistory");
        if (++facing < 4) {
            // the next facing on fresh ground to the east, with the player there (as a player would stand)
            Minecraft mc = Minecraft.getMinecraft();
            mc.thePlayer.sendChatMessage(
                "/tp " + mc.thePlayer.getCommandSenderName()
                    + " "
                    + (Math.floor(mc.thePlayer.posX) + apart())
                    + " "
                    + (GROUND + 1)
                    + " "
                    + (Math.floor(mc.thePlayer.posZ) + 0.5));
            step = 6;
            wait = 80; // let the chunks there load
        } else {
            // then Build now, on fresh ground further east
            Minecraft mc = Minecraft.getMinecraft();
            mc.thePlayer.sendChatMessage(
                "/tp " + mc.thePlayer.getCommandSenderName()
                    + " "
                    + (Math.floor(mc.thePlayer.posX) + apart())
                    + " "
                    + (GROUND + 1)
                    + " "
                    + (Math.floor(mc.thePlayer.posZ) + 0.5));
            step = 20;
            wait = 80;
        }
    }

    // the settings that differ between two plans, for a failure's message
    private static String differ(com.google.gson.JsonObject a, com.google.gson.JsonObject b) {
        java.util.Set<String> keys = new java.util.TreeSet<>();
        if (a != null)
            for (java.util.Map.Entry<String, com.google.gson.JsonElement> e : a.entrySet()) keys.add(e.getKey());
        if (b != null)
            for (java.util.Map.Entry<String, com.google.gson.JsonElement> e : b.entrySet()) keys.add(e.getKey());
        StringBuilder out = new StringBuilder();
        for (String k : keys) {
            Object x = a == null ? null : a.get(k), y = b == null ? null : b.get(k);
            if (x == null ? y != null : !x.equals(y)) out.append(k)
                .append(": ")
                .append(x)
                .append(" / ")
                .append(y)
                .append("; ");
        }
        return out.length() > 600 ? out.substring(0, 600) : out.toString();
    }

    private static int[] before, hidden;
    private static String plan, shareLink;
    private static int tries;

    // the same leaves, but for the game's own mark to look whether they decay (a tree stood there; it goes by itself)
    private static boolean leaves(int was, int now) {
        return (was & ~8) == (now & ~8)
            && net.minecraft.block.Block.getBlockById(was >> 4) instanceof net.minecraft.block.BlockLeavesBase;
    }

    // grass or dirt, as cell() gives them
    private static boolean turf(int c) {
        int id = c >> 4;
        return id == net.minecraft.block.Block.getIdFromBlock(net.minecraft.init.Blocks.grass)
            || id == net.minecraft.block.Block.getIdFromBlock(net.minecraft.init.Blocks.dirt);
    }

    private static int cell(net.minecraft.world.World w, int x, int y, int z) {
        return net.minecraft.block.Block.getIdFromBlock(w.getBlock(x, y, z)) << 4 | w.getBlockMetadata(x, y, z);
    }

    // moves the player along Z
    private static void back(int blocks) {
        net.minecraft.client.entity.EntityClientPlayerMP p = Minecraft.getMinecraft().thePlayer;
        p.sendChatMessage(
            "/tp " + p.getCommandSenderName()
                + " "
                + (Math.floor(p.posX) + 0.5)
                + " "
                + (GROUND + 1)
                + " "
                + (Math.floor(p.posZ) + blocks + 0.5));
    }

    // whether some of the base is in chunks no player is near, which the game may unload
    private static boolean reachesOutOfView(Built b) {
        net.minecraft.server.management.PlayerManager near = ((net.minecraft.world.WorldServer) checked())
            .getPlayerManager();
        int far = 0;
        for (int x = Placement.x0 >> 4; x <= Placement.x0 + b.width - 1 >> 4; x++)
            for (int z = Placement.z0 >> 4; z <= Placement.z0 + b.length - 1 >> 4; z++)
                if (!near.func_152621_a(x, z)) far++;
        return far >= 20;
    }

    // every cell of the base where it stands, by x, then y, then z
    private static int[] cells(Built b) {
        net.minecraft.world.World w = checked();
        int[] out = new int[b.width * b.height * b.length];
        int i = 0;
        for (int x = 0; x < b.width; x++) for (int y = 0; y < b.height; y++)
            for (int z = 0; z < b.length; z++) out[i++] = cell(w, Placement.x0 + x, Placement.y0 + y, Placement.z0 + z);
        return out;
    }

    private static void sidePanel() {
        {
            // the planner as a side panel over the world, beside the last base (for a screenshot)
            PlannerScreen.side = true;
            Minecraft.getMinecraft()
                .displayGuiScreen(new PlannerScreen(ClientProxy.session()));
            BasePlanner.LOG.info("BASEPLANNER AUTOTEST side panel open");
            step = 10;
            wait = 160;
        }
    }

    // every block of the schematic (as Schematica reads it) against the world WorldEdit pasted into
    private static boolean compare(Built b, boolean last, String what) throws Exception {
        if (readOf != b) { // (once, and not on the server's thread: a large one takes seconds)
            read = read(
                new File(
                    ClientProxy.session()
                        .schematicsDir(),
                    Placement.fileName()));
            readOf = b;
        }
        return onWorldThread(() -> compareHere(b, last, what));
    }

    private static Built readOf;
    private static Object read;

    private static boolean compareHere(Built b, boolean last, String what) throws Exception {
        Object s = read;
        Class<?> api = Class.forName("com.github.lunatrius.schematica.api.ISchematic");
        java.lang.reflect.Method block = api.getMethod("getBlock", int.class, int.class, int.class),
            meta = api.getMethod("getBlockMetadata", int.class, int.class, int.class);
        net.minecraft.world.World w = checked();
        // every cell, air too: WorldEdit pastes the air, so the flat world's ground inside the base must be gone
        int cells = 0, same = 0, solid = 0, solidSame = 0, sameMeta = 0, solidMeta = 0;
        int turned = 0; // grass the base keeps the light from, gone to dirt since (the game does that by itself)
        String first = null;
        for (int x = 0; x < b.width; x++) for (int y = 0; y < b.height; y++) for (int z = 0; z < b.length; z++) {
            Object want = block.invoke(s, x, y, z);
            int wx = Placement.x0 + x, wy = Placement.y0 + y, wz = Placement.z0 + z;
            net.minecraft.block.Block got = w.getBlock(wx, wy, wz);
            boolean air = want == net.minecraft.init.Blocks.air;
            if (want == net.minecraft.init.Blocks.grass && got == net.minecraft.init.Blocks.dirt
                && w.getBlockLightOpacity(wx, wy + 1, wz) > 2) {
                turned++;
                got = net.minecraft.init.Blocks.grass;
            }
            cells++;
            if (!air) solid++;
            if (got == want) {
                same++;
                if (!air) solidSame++;
                int is = w.getBlockMetadata(wx, wy, wz), planned = (Integer) meta.invoke(s, x, y, z);
                // (the game marks leaves to check for decay, 8, when a log near them changes; those with 4 never decay)
                if (got instanceof net.minecraft.block.BlockLeaves && (planned & 4) != 0) is &= ~8;
                if (is == planned) {
                    sameMeta++;
                    if (!air) solidMeta++;
                }
            } else if (first == null) first = wx + ","
                + wy
                + ","
                + wz
                + " "
                + got.getUnlocalizedName()
                + " not "
                + ((net.minecraft.block.Block) want).getUnlocalizedName();
        }
        boolean ok = same == cells && solidSame == solid;
        if (!ok && !last) return false;
        BasePlanner.LOG.info(
            "BASEPLANNER AUTOTEST {} cells={} same={} sameMeta={} solid={} solidSame={} solidMeta={} grassToDirt={} firstDifference={}",
            what,
            cells,
            same,
            sameMeta,
            solid,
            solidSame,
            solidMeta,
            turned,
            first);
        if (ok && what.startsWith("build") && solidMeta != solid) ok = false; // Build now sets every block's meta
        if (!ok)
            throw new IllegalStateException(what + ": the world differs from the schematic: " + same + "/" + cells);
        return true;
    }

    // the form the screen drew, after the changes: the castle's section shows, the atrium goes up to the floors,
    // the width is locked, and the base was rebuilt from the changed plan
    private static void formCheck() {
        com.google.gson.JsonObject s = PlannerScreen.parse(
            ClientProxy.session()
                .settings()),
            form = screen.form();
        Built b = ClientProxy.session()
            .built();
        boolean castleShown = false, atrium3 = false, widthLocked = false;
        for (com.google.gson.JsonElement p : form.getAsJsonArray("panels"))
            for (com.google.gson.JsonElement g : p.getAsJsonObject()
                .getAsJsonArray("groups")) {
                    com.google.gson.JsonObject go = g.getAsJsonObject();
                    if ("castleF".equals(SettingsColumn.str(go, "id")))
                        castleShown = !SettingsColumn.bool(go, "hidden");
                    for (com.google.gson.JsonElement i : go.getAsJsonArray("items")) {
                        com.google.gson.JsonObject io = i.getAsJsonObject();
                        if ("atrium".equals(SettingsColumn.str(io, "key")))
                            atrium3 = SettingsColumn.num(io, "max") == 3;
                        if ("width".equals(SettingsColumn.str(io, "key")))
                            widthLocked = SettingsColumn.bool(io, "locked");
                    }
                }
        boolean ok = SettingsColumn.num(s, "floors") == 3 && "castle".equals(SettingsColumn.str(s, "style"))
            && castleShown
            && atrium3
            && widthLocked != widthWas
            && b != null
            && b.settings.equals(
                ClientProxy.session()
                    .settings());
        BasePlanner.LOG.info(
            "BASEPLANNER AUTOTEST form castle={} atriumMax3={} widthLock={}->{} rebuilt={} base={}x{}x{} {}",
            castleShown,
            atrium3,
            widthWas,
            widthLocked,
            b != null && b.settings.equals(
                ClientProxy.session()
                    .settings()),
            b == null ? 0 : b.width,
            b == null ? 0 : b.height,
            b == null ? 0 : b.length,
            ok ? "OK" : "WRONG");
        if (!ok) throw new IllegalStateException("The settings screen did not change the plan as expected");
    }

    // the screen used as a player uses it: mouse presses and keys at the places the controls were drawn
    private static void ui() throws java.io.IOException {
        if (step != stallStep) {
            stallStep = step;
            stall = 0;
            steadyN = 0;
        } else if (++stall > 1200) { // a minute on one step: say where it stopped, rather than wait for ever
            BlockPicker p = screen.picker();
            throw new IllegalStateException(
                "stuck at step " + step
                    + ": busy="
                    + screen.isBusy()
                    + " picker="
                    + (p == null ? "none" : "asked " + p.asked() + " upToDate " + p.upToDate())
                    + " overlay="
                    + (screen.overlay() == null ? "none"
                        : "ready " + screen.overlay()
                            .ready()));
        }
        if (--wait > 0 || screen.isBusy()) return;
        SettingsColumn col = screen.column();
        com.google.gson.JsonObject s = PlannerScreen.parse(
            ClientProxy.session()
                .settings());
        wait = 2;
        switch (step) {
            case 40: { // a setting's gallery: open it from its row
                if (!inView("gal:roomShape")) break;
                click(col.where("gal:roomShape"));
                if (!"roomShape".equals(
                    screen.menu()
                        .shown()))
                    throw new IllegalStateException("the Room shape gallery did not open");
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui gallery open");
                step = 41;
                wait = 60;
                break;
            }
            case 41: { // ...and pick a choice by its picture
                if (!inView(screen.menu().body, "pick:roomShape:round")) break;
                click(screen.menu().body.where("pick:roomShape:round"));
                step = 42;
                wait = 5;
                break;
            }
            case 42: { // Esc closes the gallery, not the planner; a number box: type a value
                expect("roomShape", "round", s);
                if (screen.menu()
                    .galleryOpen()) {
                    screen.keyTyped((char) 27, org.lwjgl.input.Keyboard.KEY_ESCAPE);
                    if (screen.menu()
                        .galleryOpen() || Minecraft.getMinecraft().currentScreen != screen)
                        throw new IllegalStateException("Escape did not close the gallery alone");
                    break;
                }
                if (!inView("box:width")) break;
                click(col.where("box:width"));
                for (int n = 0; n < 4; n++) screen.keyTyped('\b', org.lwjgl.input.Keyboard.KEY_BACK);
                for (char c : "100".toCharArray()) screen.keyTyped(c, 0);
                screen.keyTyped('\r', org.lwjgl.input.Keyboard.KEY_RETURN);
                step = 43;
                break;
            }
            case 43: { // a slider: drag it to the end
                expect("width", "100", s);
                if (!inView("range:length")) break;
                int[] r = col.where("range:length");
                screen.mouseClicked(r[0] + 3, r[1] + 5, 0);
                screen.mouseClickMove(r[0] + r[2] + 20, r[1] + 5, 0, 100);
                screen.mouseMovedOrUp(r[0] + r[2] + 20, r[1] + 5, 0);
                step = 44;
                break;
            }
            case 44: { // the castle's own settings: its button among the parts of the plan
                expect("length", "192", s);
                if (!inView("part:castle")) break;
                click(col.where("part:castle"));
                flank = SettingsColumn.bool(s, "flankTowers");
                step = 45;
                break;
            }
            case 45: { // ...turn one on or off
                if (!inView("check:flankTowers")) break;
                click(col.where("check:flankTowers"));
                step = 46;
                break;
            }
            case 46: {
                expect("flankTowers", String.valueOf(!flank), s);
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui castle options OK");
                step = 47;
                wait = 5;
                break;
            }
            case 47: { // find a setting by name
                click(screen.findBox());
                for (char c : "moat".toCharArray()) screen.keyTyped(c, 0);
                step = 48;
                wait = 10; // (until it is drawn)
                break;
            }
            case 48: {
                if (col.where("check:moat") == null)
                    throw new IllegalStateException("finding moat shows no Moat switch");
                BasePlanner.LOG
                    .info("BASEPLANNER AUTOTEST ui find OK: gallery, number box, slider, switch and find all work");
                step = MENUS ? 118 : 50;
                wait = 60;
                break;
            }
            case 50: { // the Blocks section: open the themes
                screen.showSection("blocks");
                scrolls = 0;
                step = 51;
                wait = 10;
                break;
            }
            case 51: {
                if (screen.blocks() == null) break;
                click(col.where("blocks:themes"));
                if (!"themeWin".equals(screen.window())) throw new IllegalStateException("the themes did not open");
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui themes open");
                step = 52;
                wait = 60;
                break;
            }
            case 52: { // ...choose a theme other than the one in use
                for (com.google.gson.JsonElement e : screen.blocks()
                    .getAsJsonArray("themes")) {
                    com.google.gson.JsonObject t = e.getAsJsonObject();
                    if (SettingsColumn.bool(t, "chosen")) continue;
                    theme = SettingsColumn.str(t, "name");
                    break;
                }
                int[] r = screen.windowColumn()
                    .where("theme:" + theme);
                if (r == null || r[1] + r[3] > screen.windowColumn().y + screen.windowColumn().h) {
                    screen.windowColumn()
                        .wheel(screen.windowColumn().x + 10, screen.windowColumn().y + 10, -120);
                    if (++scrolls > 80) throw new IllegalStateException("no " + theme + " theme");
                    break;
                }
                click(r);
                scrolls = 0;
                step = 53;
                break;
            }
            case 53: { // the theme is in use; close the window and open the picker for the walls
                expect("preset", theme, s);
                if (screen.window() != null) screen.keyTyped((char) 27, org.lwjgl.input.Keyboard.KEY_ESCAPE);
                int[] r = col.where("part:wall");
                if (r == null || r[1] + r[3] > col.y + col.h) {
                    col.wheel(col.x + 10, col.y + 10, -120);
                    if (++scrolls > 40) throw new IllegalStateException("no Walls part");
                    break;
                }
                click(r);
                if (screen.picker() == null) throw new IllegalStateException("the block picker did not open");
                for (char c : "black concrete".toCharArray()) screen.keyTyped(c, 0);
                step = 54;
                break;
            }
            case 54: { // the picker lists what was looked for
                BlockPicker p = screen.picker();
                com.google.gson.JsonObject l = p.list();
                if (l == null || !p.upToDate()) break;
                com.google.gson.JsonArray rows = l.getAsJsonArray("rows");
                if (rows.size() == 0) throw new IllegalStateException("the picker found no black concrete");
                for (com.google.gson.JsonElement e : rows) {
                    String q = (SettingsColumn.str(e.getAsJsonObject(), "label") + " "
                        + SettingsColumn.str(e.getAsJsonObject(), "id")).toLowerCase(java.util.Locale.ROOT);
                    if (!q.contains("black") || !q.contains("concrete"))
                        throw new IllegalStateException("the picker lists " + q);
                }
                picked = SettingsColumn.str(
                    rows.get(0)
                        .getAsJsonObject(),
                    "id");
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui picker: {} ({})", SettingsColumn.str(l, "count"), picked);
                step = 55;
                wait = 60;
                break;
            }
            case 55: { // ...choose the first
                click(
                    screen.picker()
                        .where("row:0"));
                step = 56;
                break;
            }
            case 56: { // the walls changed and the plan no longer follows the theme; now find a block by colour
                String wall = s.getAsJsonObject("palette")
                    .getAsJsonObject("wall")
                    .get("id")
                    .getAsString();
                if (!picked.equals(wall) || !s.get("preset")
                    .isJsonNull()) throw new IllegalStateException("the walls are " + wall + ", not " + picked);
                int[] r = col.where("part:floor");
                if (r == null || r[1] + r[3] > col.y + col.h) {
                    col.wheel(col.x + 10, col.y + 10, -120);
                    if (++scrolls > 40) throw new IllegalStateException("no Floors part");
                    break;
                }
                click(r);
                step = 61;
                break;
            }
            case 61: { // the picker is drawn: search by colour, and tick Glowing
                click(
                    screen.picker()
                        .where("mode:colour"));
                for (char c : "c03030".toCharArray()) screen.keyTyped(c, 0);
                step = 62;
                break;
            }
            case 62: {
                click(
                    screen.picker()
                        .where("glow"));
                step = 57;
                break;
            }
            case 57: {
                BlockPicker p = screen.picker();
                com.google.gson.JsonObject l = p.list();
                if (l == null || !p.upToDate()
                    || !SettingsColumn.str(l, "count")
                        .equals("nearest to #c03030"))
                    break;
                com.google.gson.JsonObject first = l.getAsJsonArray("rows")
                    .get(0)
                    .getAsJsonObject();
                picked = SettingsColumn.str(first, "id") + ":" + SettingsColumn.num(first, "meta");
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui colour: nearest {}", picked);
                step = 58;
                wait = 60;
                break;
            }
            case 58: {
                click(
                    screen.picker()
                        .where("row:0"));
                step = 59;
                break;
            }
            case 59: { // the floor is that block, glowing; then the materials list of the rebuilt base
                com.google.gson.JsonObject fl = s.getAsJsonObject("palette")
                    .getAsJsonObject("floor");
                String got = SettingsColumn.str(fl, "id") + ":" + SettingsColumn.num(fl, "meta");
                if (!picked.equals(got)) throw new IllegalStateException("the floor is " + got + ", not " + picked);
                Built b = ClientProxy.session()
                    .built();
                if (b == null || !b.settings.equals(
                    ClientProxy.session()
                        .settings()))
                    break;
                screen.showSection("materials");
                com.google.gson.JsonObject m = PlannerScreen.parse(b.materials);
                BasePlanner.LOG.info(
                    "BASEPLANNER AUTOTEST ui materials: {} blocks of {} kinds, floor glowing={}",
                    SettingsColumn.num(m, "total"),
                    m.getAsJsonArray("rows")
                        .size(),
                    SettingsColumn.bool(fl, "glow"));
                step = 60;
                wait = 80;
                break;
            }
            case 60: {
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui blocks OK: themes, parts, picker and materials all work");
                step = 70;
                wait = 2;
                break;
            }
            case 70: { // the light levels of the built base
                screen.showSection("light");
                step = 71;
                wait = 10;
                break;
            }
            case 71: {
                Built b = current();
                if (b == null) break;
                com.google.gson.JsonObject l = PlannerScreen.parse(b.light);
                if (l.getAsJsonArray("bars")
                    .size() == 0) throw new IllegalStateException("no light levels");
                for (int n = 0; n < 30; n++) col.wheel(col.x + 10, col.y + 10, -120); // down to the light levels
                BasePlanner.LOG.info(
                    "BASEPLANNER AUTOTEST ui light: {} heights; {}",
                    l.getAsJsonArray("bars")
                        .size(),
                    SettingsColumn.str(l, "note"));
                step = 72;
                scrolls = 0;
                wait = 60;
                break;
            }
            case 72: { // the Rooms section: rename the first room
                // (first, on down at the end of the light section: the list stops there)
                col.wheel(col.x + 10, col.y + 10, -120);
                if (++scrolls < 60) break;
                if (col.pastEnd()) throw new IllegalStateException("the column scrolls past its end");
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui scroll OK: the column stops at its end");
                screen.showSection("rooms");
                RoomsPanel.pick(screen.roomList(), 0);
                scrolls = 0;
                step = 73;
                wait = 10;
                break;
            }
            case 73: {
                if (!inView("text:room")) break;
                click(col.where("text:room"));
                for (int n = 0; n < 40; n++) screen.keyTyped('\b', org.lwjgl.input.Keyboard.KEY_BACK);
                for (char c : "Smeltery".toCharArray()) screen.keyTyped(c, 0);
                screen.keyTyped('\r', org.lwjgl.input.Keyboard.KEY_RETURN);
                step = 74;
                break;
            }
            case 74: { // ...then choose its accent block
                if (!settled()) break;
                if (!String.valueOf(s.get("roomNames"))
                    .contains("Smeltery"))
                    throw new IllegalStateException("the room was not renamed: " + s.get("roomNames"));
                if (!inView("room:accent")) break;
                click(col.where("room:accent"));
                if (screen.picker() == null) throw new IllegalStateException("the accent's picker did not open");
                for (char c : "black concrete".toCharArray()) screen.keyTyped(c, 0);
                step = 75;
                break;
            }
            case 75: {
                BlockPicker p = screen.picker();
                if (p.list() == null || !p.upToDate()) break;
                picked = SettingsColumn.str(
                    p.list()
                        .getAsJsonArray("rows")
                        .get(0)
                        .getAsJsonObject(),
                    "id");
                step = 76;
                wait = 20;
                break;
            }
            case 76: {
                click(
                    screen.picker()
                        .where("row:0"));
                step = 77;
                break;
            }
            case 77: { // ...and its own floor design
                if (!settled()) break;
                if (!String.valueOf(s.get("roomOverrides"))
                    .contains(picked))
                    throw new IllegalStateException("the accent is not " + picked + ": " + s.get("roomOverrides"));
                if (!inView("room:floor")) break;
                click(col.where("room:floor"));
                if (!"floor".equals(
                    screen.menu()
                        .shown()))
                    throw new IllegalStateException("the floor designs did not open");
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui rooms gallery");
                step = 78;
                wait = 60; // a picture of it
                break;
            }
            case 78: {
                if (scrolls == 0) shot("rooms-gallery.png");
                if (!inView(screen.menu().body, "pick:floor:tiles")) break;
                click(screen.menu().body.where("pick:floor:tiles"));
                step = 79;
                break;
            }
            case 79: {
                if (!settled()) break;
                if (!String.valueOf(s.get("roomOverrides"))
                    .contains("\"floor\":\"tiles\""))
                    throw new IllegalStateException("no floor design: " + s.get("roomOverrides"));
                if (!screen.menu()
                    .galleryOpen()) throw new IllegalStateException("the floor designs closed with the change");
                screen.menu()
                    .closeGallery();
                BasePlanner.LOG
                    .info("BASEPLANNER AUTOTEST ui rooms: {} {}", s.get("roomNames"), s.get("roomOverrides"));
                step = floorMap() == null ? 120 : 140; // (a core from before the map has only the list)
                wait = 60;
                break;
            }
            case 140: { // the map: a click on the second room picks it
                if (!inView("rooms:plan")) break;
                com.google.gson.JsonObject map = floorMap();
                com.google.gson.JsonArray at = map.getAsJsonArray("at")
                    .get(1)
                    .getAsJsonArray();
                int[] r = col.where("rooms:plan");
                screen.mouseClicked(
                    r[0] + (int) (at.get(0)
                        .getAsDouble() * r[2]
                        / SettingsColumn.num(map, "w")),
                    r[1] + (int) (at.get(1)
                        .getAsDouble() * r[3]
                        / SettingsColumn.num(map, "l")),
                    0);
                if (!RoomsPanel.picked()
                    .equals(java.util.Collections.singleton(roomKeyOf(1))))
                    throw new IllegalStateException("the map's second room is not picked: " + RoomsPanel.picked());
                // and on the main map, a click on the middle of the first room's outline picks it alone
                RoomsPanel.pick(screen.roomList(), 0);
                int[] box = RoomsPanel.outlines(screen.roomList(), screen.layer())
                    .get(0);
                RoomsPanel.pick(screen.roomList(), 1);
                int[] big = screen.map()
                    .toScreen((box[0] + box[2]) / 2f, (box[1] + box[3]) / 2f);
                screen.mouseClicked(big[0], big[1], 0);
                if (!RoomsPanel.picked()
                    .equals(java.util.Collections.singleton(roomKeyOf(0))))
                    throw new IllegalStateException("the main map's first room is not picked: " + RoomsPanel.picked());
                step = 141;
                wait = 60;
                break;
            }
            case 141: { // copy the first room's look (named and coloured above) to the whole floor
                if (!inView("rooms:copy")) break;
                RoomsPanel.pick(screen.roomList(), 0);
                step = 142;
                wait = 5;
                break;
            }
            case 142: {
                if (!inView("rooms:copy")) break;
                click(col.where("rooms:copy"));
                step = 143;
                wait = 5;
                break;
            }
            case 143: {
                if (!inView("rooms:whole")) break;
                click(col.where("rooms:whole"));
                step = 144;
                wait = 60; // a picture of it
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui rooms copy");
                break;
            }
            case 144: {
                if (scrolls == 0) shot("rooms-copy.png");
                if (!inView("rooms:copygo")) break;
                click(col.where("rooms:copygo"));
                step = 145;
                wait = 10;
                break;
            }
            case 145: { // ...then pick them all and reset them, the first one's name too
                if (!settled()) break;
                int rooms = floorRooms().size(), like = String.valueOf(s.get("roomOverrides"))
                    .split("\"floor\"", -1).length - 1;
                if (like != rooms)
                    throw new IllegalStateException("the look went to " + like + " of " + rooms + " rooms");
                if (!inView("rooms:whole")) break;
                click(col.where("rooms:whole"));
                if (RoomsPanel.picked()
                    .size() != rooms) throw new IllegalStateException("Whole floor picks " + RoomsPanel.picked());
                step = 146;
                wait = 60;
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui rooms several");
                break;
            }
            case 146: {
                if (scrolls == 0) shot("rooms-several.png");
                if (!inView("rooms:clear")) break;
                click(col.where("rooms:clear"));
                step = 147;
                wait = 10;
                break;
            }
            case 147: {
                if (!settled()) break;
                if (!"{}".equals(String.valueOf(s.get("roomOverrides")))
                    || !"{}".equals(String.valueOf(s.get("roomNames"))))
                    throw new IllegalStateException("the rooms were not reset: " + s.get("roomOverrides"));
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui room map OK: picked, copied to all, reset");
                step = 148;
                wait = 10;
                break;
            }
            case 148: { // the list: a room opens in place, and the corridors' line has a pair of colours
                if (!inView("rooms:list")) break;
                click(col.where("rooms:list"));
                RoomsPanel.pick(screen.roomList(), 1);
                step = 149;
                wait = 60; // a picture of it
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui rooms list");
                break;
            }
            case 149: {
                if (scrolls == 0) shot("rooms-list.png");
                step = 252;
                break;
            }
            case 255: { // (a castle has no corridors: a ring for these)
                if (!settled()) break;
                if (!inView("rooms:halls")) break;
                click(col.where("rooms:halls"));
                step = 250;
                wait = 10;
                break;
            }
            case 256: {
                if (!settled()) break;
                if (!"{}".equals(String.valueOf(s.get("roomOverrides"))))
                    throw new IllegalStateException("the corridors were not reset: " + s.get("roomOverrides"));
                screen.set("style", new com.google.gson.JsonPrimitive("castle"));
                step = 257;
                wait = 10;
                break;
            }
            case 257: {
                if (!settled()) break;
                RoomsPanel.pick(screen.roomList(), 0);
                if (!inView("rooms:map")) break;
                click(col.where("rooms:map"));
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui room list OK: opened in place, found, corridors");
                step = 120;
                wait = 10;
                break;
            }
            case 250: {
                if (!inView("room:accent")) break;
                click(col.where("room:accent"));
                for (char c : "black concrete".toCharArray()) screen.keyTyped(c, 0);
                step = 251;
                break;
            }
            case 251: {
                if (screen.picker() != null) {
                    BlockPicker p = screen.picker();
                    if (p.list() == null || !p.upToDate() || p.where("row:0") == null) break;
                    click(p.where("row:0"));
                    wait = 20;
                    break;
                }
                if (!settled()) break;
                if (!String.valueOf(s.get("roomOverrides"))
                    .contains("#halls"))
                    throw new IllegalStateException("the corridors have no colour: " + s.get("roomOverrides"));
                step = 253;
                wait = 60; // a picture of it
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui rooms halls");
                break;
            }
            case 253: {
                if (scrolls == 0) shot("rooms-halls.png");
                if (!inView("rooms:clear")) break;
                click(col.where("rooms:clear"));
                step = 256;
                wait = 10;
                break;
            }
            case 252: { // words to look for: one line left
                if (!settled()) break;
                if (!inView("text:rooms-find")) break;
                click(col.where("text:rooms-find"));
                for (char c : "keep".toCharArray()) screen.keyTyped(c, 0);
                screen.keyTyped('\r', org.lwjgl.input.Keyboard.KEY_RETURN);
                step = 254;
                wait = 10;
                break;
            }
            case 254: {
                int lines = 0;
                for (int n = 0; n < floorRooms().size(); n++) if (col.where("roomrow:" + n) != null) lines++;
                if (lines != 1) throw new IllegalStateException("looking for the keep leaves " + lines + " rooms");
                RoomsPanel.pick(screen.roomList(), 0); // (which clears the words)
                screen.set("style", new com.google.gson.JsonPrimitive("ring"));
                step = 255;
                wait = 10;
                break;
            }
            case 120: { // the size for all rooms: both boxes typed in at once, before the base is built again
                col.expand("Settings for all rooms");
                if (!inView("lock:allRoomSize") || !inView("text:allSize:w")) break;
                for (String[] b : new String[][] { { "text:allSize:w", "20" }, { "text:allSize:l", "18" } }) {
                    click(col.where(b[0]));
                    for (int n = 0; n < 4; n++) screen.keyTyped('\b', org.lwjgl.input.Keyboard.KEY_BACK);
                    for (char c : b[1].toCharArray()) screen.keyTyped(c, 0);
                    screen.keyTyped('\r', org.lwjgl.input.Keyboard.KEY_RETURN);
                }
                click(col.where("lock:allRoomSize"));
                step = 121;
                wait = 10;
                break;
            }
            case 121: { // ...then a machine to fit in the first room
                if (!settled()) break;
                if (!PlannerScreen.parse("{\"w\":20,\"l\":18}")
                    .equals(s.get("allRoomSize")))
                    throw new IllegalStateException("the size for all rooms is " + s.get("allRoomSize"));
                if (!String.valueOf(s.get("locks"))
                    .contains("allRoomSize")) throw new IllegalStateException("All rooms is not locked");
                sizable = firstRoom("sizable"); // (not a castle's corner tower, which keeps its size)
                RoomsPanel.pick(screen.roomList(), sizable);
                if (!inView("room:fit")) break;
                click(col.where("room:fit"));
                step = 122;
                wait = 10;
                break;
            }
            case 122: { // the second machine: 5 x 5, so 13 x 13 inside
                if (!inView(screen.menu().body, "pick:fit:13")) break;
                click(screen.menu().body.where("pick:fit:13"));
                screen.menu()
                    .closeGallery();
                step = 123;
                wait = 10;
                break;
            }
            case 123: {
                if (!settled()) break;
                if (!String.valueOf(s.get("roomOverrides"))
                    .contains("\"size\":{\"w\":13,\"l\":13}"))
                    throw new IllegalStateException("no size for the machine: " + s.get("roomOverrides"));
                if (!inView("roomSize:clear")) break;
                BasePlanner.LOG.info(
                    "BASEPLANNER AUTOTEST ui room sizes: all rooms {}, one {}",
                    s.get("allRoomSize"),
                    s.get("roomOverrides"));
                step = 124;
                wait = 60;
                break;
            }
            case 124: { // back to the sizes as laid out
                if (!inView("roomSize:clear")) break;
                click(col.where("roomSize:clear"));
                step = 125;
                wait = 10;
                break;
            }
            case 125: {
                if (!settled()) break;
                if (String.valueOf(s.get("roomOverrides"))
                    .contains("\"size\"")) throw new IllegalStateException("the room's size was not cleared");
                if (!inView("lock:allRoomSize") || !inView("allSize:clear")) break;
                click(col.where("allSize:clear"));
                click(col.where("lock:allRoomSize"));
                step = 126;
                wait = 10;
                break;
            }
            case 126: {
                if (!settled()) break;
                if (s.get("allRoomSize") != null && !s.get("allRoomSize")
                    .isJsonNull()) throw new IllegalStateException("the size for all rooms was not cleared");
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui room sizes OK: all rooms, a machine to fit, cleared");
                picked = SettingsColumn.str(s, "style");
                screen.set("style", new com.google.gson.JsonPrimitive("city"));
                step = 127;
                wait = 10;
                break;
            }
            case 127: { // a district building's own size
                if (!settled()) break;
                sizable = firstRoom("building");
                RoomsPanel.pick(screen.roomList(), sizable);
                if (!inView("text:bldSize:w")) break;
                click(col.where("text:bldSize:w"));
                for (char c : "25".toCharArray()) screen.keyTyped(c, 0);
                screen.keyTyped('\r', org.lwjgl.input.Keyboard.KEY_RETURN);
                step = 128;
                wait = 10;
                break;
            }
            case 128: {
                if (!settled()) break;
                if (!String.valueOf(s.get("roomOverrides"))
                    .contains("\"bsize\":{\"w\":25,\"l\":0}"))
                    throw new IllegalStateException("no size for the building: " + s.get("roomOverrides"));
                if (!inView("bldSize:clear")) break;
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui building size OK: {}", s.get("roomOverrides"));
                step = 129;
                wait = 60;
                break;
            }
            case 129: { // a pyramid: its rooms can't be sized, so there are no boxes
                if (!inView("bldSize:clear")) break;
                click(col.where("bldSize:clear"));
                step = 130;
                wait = 10;
                break;
            }
            case 130: {
                if (!settled()) break;
                screen.set("style", new com.google.gson.JsonPrimitive("pyramid"));
                step = 131;
                wait = 10;
                break;
            }
            case 131: {
                if (!settled()) break;
                if (screen.roomList()
                    .get("all")
                    .isJsonObject()) throw new IllegalStateException("a pyramid's rooms have size boxes");
                screen.showSection("plan");
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui pyramid OK");
                step = 132;
                wait = 60;
                break;
            }
            case 132: { // back to the style before
                screen.set("style", new com.google.gson.JsonPrimitive(picked));
                step = 133;
                wait = 10;
                break;
            }
            case 133: {
                if (!settled()) break;
                step = 80;
                break;
            }
            case 80: { // the gradient maker, from the walls' gradient line
                screen.showSection("blocks");
                scrolls = 0;
                step = 81;
                wait = 10;
                break;
            }
            case 81: {
                int[] r = col.where("gradient:wall");
                if (r == null || r[1] + r[3] > col.y + col.h) {
                    col.wheel(col.x + 10, col.y + 10, -120);
                    if (++scrolls > 40) throw new IllegalStateException("no gradient line for the walls");
                    break;
                }
                click(r);
                if (!(screen.overlay() instanceof GradientWindow))
                    throw new IllegalStateException("the gradient maker did not open");
                step = 82;
                break;
            }
            case 82: { // one more step
                Overlay o = screen.overlay();
                if (!o.ready()) break;
                expectSteps(o, 6);
                if (!press(o, "n:+")) break;
                step = 83;
                break;
            }
            case 83: { // a middle block
                Overlay o = screen.overlay();
                if (!o.ready()) break;
                expectSteps(o, 7);
                if (!press(o, "middle")) break;
                step = 84;
                break;
            }
            case 84: { // dithered
                Overlay o = screen.overlay();
                if (!o.ready()) break;
                if (o.view.getAsJsonArray("stops")
                    .size() != 3) throw new IllegalStateException("no middle block");
                if (!press(o, "blend:dither")) break;
                step = 85;
                break;
            }
            case 85: { // pick the third step's block by hand
                Overlay o = screen.overlay();
                if (!o.ready()) break;
                expect("blend", "dither", o.view);
                if (!press(o, "step:2")) break;
                if (screen.picker() == null) throw new IllegalStateException("the step's picker did not open");
                step = 86;
                break;
            }
            case 86: {
                BlockPicker p = screen.picker();
                if (p.list() == null || !p.upToDate()) break;
                com.google.gson.JsonObject row = p.list()
                    .getAsJsonArray("rows")
                    .get(3)
                    .getAsJsonObject();
                picked = SettingsColumn.str(row, "id") + ":" + SettingsColumn.num(row, "meta");
                step = 87;
                wait = 20;
                break;
            }
            case 87: {
                click(
                    screen.picker()
                        .where("row:3"));
                step = 88;
                break;
            }
            case 88: {
                Overlay o = screen.overlay();
                if (screen.picker() != null || !o.ready()) break;
                com.google.gson.JsonObject st = o.view.getAsJsonArray("steps")
                    .get(2)
                    .getAsJsonObject();
                String got = SettingsColumn.str(st, "id") + ":" + SettingsColumn.num(st, "meta");
                if (!got.equals(picked) || !SettingsColumn.bool(st, "pinned"))
                    throw new IllegalStateException("step 3 is " + got + ", not " + picked);
                BasePlanner.LOG.info(
                    "BASEPLANNER AUTOTEST ui gradient: {} steps, step 3 {}",
                    o.view.getAsJsonArray("steps")
                        .size(),
                    got);
                step = 89;
                wait = 60;
                break;
            }
            case 89: {
                click(
                    screen.overlay()
                        .where("foot:apply"));
                col.toTop();
                step = 90;
                break;
            }
            case 90: { // the walls have the gradient; now the palette generator
                if (screen.overlay() != null) throw new IllegalStateException("the gradient maker did not close");
                com.google.gson.JsonObject g = s.getAsJsonObject("gradients")
                    .getAsJsonObject("wall");
                if (g == null || g.getAsJsonArray("steps")
                    .size() != 7)
                    throw new IllegalStateException("the walls have no 7-step gradient: " + s.get("gradients"));
                int[] r = col.where("blocks:palette");
                if (r == null) break;
                click(r);
                if (!(screen.overlay() instanceof PaletteWindow))
                    throw new IllegalStateException("the palette generator did not open");
                step = 91;
                break;
            }
            case 91: { // a colour typed
                Overlay o = screen.overlay();
                if (!o.ready()) break;
                if (!press(o, "hex")) break;
                for (char c : "30c060".toCharArray()) screen.keyTyped(c, 0);
                step = 92;
                break;
            }
            case 92: { // another scheme
                Overlay o = screen.overlay();
                if (!o.ready() || !"30c060".equals(SettingsColumn.str(o.view, "hex"))) break;
                theme = SettingsColumn.str(
                    o.view.getAsJsonArray("schemes")
                        .get(1)
                        .getAsJsonObject(),
                    "key");
                if (!press(o, "scheme:" + theme)) break;
                step = 93;
                break;
            }
            case 93: {
                Overlay o = screen.overlay();
                if (!o.ready()) break;
                expect("scheme", theme, o.view);
                picked = null;
                for (com.google.gson.JsonElement e : o.view.getAsJsonArray("parts")) {
                    com.google.gson.JsonObject p = e.getAsJsonObject();
                    if ("wall".equals(SettingsColumn.str(p, "key")) && p.get("block")
                        .isJsonObject())
                        picked = SettingsColumn.str(p.getAsJsonObject("block"), "id") + ":"
                            + SettingsColumn.num(p.getAsJsonObject("block"), "meta");
                }
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui palette: {} from #30c060, walls {}", theme, picked);
                step = 94;
                wait = 60;
                break;
            }
            case 94: {
                click(
                    screen.overlay()
                        .where("foot:apply"));
                step = 95;
                break;
            }
            case 95: {
                if (screen.overlay() != null || !settled()) break;
                com.google.gson.JsonObject w = s.getAsJsonObject("palette")
                    .getAsJsonObject("wall");
                String got = SettingsColumn.str(w, "id") + ":" + SettingsColumn.num(w, "meta");
                if (!got.equals(picked)) throw new IllegalStateException("the walls are " + got + ", not " + picked);
                BasePlanner.LOG.info(
                    "BASEPLANNER AUTOTEST ui colours OK: light levels, rooms, gradient maker and palette generator all work");
                PlannerScreen.section = "plan";
                step = 96;
                wait = 10;
                break;
            }
            case 96: { // where a Plan control is; then the Export section, which doesn't draw the settings column
                hidden = col.where("gal:style");
                if (hidden == null) throw new IllegalStateException("the layout was not drawn");
                plan = ClientProxy.session()
                    .settings();
                PlannerScreen.section = "export";
                step = 97;
                wait = 10;
                break;
            }
            case 97: { // a click where that control was must not reach it
                click(hidden);
                if (screen.menu()
                    .galleryOpen())
                    throw new IllegalStateException("a click in Export opened the Plan section's gallery behind it");
                step = 98;
                wait = 10;
                break;
            }
            case 98: {
                if (col.dropdown() != null || !plan.equals(
                    ClientProxy.session()
                        .settings()))
                    throw new IllegalStateException("a click in Export changed a setting of the Plan section");
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui export OK: the panel behind takes no clicks");
                // the Plans section, from a clean folder
                java.io.File dir = ClientProxy.session().plans.folder();
                java.io.File[] old = dir.listFiles();
                if (old != null) for (java.io.File f : old) f.delete();
                ClientProxy.session()
                    .setPlanName("");
                screen.showSection("plans");
                step = 100;
                wait = 10;
                break;
            }
            case 100: { // name the plan and save it
                if (!inView("text:plans:name") || !inView("plans:save")) break;
                click(col.where("text:plans:name"));
                for (int n = 0; n < 60; n++) screen.keyTyped('\b', org.lwjgl.input.Keyboard.KEY_BACK);
                for (char c : "Autotest plan".toCharArray()) screen.keyTyped(c, 0);
                click(col.where("plans:save"));
                java.io.File f = new java.io.File(ClientProxy.session().plans.folder(), "Autotest plan.json");
                if (!f.isFile()) throw new IllegalStateException("Save wrote no " + f);
                com.google.gson.JsonObject saved = PlannerScreen.parse(Plans.read(f));
                if (!s.equals(saved))
                    throw new IllegalStateException("the saved plan is not the plan: " + differ(s, saved));
                if (!"Autotest plan".equals(
                    ClientProxy.session()
                        .planName()))
                    throw new IllegalStateException(
                        "the plan's name is " + ClientProxy.session()
                            .planName());
                plan = ClientProxy.session()
                    .settings();
                step = 101;
                wait = 10;
                break;
            }
            case 101: { // its share link, on the clipboard
                if (!inView("plans:copy")) break;
                if (shareLink == null) {
                    net.minecraft.client.gui.GuiScreen.setClipboardString("none yet");
                    click(col.where("plans:copy"));
                    shareLink = "";
                    break;
                }
                String link = net.minecraft.client.gui.GuiScreen.getClipboardString();
                if ("none yet".equals(link)) break; // (the engine is making it)
                if (!link.startsWith(com.druidicdata.baseplanner.engine.ShareCode.SITE + "#p="))
                    throw new IllegalStateException("the clipboard holds " + link);
                com.google.gson.JsonObject held = PlannerScreen
                    .parse(com.druidicdata.baseplanner.engine.ShareCode.decode(link));
                for (java.util.Map.Entry<String, com.google.gson.JsonElement> e : held.entrySet()) if (!e.getKey()
                    .equals("palette")
                    && !e.getValue()
                        .equals(s.get(e.getKey())))
                    throw new IllegalStateException("the share link holds another plan: " + e.getKey());
                shareLink = link;
                BasePlanner.LOG
                    .info("BASEPLANNER AUTOTEST ui plans: saved, and a share link of {} characters", link.length());
                screen.randomize(4242); // another plan, then paste the link back
                step = 102;
                break;
            }
            case 102: {
                if (!settled()) break;
                if (s.equals(PlannerScreen.parse(plan)))
                    throw new IllegalStateException("Randomize did not change the plan");
                if (!inView("plans:paste")) break;
                click(col.where("plans:paste")); // the link is still on the clipboard
                step = 103;
                break;
            }
            case 103: {
                if (!settled()) break;
                if (!s.equals(PlannerScreen.parse(plan)))
                    throw new IllegalStateException("Paste share link did not bring the plan back");
                // a project file saved by a newer website, with a setting this planner doesn't know
                com.google.gson.JsonObject web = PlannerScreen.parse(plan);
                web.addProperty("style", "ring");
                web.addProperty("aSettingFromTheFuture", true);
                java.nio.file.Files.write(
                    new java.io.File(ClientProxy.session().plans.folder(), "From the website.json").toPath(),
                    web.toString()
                        .getBytes(java.nio.charset.StandardCharsets.UTF_8));
                step = 104;
                wait = 60; // the list looks at the folder every two seconds
                break;
            }
            case 104: {
                int r = screen.plans()
                    .row("From the website");
                if (r < 0) throw new IllegalStateException("the list has no From the website");
                if (!inView("plans:row:" + r)) break;
                click(col.where("plans:row:" + r));
                step = 105;
                break;
            }
            case 105: {
                if (!inView("plans:open")) break;
                click(col.where("plans:open"));
                step = 106;
                break;
            }
            case 106: {
                if (!settled()) break;
                if (!"ring".equals(SettingsColumn.str(s, "style")))
                    throw new IllegalStateException("Open did not open the website's plan");
                if (!screen.status()
                    .contains("aSettingFromTheFuture"))
                    throw new IllegalStateException("no word of the newer planner: " + screen.status());
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui plans: opened a website project: {}", screen.status());
                // duplicate it, rename the copy, and delete that
                if (!inView("plans:duplicate")) break;
                click(col.where("plans:duplicate"));
                step = 107;
                wait = 10;
                break;
            }
            case 107: {
                if (!ClientProxy.session().plans.exists("From the website (2)"))
                    throw new IllegalStateException("Duplicate made no From the website (2)");
                if (!inView("text:plans:name")) break;
                click(col.where("text:plans:name"));
                for (int n = 0; n < 60; n++) screen.keyTyped('\b', org.lwjgl.input.Keyboard.KEY_BACK);
                for (char c : "Renamed copy".toCharArray()) screen.keyTyped(c, 0);
                screen.keyTyped('\r', org.lwjgl.input.Keyboard.KEY_RETURN);
                step = 108;
                wait = 10;
                break;
            }
            case 108: {
                if (!inView("plans:rename")) break;
                click(col.where("plans:rename"));
                if (!ClientProxy.session().plans.exists("Renamed copy")
                    || ClientProxy.session().plans.exists("From the website (2)"))
                    throw new IllegalStateException("Rename did not rename the copy");
                step = 111;
                wait = 10;
                break;
            }
            case 111: { // the buttons are drawn again for the renamed copy before Delete is pressed
                if (!inView("plans:delete")) break;
                click(col.where("plans:delete"));
                if (!ClientProxy.session().plans.exists("Renamed copy"))
                    throw new IllegalStateException("one press of Delete deleted it");
                step = 109;
                wait = 10;
                break;
            }
            case 109: {
                if (!inView("plans:delete")) break;
                click(col.where("plans:delete"));
                if (ClientProxy.session().plans.exists("Renamed copy"))
                    throw new IllegalStateException("Delete, pressed twice, did not delete it");
                screen.undo(); // back to the plan before the website's
                step = 110;
                break;
            }
            case 110: {
                if (!settled()) break;
                if (!s.equals(PlannerScreen.parse(plan)))
                    throw new IllegalStateException("Undo after Open did not go back");
                BasePlanner.LOG.info(
                    "BASEPLANNER AUTOTEST ui plans OK: save, share link both ways, a website project from a newer planner, duplicate, rename, delete");
                // the 3D view, and the performance settings in About
                screen.showView(true);
                screen.showSection("about");
                step = 112;
                wait = 10;
                break;
            }
            case 112: {
                if (!settled()) break;
                if (screen.model()
                    .faces() == 0) throw new IllegalStateException("the 3D view drew no faces");
                yaw = screen.model()
                    .yaw();
                BasePlanner.LOG.info(
                    "BASEPLANNER AUTOTEST ui 3d: {} faces",
                    screen.model()
                        .faces());
                step = 113;
                wait = 20;
                break;
            }
            case 113: { // it turns on its own; with automatic building off, a change waits for Build
                if (screen.model()
                    .yaw() == yaw) throw new IllegalStateException("the 3D view did not turn");
                if (!inView("perf:autoBuild")) break;
                click(col.where("perf:autoBuild"));
                if (ClientConfig.autoBuild) throw new IllegalStateException("the box did not turn building off");
                String cfg = new String(
                    java.nio.file.Files.readAllBytes(
                        new java.io.File(Minecraft.getMinecraft().mcDataDir, "config/baseplanner-client.cfg").toPath()),
                    java.nio.charset.StandardCharsets.UTF_8);
                if (!cfg.contains("B:autoBuild=false"))
                    throw new IllegalStateException("baseplanner-client.cfg was not saved: " + cfg);
                screen.set("seed", new com.google.gson.JsonPrimitive(SettingsColumn.num(s, "seed") % 99999 + 1));
                step = 114;
                wait = 20;
                break;
            }
            case 114: {
                if (screen.isBusy()) break;
                if (!screen.stale()) throw new IllegalStateException("the base was built with building off");
                if (!screen.pressLabel(net.minecraft.client.resources.I18n.format("baseplanner.rebuild")))
                    throw new IllegalStateException("no Build button");
                step = 115;
                break;
            }
            case 115: {
                if (!settled()) break;
                if (screen.stale()) throw new IllegalStateException("Build did not build");
                click(col.where("perf:autoBuild"));
                if (!ClientConfig.autoBuild) throw new IllegalStateException("the box did not turn building on");
                step = 116;
                wait = 5;
                break;
            }
            case 116: {
                if (!inView("perf:delay:more")) break;
                click(col.where("perf:delay:more"));
                if (ClientConfig.buildDelay != 10)
                    throw new IllegalStateException("+ made the wait " + ClientConfig.buildDelay);
                step = 117;
                wait = 5;
                break;
            }
            case 117: {
                if (!inView("perf:delay:less")) break;
                click(col.where("perf:delay:less"));
                if (ClientConfig.buildDelay != 6)
                    throw new IllegalStateException("- made the wait " + ClientConfig.buildDelay);
                BasePlanner.LOG.info(
                    "BASEPLANNER AUTOTEST ui performance OK: the 3D view, building only on Build, the wait, saved to baseplanner-client.cfg");
                step = 118;
                wait = 40; // for the screenshot
                break;
            }
            case 118: {
                screen.showView(false);
                patternPlan = ClientProxy.session()
                    .settings();
                patternSection = sectionWith("ceilingPatternDrawing");
                if (patternSection != null) { // a pattern of your own (not in a core from before it)
                    screen.set("fineDetail", new com.google.gson.JsonPrimitive("tiles"));
                    screen.set("detailSet", new com.google.gson.JsonPrimitive("own"));
                    screen.set("ceilingPattern", new com.google.gson.JsonPrimitive("own"));
                    screen.showSection(patternSection);
                    step = 150;
                    wait = 20;
                    break;
                }
                PlannerScreen.section = "plan";
                step = 49;
                wait = 2;
                break;
            }
            case 150: { // open its gallery, and clear the grid
                if (settled() && !screen.menu()
                    .galleryOpen()) {
                    screen.menu()
                        .open(patternSection, "ceilingPattern");
                    break;
                }
                if (!settled() || !inView(screen.menu().body, "draw:clear")) break;
                click(screen.menu().body.where("draw:clear"));
                step = 151;
                wait = 10;
                break;
            }
            case 151: { // three colours, each a stroke with the mouse, and its mirror image
                int n = strokes / 2;
                if (strokes % 2 == 0) {
                    String ink = "ink:" + new String[] { "9", "I", "V" }[n];
                    if (!inView(screen.menu().body, ink)) break;
                    click(screen.menu().body.where(ink));
                } else {
                    if (!inView(screen.menu().body, "draw:ceilingPatternDrawing")) break;
                    stroke(screen.menu().body, 2 + 5 * n, 0);
                }
                if (++strokes < 6) break;
                step = 152;
                wait = 10;
                break;
            }
            case 152: { // the setting has them; then the right button erases the first stroke's first pixel
                if (!settled()) break;
                String d = drawingOf(patternSection);
                if (d.charAt(16 * 2) != '9' || d.charAt(15 + 16 * 2) != '9'
                    || d.charAt(6 + 16 * 7) != 'I'
                    || d.charAt(9 + 16 * 12) != 'V'
                    || d.chars()
                        .filter(c -> c != '0')
                        .count() != 42)
                    throw new IllegalStateException("the grid drew " + d);
                if (SettingsColumn.str(s, "ceilingPatternDrawing")
                    .length() != 215)
                    throw new IllegalStateException("the pattern's code is " + s.get("ceilingPatternDrawing"));
                if (!inView(screen.menu().body, "draw:ceilingPatternDrawing")) break;
                stroke(screen.menu().body, 2, 1);
                step = 153;
                wait = 60; // for the screenshot
                break;
            }
            case 153: {
                if (!settled()) break;
                String d = drawingOf(patternSection);
                if (d.chars()
                    .filter(c -> c != '0')
                    .count() != 28) throw new IllegalStateException("the right button left " + d);
                net.minecraft.util.ScreenShotHelper.saveScreenshot(
                    Minecraft.getMinecraft().mcDataDir,
                    "own-pattern.png",
                    Minecraft.getMinecraft().displayWidth,
                    Minecraft.getMinecraft().displayHeight,
                    Minecraft.getMinecraft()
                        .getFramebuffer());
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui drawing OK: three colours, mirrored, and erased");
                ClientProxy.session()
                    .setSettings(patternPlan);
                screen.set(
                    "seed",
                    PlannerScreen.parse(patternPlan)
                        .get("seed")); // builds it
                screen.showSection("plan");
                step = 154;
                wait = 10;
                break;
            }
            case 154: { // courtyards with a way in: a look of its own for the first
                if (!settled()) break;
                com.google.gson.JsonObject y = screen.roomList()
                    .getAsJsonObject("yards");
                if (y == null) { // (not in a core from before it)
                    PlannerScreen.section = "plan";
                    step = 49;
                    wait = 2;
                    break;
                }
                for (String[] v : new String[][] { { "style", "ring" }, { "yards", "garden" } })
                    screen.set(v[0], new com.google.gson.JsonPrimitive(v[1]));
                for (String v : new String[] { "width", "length" })
                    screen.set(v, new com.google.gson.JsonPrimitive(96));
                screen.showSection("rooms");
                step = 155;
                wait = 10;
                break;
            }
            case 155: {
                if (!settled()) break;
                String name = SettingsColumn.str(firstYard(), "name");
                if (!inView("select:yard:" + name)) break;
                click(col.where("select:yard:" + name));
                int[] d = col.dropdown();
                if (d == null) throw new IllegalStateException("the courtyard's dropdown did not open");
                screen.mouseClicked(d[0] + 10, d[1] + 2 * 11 + 5, 0);
                step = 156;
                wait = 10;
                break;
            }
            case 156: {
                if (!settled()) break;
                if (!"water".equals(SettingsColumn.str(firstYard(), "look")) || !String.valueOf(s.get("roomOverrides"))
                    .contains("\"yard\":\"water\""))
                    throw new IllegalStateException("the courtyard is " + firstYard() + ": " + s.get("roomOverrides"));
                net.minecraft.util.ScreenShotHelper.saveScreenshot(
                    Minecraft.getMinecraft().mcDataDir,
                    "courtyards.png",
                    Minecraft.getMinecraft().displayWidth,
                    Minecraft.getMinecraft().displayHeight,
                    Minecraft.getMinecraft()
                        .getFramebuffer());
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui courtyards OK: the first is a water court");
                ClientProxy.session()
                    .setSettings(patternPlan);
                screen.set(
                    "seed",
                    PlannerScreen.parse(patternPlan)
                        .get("seed")); // builds it
                screen.showSection("plan");
                step = 157;
                wait = 10;
                break;
            }
            case 157: { // one detail of a theme's set changed: the rest stays, now chosen by hand
                if (!settled()) break;
                tourPlan = ClientProxy.session()
                    .settings();
                screen.set("fineDetail", new com.google.gson.JsonPrimitive("tiles"));
                screen.set("detailSet", new com.google.gson.JsonPrimitive("theme"));
                step = 158;
                wait = 10;
                break;
            }
            case 158: {
                if (!settled()) break;
                com.google.gson.JsonObject op = new com.google.gson.JsonObject();
                op.addProperty("key", "roomSigns");
                op.addProperty("value", "off");
                if (SettingsColumn.is(s, "detailSet", "theme")) {
                    screen.pickMenu(op);
                    break;
                }
                expect("detailSet", "own", s);
                if (!screen.status()
                    .contains("by hand")) throw new IllegalStateException("the screen said " + screen.status());
                screen.undo();
                if (!"theme".equals(
                    SettingsColumn.str(
                        PlannerScreen.parse(
                            ClientProxy.session()
                                .settings()),
                        "detailSet")))
                    throw new IllegalStateException("Undo did not bring the theme's details back");
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui details by hand OK");
                tour = null;
                tourSeed = 0;
                step = 159;
                wait = 10;
                break;
            }
            case 159: { // every section and gallery of the picture menus, on both screens, for a few random bases
                stall = 0;
                if (!tour()) break;
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui picture menus OK: {} galleries", toured);
                if (MENUS) {
                    step = 0;
                    FMLCommonHandler.instance()
                        .exitJava(0, false);
                    break;
                }
                PlannerScreen.side = false;
                ClientProxy.session()
                    .setSettings(tourPlan);
                screen.set(
                    "seed",
                    PlannerScreen.parse(tourPlan)
                        .get("seed")); // builds it
                // (without the pack's blocks a fountain has no basin, and its water runs over the base: a dry court)
                if (!cpw.mods.fml.common.Loader.isModLoaded("chisel"))
                    screen.set("yards", new com.google.gson.JsonPrimitive("monument"));
                screen.showSection("plan");
                step = 49;
                wait = 10;
                break;
            }
            default: {
                if (!settled()) break;
                step = 4;
                wait = 40;
            }
        }
    }

    // -PautotestMenus: the picture menus only
    private static final boolean MENUS = Boolean.getBoolean("baseplanner.autotest.menus");
    private static String patternPlan, patternSection, tourPlan;

    // the tour of the picture menus: what is left of it for this base, and what it has opened
    private static java.util.ArrayDeque<String[]> tour;
    private static String[] stop;
    private static int tourSeed, toured;

    private static boolean tour() {
        PictureMenu m = screen.menu();
        if (tour == null) {
            if (tourSeed == 3) return true;
            if (tourSeed > 0) m.closeGallery();
            screen.randomize(SEED + 100 + tourSeed++);
            tour = new java.util.ArrayDeque<>();
            stop = null;
            wait = 10;
            return false;
        }
        if (stop == null && tour.isEmpty()) {
            if (!settled()) return false;
            // the two screens in turn, and the last base's on both
            for (int over = 0; over < 2; over++) if (over == tourSeed % 2 || tourSeed == 3) {
                for (String t : new String[] { "plan", "details", "tiles" })
                    tour.add(new String[] { String.valueOf(over), t, null });
                for (String[] g : m.all()) tour.add(new String[] { String.valueOf(over), g[0], g[1] });
            }
        }
        if (stop != null) {
            if (!m.pictures.ready()) return false; // still being read
            if (m.pictures.failed() > 0) throw new IllegalStateException("no picture for " + stop[1] + " " + stop[2]);
            SettingsColumn c = stop[2] == null ? screen.column() : m.body;
            if (stop[2] != null && !stop[2].equals(m.shown()))
                throw new IllegalStateException("the gallery of " + stop[2] + " did not open");
            if (c.pastEnd()) throw new IllegalStateException(stop[2] + " is scrolled past its end");
            // (a picture of a few of them, to look over)
            if (stop[2] == null || java.util.Arrays
                .asList("style", "monument", "roomShape", "ceilingPattern", "windows", "wallLanterns", "signs")
                .contains(stop[2])) shot("menu-" + tourSeed + "-" + stop[0] + "-" + stop[1] + "-" + stop[2] + ".png");
            if (stop[2] != null) toured++;
            if (tour.isEmpty()) {
                tour = null;
                stop = null;
                return false;
            }
        }
        stop = tour.poll();
        PlannerScreen.side = "1".equals(stop[0]);
        if (stop[2] == null) screen.showSection(stop[1]);
        else {
            screen.section(stop[1]);
            m.open(stop[1], stop[2]);
        }
        wait = 3;
        return false;
    }

    private static void shot(String name) {
        Minecraft mc = Minecraft.getMinecraft();
        net.minecraft.util.ScreenShotHelper
            .saveScreenshot(mc.mcDataDir, name, mc.displayWidth, mc.displayHeight, mc.getFramebuffer());
    }

    private static com.google.gson.JsonObject firstYard() {
        com.google.gson.JsonArray l = SettingsColumn.arr(
            screen.roomList()
                .getAsJsonObject("yards"),
            "list");
        if (l.size() == 0) throw new IllegalStateException("no courtyards in the Rooms section");
        return l.get(0)
            .getAsJsonObject();
    }

    private static int strokes;

    // the section of the settings with this control, or null
    private static String sectionWith(String key) {
        for (com.google.gson.JsonElement p : SettingsColumn.arr(screen.form(), "panels"))
            for (com.google.gson.JsonElement g : SettingsColumn.arr(p, "groups"))
                for (com.google.gson.JsonElement i : SettingsColumn.arr(g, "items"))
                    if (key.equals(SettingsColumn.str(i.getAsJsonObject(), "key")))
                        return SettingsColumn.str(p.getAsJsonObject(), "key");
        return null;
    }

    private static String drawingOf(String section) {
        for (com.google.gson.JsonElement p : SettingsColumn.arr(screen.form(), "panels"))
            for (com.google.gson.JsonElement g : SettingsColumn.arr(p, "groups"))
                for (com.google.gson.JsonElement i : SettingsColumn.arr(g, "items"))
                    if ("ceilingPatternDrawing".equals(SettingsColumn.str(i.getAsJsonObject(), "key")))
                        return SettingsColumn.str(i.getAsJsonObject(), "drawing");
        throw new IllegalStateException("no drawing in " + section);
    }

    // draws on the grid from pixel (0, y) to (6, y), pressing, moving and letting go as a player does
    private static void stroke(SettingsColumn col, int y, int button) {
        int[] r = col.where("draw:ceilingPatternDrawing");
        int cell = r[2] / 16;
        screen.mouseClicked(r[0] + cell / 2, r[1] + y * cell + cell / 2, button);
        for (int x = 1; x < 7; x++)
            screen.mouseClickMove(r[0] + x * cell + cell / 2, r[1] + y * cell + cell / 2, button, 0);
        screen.mouseMovedOrUp(r[0], r[1], button);
    }

    private static int scrolls, stallStep, stall;
    private static float yaw;
    private static boolean flank;
    private static String theme, picked;
    private static int sizable; // the first room that can be sized, and later the first building

    private static int steadyN, neiX, neiY;
    private static String neiRow;

    // whether the game runs with its names deobfuscated (the dev client) or the obfuscated ones (a player's game)
    private static boolean deobf() {
        return (Boolean) net.minecraft.launchwrapper.Launch.blackboard.get("fml.deobfuscatedEnvironment");
    }

    // the base is built for the settings now, and has been drawn since (so the controls show it)
    private static boolean settled() {
        if (current() == null) {
            steadyN = 0;
            return false;
        }
        return ++steadyN >= 4;
    }

    // a control of the settings column: scrolls the column until it is wholly in view; false until it is
    private static boolean inView(String name) {
        return inView(screen.column(), name);
    }

    private static boolean inView(SettingsColumn col, String name) {
        int[] r = col.where(name);
        if (r != null && r[1] >= col.y && r[1] + r[3] <= col.y + col.h) {
            scrolls = 0;
            return true;
        }
        if (++scrolls > 240) throw new IllegalStateException("no " + name + " in the column");
        col.wheel(col.x + 10, col.y + 10, scrolls > 80 ? 120 : -120); // down first, then back up
        return false;
    }

    // the first floor of the Rooms section: its rooms, and its map (null: the core is from before it)
    private static com.google.gson.JsonArray floorRooms() {
        return SettingsColumn.arr(
            SettingsColumn.arr(screen.roomList(), "groups")
                .get(0),
            "rooms");
    }

    private static com.google.gson.JsonObject floorMap() {
        com.google.gson.JsonElement m = SettingsColumn.arr(screen.roomList(), "groups")
            .get(0)
            .getAsJsonObject()
            .get("map");
        return m == null ? null : m.getAsJsonObject();
    }

    private static String roomKeyOf(int n) {
        return SettingsColumn.str(
            floorRooms().get(n)
                .getAsJsonObject(),
            "orig");
    }

    // the first row of the Rooms list that has key (true, or an object): "sizable", "building"
    private static int firstRoom(String key) {
        int n = 0;
        for (com.google.gson.JsonElement g : SettingsColumn.arr(screen.roomList(), "groups"))
            for (com.google.gson.JsonElement r : SettingsColumn.arr(g, "rooms")) {
                com.google.gson.JsonElement e = r.getAsJsonObject()
                    .get(key);
                if (e != null && (e.isJsonObject() || e.isJsonPrimitive() && e.getAsBoolean())) return n;
                n++;
            }
        throw new IllegalStateException("no room with " + key);
    }

    // a control of the gradient maker or palette generator: scrolls its body until it is in view, then presses it
    private static boolean press(Overlay o, String name) {
        int[] r = o.where(name);
        if (r == null) {
            if (++scrolls > 60) throw new IllegalStateException("no " + name + " in the window");
            o.wheel(scrolls > 30 ? 120 : -120);
            return false;
        }
        scrolls = 0;
        click(r);
        return true;
    }

    // the base built for the settings now, or null while it builds
    private static Built current() {
        Built b = ClientProxy.session()
            .built();
        return b != null && b.settings.equals(
            ClientProxy.session()
                .settings()) ? b : null;
    }

    private static void expectSteps(Overlay o, int n) {
        int got = o.view.getAsJsonArray("steps")
            .size();
        if (got != n) throw new IllegalStateException("the gradient has " + got + " steps, not " + n);
    }

    private static void click(int[] r) {
        if (r == null) throw new IllegalStateException("a control the autotest needs was not drawn");
        screen.mouseClicked(r[0] + Math.min(r[2] / 2, 6), r[1] + r[3] / 2, 0);
    }

    private static void expect(String key, String want, com.google.gson.JsonObject s) {
        String got = SettingsColumn.str(s, key);
        if (!want.equals(got)) throw new IllegalStateException(key + " is " + got + ", not " + want);
    }

    static void start() {
        step = 1;
        FMLCommonHandler.instance()
            .bus()
            .register(new ServerLooks());
        net.minecraftforge.common.MinecraftForge.EVENT_BUS.register(new SlowDisk());
        ClientConfig.reset(); // the performance settings a run before may have left

        BasePlanner.LOG.info("BASEPLANNER AUTOTEST start java={} seed={}", System.getProperty("java.version"), SEED);
    }

    /** No sound while a test runs: nothing in them needs to be heard. */
    static void mute() {
        net.minecraft.client.settings.GameSettings g = Minecraft.getMinecraft().gameSettings;
        net.minecraft.client.audio.SoundCategory all = net.minecraft.client.audio.SoundCategory.MASTER;
        if (g.getSoundLevel(all) > 0) g.setSoundLevel(all, 0);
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
                        if (ONLY_PLANS) {
                            nextPlan();
                            mc.displayGuiScreen(null);
                            step = 4;
                            return;
                        }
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
                            step = 30;
                        } else
                    if (step == 30) {
                        // the settings screen: change settings through the planner's own controls, as a player would
                        screen.set("floors", new com.google.gson.JsonPrimitive(3));
                        screen.set("style", new com.google.gson.JsonPrimitive("castle"));
                        screen.set("rooms", new com.google.gson.JsonPrimitive("many"));
                        widthWas = ClientProxy.session()
                            .settings()
                            .matches("(?s).*\"locks\":\\[[^\\]]*\"width\".*");
                        screen.lock(java.util.Collections.singletonList("width"));
                        step = 31;
                    } else if (step == 31 && !screen.isBusy()) {
                        formCheck();
                        step = 40;
                        wait = 5;
                    } else if (step >= 40 && step < 160 || step >= 250 && step < 260) {
                        ui();
                    } else if (step == 4 && --wait <= 0) {
                        if (SERVER != null) connect(mc);
                        else world(mc);
                        step = 5;
                    } else if (step >= 5 && !paused()) inWorld(mc);
        } catch (Exception e) {
            BasePlanner.LOG.error("BASEPLANNER AUTOTEST FAILED", e);
            shot("failed.png"); // (what was on the screen)
            step = 0;
            FMLCommonHandler.instance()
                .exitJava(1, false);
        }
    }
}
