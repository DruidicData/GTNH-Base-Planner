package com.druidicdata.baseplanner.client;

import java.io.File;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.Future;

import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.Tessellator;
import net.minecraft.client.resources.I18n;
import net.minecraft.entity.EntityLivingBase;
import net.minecraft.util.ChatComponentText;
import net.minecraft.util.MathHelper;
import net.minecraft.util.MovingObjectPosition;

import org.lwjgl.opengl.GL11;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.engine.Built;
import com.druidicdata.baseplanner.engine.Facing;
import com.druidicdata.baseplanner.engine.SchematicFile;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.gson.JsonPrimitive;

/**
 * "Place here" (MOD-PLAN.md §3.2): the base follows the crosshair, its front towards the player, until it is locked;
 * then the arrow keys nudge it, Page Up and Page Down raise and lower it, and the turn key turns it. The front-centre
 * of the base sits on the block looked at, its main floor level with that block (the basement goes below), and the
 * base stretches away from the player. The facing is applied by the planner itself (turn.js), so slopes and stairs
 * turn correctly, and the result goes to Schematica (its hologram, moved into place) and, in single player, to
 * WorldEdit's clipboard with the placement as its origin.
 */
final class Placement {

    enum Mode {
        OFF,
        FOLLOW,
        LOCKED
    }

    private static final int REACH = 128;

    static Mode mode = Mode.OFF;
    /** The block the base's front-centre stands on, the facing (quarter turns clockwise), and the base's corner. */
    static int tx, ty, tz, q, x0, y0, z0;
    private static Session session;
    private static String plan, name;
    private static final Map<Integer, Built> built = new HashMap<>();
    private static Future<Built> pending;
    private static int pendingQ;
    private static int shownQ = -1, weDue = -1;
    private static String shownKey, weKey;
    private static File file;
    private static boolean toSchematica, quiet;
    // the preview being written and read on another thread: the base and facing it is of; and whether to say where the
    // base is once it shows
    private static Future<Object[]> loading;
    private static Built loadingOf;
    private static int loadingQ;
    private static boolean tell;
    // the file for WorldEdit being written, and the placement it is for
    private static Future<File> weWriting;
    private static String weWritingKey;
    static String note;

    private Placement() {}

    /** Starts placing the session's plan, following the crosshair. */
    static void begin(Session s) {
        if (s.settings() == null) return;
        ServerLink.stopTiles();
        cornerTo = null;
        session = s;
        tell = false;
        plan = s.settings();
        name = baseName(plan);
        quiet = false;
        built.clear();
        pending = null;
        shownQ = -1;
        shownKey = null;
        weKey = null;
        note = null;
        Built b = s.built();
        if (b != null && b.settings.equals(plan)) built.put(b.facing, b);
        mode = Mode.FOLLOW;
    }

    /**
     * The plan changed in the planner screen while placing: build the new plan where the old one stands, so the
     * base in the world (Schematica's hologram, WorldEdit's clipboard) follows the settings.
     */
    static void replan(Session s) {
        if (mode == Mode.OFF || s.settings() == null
            || s.settings()
                .equals(plan))
            return;
        ServerLink.stopTiles();
        plan = s.settings();
        built.clear();
        pending = null;
        shownQ = -1;
        shownKey = null;
        weKey = null;
        quiet = true;
        Built b = s.built();
        if (b != null && b.settings.equals(plan)) built.put(b.facing, b);
    }

    static void cancel() {
        if (mode == Mode.OFF) return;
        ServerLink.stopTiles();
        mode = Mode.OFF;
        if (file != null) SchematicaLink.unload(file.getName());
        built.clear();
        pending = null;
        loading = null;
        loadingOf = null;
        weWriting = null;
        tell = false;
    }

    /** The base for the current facing, or null while it is being built. */
    static Built current() {
        return built.get(q);
    }

    static void lock() {
        Built b = current();
        if (mode != Mode.FOLLOW || b == null) return;
        mode = Mode.LOCKED;
        placed(b, shownKey == null);
    }

