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
    private static void world(Minecraft mc) {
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
        BasePlanner.LOG.info("BASEPLANNER AUTOTEST world=creating");
        mc.launchIntegratedServer(WORLD, "Base Planner autotest", ws);
    }

    private static void inWorld(Minecraft mc) throws Exception {
        if (step == 5) {
            if (mc.theWorld == null || mc.thePlayer == null || mc.currentScreen != null) return;
            step = 6;
            wait = 60; // let the chunks load
        } else if (step == 6 && --wait <= 0) {
            // stand looking at the ground ahead in each direction in turn: "Place here" puts the front-centre on the
            // block looked at, the front towards the player; each facing goes on fresh ground, 96 blocks apart
            int look = (facing + 2) & 3; // north, east, south, west: the turns 0, 1, 2, 3
            int[] ahead = { 0, 8, -8, 0, 0, -8, 8, 0 }; // ahead of the player, per look (south, west, north, east)
            tx = (int) Math.floor(mc.thePlayer.posX) + ahead[2 * look];
            tz = (int) Math.floor(mc.thePlayer.posZ) + ahead[2 * look + 1];
            mc.thePlayer.rotationYaw = look * 90f;
            Placement.placeAt(ClientProxy.session(), tx, GROUND, tz, Facing.fromLook(look));
            step = 7;
            wait = 2400;
        } else if (step == 7) {
            if (--wait <= 0) throw new IllegalStateException("placing took too long");
            Built b = Placement.current();
            if (b == null || (WorldEditLink.usable() && !Placement.inWorldEdit())) return;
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
            if (!WorldEditLink.usable()) {
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST worldedit=absent");
                next();
                return;
            }
            step = 8;
            wait = 40; // WorldEdit loads the clipboard in the background
        } else if (step == 8 && --wait <= 0) {
            WorldEditLink.paste();
            step = 9;
            wait = 1200;
        } else if (step == 9 && --wait % 20 == 0) {
            // WorldEdit pastes over several ticks: look every second until it matches, for up to a minute
            if (compare(Placement.current(), wait <= 0)) next();
        } else if (step == 10 && --wait <= 0) {
            BasePlanner.LOG.info("BASEPLANNER AUTOTEST DONE");
            step = 0;
            FMLCommonHandler.instance()
                .exitJava(0, false);
        }
    }

    // the next facing, or the end
    private static void next() {
        if (++facing < 4) {
            // the next facing on fresh ground, 96 blocks east, with the player there (as a player would stand)
            Minecraft mc = Minecraft.getMinecraft();
            mc.thePlayer.sendChatMessage(
                "/tp " + mc.thePlayer.getCommandSenderName()
                    + " "
                    + (Math.floor(mc.thePlayer.posX) + 96.5)
                    + " "
                    + (GROUND + 1)
                    + " "
                    + (Math.floor(mc.thePlayer.posZ) + 0.5));
            step = 6;
            wait = 80; // let the chunks there load
        } else {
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
    private static boolean compare(Built b, boolean last) throws Exception {
        Object s = read(
            new File(
                ClientProxy.session()
                    .schematicsDir(),
                Placement.fileName()));
        Class<?> api = Class.forName("com.github.lunatrius.schematica.api.ISchematic");
        java.lang.reflect.Method block = api.getMethod("getBlock", int.class, int.class, int.class),
            meta = api.getMethod("getBlockMetadata", int.class, int.class, int.class);
        net.minecraft.world.World w = net.minecraft.server.MinecraftServer.getServer().worldServers[0];
        // every cell, air too: WorldEdit pastes the air, so the flat world's ground inside the base must be gone
        int cells = 0, same = 0, solid = 0, solidSame = 0, sameMeta = 0;
        String first = null;
        for (int x = 0; x < b.width; x++) for (int y = 0; y < b.height; y++) for (int z = 0; z < b.length; z++) {
            Object want = block.invoke(s, x, y, z);
            int wx = Placement.x0 + x, wy = Placement.y0 + y, wz = Placement.z0 + z;
            net.minecraft.block.Block got = w.getBlock(wx, wy, wz);
            boolean air = want == net.minecraft.init.Blocks.air;
            cells++;
            if (!air) solid++;
            if (got == want) {
                same++;
                if (!air) solidSame++;
                if (w.getBlockMetadata(wx, wy, wz) == (Integer) meta.invoke(s, x, y, z)) sameMeta++;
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
            "BASEPLANNER AUTOTEST worldedit=pasted cells={} same={} sameMeta={} solid={} solidSame={} firstDifference={}",
            cells,
            same,
            sameMeta,
            solid,
            solidSame,
            first);
        if (!ok) throw new IllegalStateException("WorldEdit's paste differs from the schematic: " + same + "/" + cells);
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
    private static void ui() {
        if (--wait > 0 || screen.isBusy()) return;
        SettingsColumn col = screen.column();
        com.google.gson.JsonObject s = PlannerScreen.parse(
            ClientProxy.session()
                .settings());
        wait = 2;
        switch (step) {
            case 40: { // a dropdown: open it
                click(col.where("select:roomShape"));
                if (col.dropdown() == null) throw new IllegalStateException("the Room shape dropdown did not open");
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui dropdown open");
                step = 41;
                wait = 120;
                break;
            }
            case 41: { // ...and pick its second choice
                int[] d = col.dropdown();
                screen.mouseClicked(d[0] + 10, d[1] + 11 + 5, 0);
                step = 42;
                break;
            }
            case 42: { // a number box: type a value
                expect("roomShape", "round", s);
                click(col.where("box:width"));
                for (int n = 0; n < 4; n++) screen.keyTyped('\b', org.lwjgl.input.Keyboard.KEY_BACK);
                for (char c : "100".toCharArray()) screen.keyTyped(c, 0);
                screen.keyTyped('\r', org.lwjgl.input.Keyboard.KEY_RETURN);
                step = 43;
                break;
            }
            case 43: { // a slider: drag it to the end
                expect("width", "100", s);
                int[] r = col.where("range:length");
                screen.mouseClicked(r[0] + 3, r[1] + 5, 0);
                screen.mouseClickMove(r[0] + r[2] + 20, r[1] + 5, 0, 100);
                screen.mouseMovedOrUp(r[0] + r[2] + 20, r[1] + 5, 0);
                step = 44;
                break;
            }
            case 44: { // a window: scroll to its button and open it
                expect("length", "192", s);
                int[] r = col.where("more:castleWin");
                if (r == null || r[1] + r[3] > col.y + col.h) { // not drawn yet, or only partly in view
                    col.wheel(col.x + 10, col.y + 10, -120);
                    if (++scrolls > 30) throw new IllegalStateException("no All castle options button");
                    break;
                }
                click(r);
                if (!"castleWin".equals(screen.window()))
                    throw new IllegalStateException("the castle window did not open");
                flank = SettingsColumn.bool(s, "flankTowers");
                step = 45;
                break;
            }
            case 45: { // ...tick a box in it
                click(
                    screen.windowColumn()
                        .where("check:flankTowers"));
                step = 46;
                break;
            }
            case 46: {
                expect("flankTowers", String.valueOf(!flank), s);
                BasePlanner.LOG.info("BASEPLANNER AUTOTEST ui window open");
                step = 47;
                wait = 60;
                break;
            }
            case 47: { // close it, and find a setting by name
                screen.keyTyped((char) 27, org.lwjgl.input.Keyboard.KEY_ESCAPE);
                if (screen.window() != null) throw new IllegalStateException("Escape did not close the window");
                click(screen.findBox());
                for (char c : "moat".toCharArray()) screen.keyTyped(c, 0);
                step = 48;
                break;
            }
            case 48: {
                if (col.where("check:moat") == null)
                    throw new IllegalStateException("finding moat shows no Moat switch");
                BasePlanner.LOG
                    .info("BASEPLANNER AUTOTEST ui find OK: dropdown, number box, slider, window and find all work");
                step = 49;
                wait = 60;
                break;
            }
            default: {
                step = 4;
                wait = 40;
            }
        }
    }

    private static int scrolls;
    private static boolean flank;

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
                    } else if (step >= 40 && step < 60) {
                        ui();
                    } else if (step == 4 && --wait <= 0) {
                        world(mc);
                        step = 5;
                    } else if (step >= 5) inWorld(mc);
        } catch (Exception e) {
            BasePlanner.LOG.error("BASEPLANNER AUTOTEST FAILED", e);
            step = 0;
            FMLCommonHandler.instance()
                .exitJava(1, false);
        }
    }
}