    static void unlock() {
        ServerLink.stopTiles();
        if (mode == Mode.LOCKED) mode = Mode.FOLLOW;
        shownKey = null;
    }

    /** Moves a locked base: forward/back and left/right as the player looks, up/down, or a quarter turn. */
    static void nudge(int forward, int right, int up, int turn) {
        if (mode != Mode.LOCKED) return;
        int d = look();
        int fx = d == 1 ? -1 : d == 3 ? 1 : 0, fz = d == 0 ? 1 : d == 2 ? -1 : 0; // ahead of the player
        tx += forward * fx - right * fz;
        tz += forward * fz + right * fx;
        ty += up;
        if (turn != 0) q = (q + turn) & 3;
        Built b = current();
        if (b != null) placed(b, false);
    }

    /** Places directly, for the autotest: the front-centre on block (x, y, z), facing q, locked once built. */
    static void placeAt(Session s, int x, int y, int z, int facing) {
        begin(s);
        tx = x;
        ty = y;
        tz = z;
        q = facing & 3;
        mode = Mode.LOCKED;
    }

    // the corner to go back to, until the base is built and its middle is known (see placeBack)
    private static int[] cornerTo;

    /** The base is built, and its preview in the world is still being loaded. */
    static boolean previewing() {
        return loading != null && current() != null;
    }

    static boolean waiting() {
        return mode != Mode.OFF && current() == null;
    }

    static void tick() {
        Minecraft mc = Minecraft.getMinecraft();
        if (mode == Mode.OFF) return;
        if (mc.theWorld == null || mc.thePlayer == null) {
            cancel();
            return;
        }
        if (pending != null && pending.isDone()) {
            try {
                built.put(pendingQ, pending.get());
            } catch (Exception e) {
                BasePlanner.LOG.error("Could not build the base for placing", e);
                say(I18n.format("baseplanner.place.failed", String.valueOf(e.getCause())));
                cancel();
                return;
            } finally {
                pending = null;
            }
        }
        if (mode == Mode.FOLLOW) {
            aim(mc);
            q = Facing.fromLook(look());
        }
        if (current() == null && pending == null) {
            pendingQ = q;
            pending = session.engine()
                .generate(with(plan, "facing", new JsonPrimitive(q)));
        }
        Built b = current();
        if (b != null) {
            if (mode == Mode.LOCKED && shownKey == null) placed(b, !quiet); // locked before its base was built
            quiet = false;
            corner(b);
            show(b);
        }
        if (weWriting != null && weWriting.isDone()) written();
        if (weDue > 0 && --weDue == 0 && b != null) toWorldEdit(b);
    }

    // the block looked at, or the one under the player's feet
    private static void aim(Minecraft mc) {
        EntityLivingBase v = mc.renderViewEntity != null ? mc.renderViewEntity : mc.thePlayer;
        MovingObjectPosition hit = v.rayTrace(REACH, 1f);
        if (hit != null && hit.typeOfHit == MovingObjectPosition.MovingObjectType.BLOCK) {
            tx = hit.blockX;
            ty = hit.blockY;
            tz = hit.blockZ;
        } else {
            tx = MathHelper.floor_double(v.posX);
            ty = MathHelper.floor_double(v.boundingBox.minY) - 1;
            tz = MathHelper.floor_double(v.posZ);
        }
    }

    /** Where the player looks: 0 south, 1 west, 2 north, 3 east (Minecraft's own numbering). */
    private static int look() {
        Minecraft mc = Minecraft.getMinecraft();
        return MathHelper.floor_double(mc.thePlayer.rotationYaw * 4 / 360.0 + 0.5) & 3;
    }

    // the corner from the front-centre: the front-centre cell of the turned plan (turn.js turnPoint of the
    // south-centre cell) goes on the target block, and the main floor's layer level with it
    private static void corner(Built b) {
        int[] a = Facing.anchor(b.width, b.length, q);
        x0 = tx - a[0];
        z0 = tz - a[1];
        y0 = ty - b.floorY;
    }

    // Schematica: load the file for this facing once (written and read on another thread), then keep it at the corner
    private static void show(Built b) {
        if (loading != null && loading.isDone()) {
            Future<Object[]> l = loading;
            loading = null;
            if (loadingOf == b && loadingQ == q) {
                shownQ = q;
                try {
                    Object[] r = l.get();
                    file = (File) r[0];
                    toSchematica = SchematicaLink.load(file, r[1]);
                } catch (Exception e) {
                    BasePlanner.LOG.error("Could not save the base for placing", e);
                    say(I18n.format("baseplanner.saveFailed", String.valueOf(e.getCause())));
                    toSchematica = tell = false;
                }
            }
            loadingOf = null;
        }
        if (shownQ != q && loading == null) {
            // one of another facing would stand wrong until this one is there; an older plan's stays till then
            if (shownQ >= 0 && file != null) SchematicaLink.unload(file.getName());
            toSchematica = false;
            shownQ = -1;
            loadingOf = b;
            loadingQ = q;
            File dir = session.schematicsDir();
            String n = name;
            SchematicaLink.present(); // looked for here, once, and not on the other thread
            loading = Background.run(() -> {
                File f = SchematicFile.write(dir, n, b.nbt);
                return new Object[] { f, SchematicaLink.read(f) };
            });
        }
        if (toSchematica) SchematicaLink.move(x0, y0, z0);
        if (tell && shownQ == q) {
            tell = false;
            String where = x0 + " " + y0 + " " + z0;
            say(
                toSchematica ? I18n.format("baseplanner.place.schematica", file.getName(), where)
                    : I18n.format("baseplanner.place.saved", file == null ? name : file.getName()));
            if (toSchematica && fineDetail(plan) && !SchematicaLink.drawsTiles())
                say(I18n.format("baseplanner.place.oldSchematica"));
        }
    }

    // the base is where it should be: remember the placement in the plan, and hand it on
    private static void placed(Built b, boolean first) {
        if (cornerTo != null) { // back where it was: the block it stood on, from its corner
            int[] a = Facing.anchor(b.width, b.length, q);
            tx = cornerTo[0] + a[0];
            ty = cornerTo[1];
            tz = cornerTo[2] + a[1];
            cornerTo = null;
        }
        ServerLink.stopTiles();
        corner(b);
        if (first) tell = true;
        show(b);
        JsonArray origin = new JsonArray();
        origin.add(new JsonPrimitive(x0));
        origin.add(new JsonPrimitive(ty));
        origin.add(new JsonPrimitive(z0));
        String s = with(with(plan, "facing", new JsonPrimitive(q)), "origin", origin);
        session.setSettings(s);
        session.setBuilt(b);
        shownKey = q + "@" + x0 + "," + y0 + "," + z0;
        if (first && (y0 < 1 || y0 + b.height - 1 > 255))
            say(I18n.format("baseplanner.place.height", y0, y0 + b.height - 1));
        if (toFile() || ServerLink.worldEdit()) weDue = first ? 1 : 10; // after a nudge, wait for the keys to settle
    }

    private static boolean fineDetail(String settings) {
        JsonObject s = PlannerScreen.parse(settings);
        return s != null && s.has("fineDetail")
            && !"off".equals(
                s.get("fineDetail")
                    .getAsString());
    }

    // WorldEdit in this game (single player, or a LAN this game hosts): through its schematics folder
    private static boolean toFile() {
        return WorldEditLink.usable() && !ServerLink.forceUpload;
    }

    /** WorldEdit can get the base: in this game, or from a server with the server half and WorldEdit. */
    static boolean worldEditReachable() {
        return toFile() || ServerLink.worldEdit();
    }

    private static void toWorldEdit(Built b) {
        String key = shownKey;
        if (key == null || key.equals(weKey)) return;
        try {
            if (!toFile()) {
                if (ServerLink.busy()) {
                    weDue = 20; // after the upload or build under way
                    return;
                }
                byte[] nbt = WorldEditLink.withOrigin(b.nbt, x0, y0, z0);
                ServerLink.send(
                    com.druidicdata.baseplanner.net.Net.CLIPBOARD,
                    name,
                    nbt,
                    x0,
                    y0,
                    z0,
                    ok -> { if (ok && key.equals(shownKey)) weKey = key; });
                return;
            }
            if (weWriting != null) {
                weDue = 10; // after the one being written
                return;
            }
            File dir = WorldEditLink.folder();
            String n = name;
            int x = x0, y = y0, z = z0;
            weWritingKey = key;
            weWriting = Background.run(() -> WorldEditLink.write(dir, n, b.nbt, x, y, z));
        } catch (Exception e) {
            BasePlanner.LOG.error("Could not hand the base to WorldEdit", e);
            say(I18n.format("baseplanner.place.worldeditFailed", e.getMessage()));
        }
    }

    // the file for WorldEdit is there: load it, unless the base has moved since (another is on its way then)
    private static void written() {
        Future<File> w = weWriting;
        weWriting = null;
        try {
            File f = w.get();
            if (!weWritingKey.equals(shownKey)) return;
            WorldEditLink.load(f);
            weKey = shownKey;
        } catch (Exception e) {
            BasePlanner.LOG.error("Could not hand the base to WorldEdit", e);
            say(I18n.format("baseplanner.place.worldeditFailed", String.valueOf(e.getCause())));
        }
    }

    /** Build now: the server builds the locked base where it is placed. False if it can't now. */
    static boolean build() {
        Built b = current();
        if (mode != Mode.LOCKED || b == null || shownKey == null || !ServerLink.canBuild() || ServerLink.busy())
            return false;
        return ServerLink.send(com.druidicdata.baseplanner.net.Net.BUILD, name, b.nbt, x0, y0, z0, ok -> {});
    }

    /** Place tiles: the server puts the locked base's LittleTiles blocks round the player. False if it can't now. */
    static boolean placeTiles() {
        Built b = current();
        if (!buildable() || !ServerLink.canPlaceTiles() || ServerLink.busy()) return false;
        return ServerLink.send(com.druidicdata.baseplanner.net.Net.PLACE_TILES, name, b.nbt, x0, y0, z0, ok -> {});
    }

    /** Where the plan was last placed, as {x, y of the main floor's ground, z, facing}, or null. */
    static int[] lastPlace(String settings) {
        JsonObject s = PlannerScreen.parse(settings);
        try {
            JsonArray o = s.getAsJsonArray("origin");
            return new int[] { o.get(0)
                .getAsInt(),
                o.get(1)
                    .getAsInt(),
                o.get(2)
                    .getAsInt(),
                s.get("facing")
                    .getAsInt() & 3 };
        } catch (RuntimeException e) { // never placed
            return null;
        }
    }

    /** Places the plan where it was last placed, locked: to go on with a base another day. */
    static void placeBack(Session s) {
        int[] o = lastPlace(s.settings());
        if (o == null) return;
        placeAt(s, o[0], o[1], o[2], o[3]);
        cornerTo = o;
    }

    /** A base is locked in place and built for its facing, so Build now has something to build. */
    static boolean buildable() {
        return mode == Mode.LOCKED && current() != null && shownKey != null;
    }

    /** WorldEdit holds the base at the current placement. */
    static boolean inWorldEdit() {
        return mode == Mode.LOCKED && shownKey != null && shownKey.equals(weKey);
    }

    static String front() {
        return Facing.front(q);
    }

    static String fileName() {
        return file == null ? null : file.getName();
    }

    private static void say(String s) {
        note = s;
        Minecraft mc = Minecraft.getMinecraft();
        if (mc.thePlayer != null)
            mc.thePlayer.addChatMessage(new ChatComponentText("\u00a76[Base Planner]\u00a7r " + s));
    }

    static String baseName(String json) {
        try {
            JsonObject o = new JsonParser().parse(json)
                .getAsJsonObject();
            return "base-" + o.get("style")
                .getAsString()
                + "-"
                + o.get("seed")
                    .getAsString();
        } catch (RuntimeException e) {
            return "base";
        }
    }

    private static String with(String json, String key, com.google.gson.JsonElement v) {
        JsonObject o = new JsonParser().parse(json)
            .getAsJsonObject();
        o.add(key, v);
        return o.toString();
    }

    // ---- drawing: the footprint, the main floor and the chunk lines, in the website's colours

    static void render(float partial) {
        Built b = current();
        if (mode == Mode.OFF || b == null) return;
        Minecraft mc = Minecraft.getMinecraft();
        EntityLivingBase v = mc.renderViewEntity;
        double cx = v.lastTickPosX + (v.posX - v.lastTickPosX) * partial,
            cy = v.lastTickPosY + (v.posY - v.lastTickPosY) * partial,
            cz = v.lastTickPosZ + (v.posZ - v.lastTickPosZ) * partial;
        GL11.glPushMatrix();
        GL11.glPushAttrib(GL11.GL_ENABLE_BIT | GL11.GL_LINE_BIT | GL11.GL_CURRENT_BIT);
        GL11.glTranslated(-cx, -cy, -cz);
        GL11.glDisable(GL11.GL_TEXTURE_2D);
        GL11.glDisable(GL11.GL_LIGHTING);
        GL11.glEnable(GL11.GL_BLEND);
        GL11.glBlendFunc(GL11.GL_SRC_ALPHA, GL11.GL_ONE_MINUS_SRC_ALPHA);
        double xa = x0, za = z0, xb = x0 + b.width, zb = z0 + b.length, ya = y0, yb = y0 + b.height, yf = ty + 1.02; // the
                                                                                                                     // main
                                                                                                                     // floor's
                                                                                                                     // walking
                                                                                                                     // level
        Tessellator t = Tessellator.instance;
        GL11.glLineWidth(2f);
        t.startDrawing(GL11.GL_LINES);
        t.setColorRGBA_I(Theme.GLOW & 0xFFFFFF, mode == Mode.LOCKED ? 230 : 150);
        box(t, xa, ya, za, xb, yb, zb);
        t.setColorRGBA_I(Theme.OK & 0xFFFFFF, 230);
        rect(t, xa, yf, za, xb, zb);
        // the chunk borders across the footprint
        t.setColorRGBA_I(Theme.MUTE & 0xFFFFFF, 200);
        for (int x = (x0 >> 4 << 4) + 16; x < xb; x += 16) line(t, x, yf, za, x, yf, zb);
        for (int z = (z0 >> 4 << 4) + 16; z < zb; z += 16) line(t, xa, yf, z, xb, yf, z);
        // the block the front stands on
        t.setColorRGBA_I(Theme.GLOW & 0xFFFFFF, 255);
        box(t, tx - .01, ty - .01, tz - .01, tx + 1.01, ty + 1.01, tz + 1.01);
        t.draw();
        GL11.glPopAttrib();
        GL11.glPopMatrix();
    }

    private static void line(Tessellator t, double ax, double ay, double az, double bx, double by, double bz) {
        t.addVertex(ax, ay, az);
        t.addVertex(bx, by, bz);
    }

    private static void rect(Tessellator t, double xa, double y, double za, double xb, double zb) {
        line(t, xa, y, za, xb, y, za);
        line(t, xb, y, za, xb, y, zb);
        line(t, xb, y, zb, xa, y, zb);
        line(t, xa, y, zb, xa, y, za);
    }

    private static void box(Tessellator t, double xa, double ya, double za, double xb, double yb, double zb) {
        rect(t, xa, ya, za, xb, zb);
        rect(t, xa, yb, za, xb, zb);
        line(t, xa, ya, za, xa, yb, za);
        line(t, xb, ya, za, xb, yb, za);
        line(t, xa, ya, zb, xa, yb, zb);
        line(t, xb, ya, zb, xb, yb, zb);
    }
}
