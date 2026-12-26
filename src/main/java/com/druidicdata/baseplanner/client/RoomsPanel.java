package com.druidicdata.baseplanner.client;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.gui.GuiScreen;
import net.minecraft.client.resources.I18n;

import org.lwjgl.opengl.GL11;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

/**
 * The Rooms section's list and the Lighting section's light levels, drawn from what the core gives with each build
 * (the planner's rooms.js and results.js): every room with its name, its accent and light-bar blocks and its floor
 * design and inside size, floor by floor, with the size for all rooms and a district building's; and the share of
 * indoor air lit enough to stop mobs, by height. Each change goes to the
 * core's room(), which makes it as the page does.
 */
final class RoomsPanel {

    interface Actions {

        /**
         * A change in the Rooms section, as the core's rooms.js changeRooms() takes it: {do: ..., rooms: [{f, name,
         * orig}], ...}.
         */
        void room(JsonObject op);

        /** Opens the block picker for a room's accent or light bars; choosing sends op with the block as ref. */
        void pickRoomBlock(String title, JsonObject current, JsonObject op);
    }

    private RoomsPanel() {}

    private static String str(JsonObject o, String k) {
        return SettingsColumn.str(o, k);
    }

    private static JsonObject block(JsonObject o, String k) {
        JsonElement e = o.get(k);
        return e != null && e.isJsonObject() ? e.getAsJsonObject() : null;
    }

    // ------------------------------------------------------------------------------------------------- what is picked

    // the floor shown (its first storey), the rooms picked on it by first name, whether clicks add to them, and
    // whether the rooms are shown as a list
    private static int floor;
    private static final Set<String> PICKED = new LinkedHashSet<>();
    private static boolean several, list;
    // copying a look: the room it comes from, and the rooms picked to have it ("storey|first name")
    private static JsonObject from;
    private static final Set<String> TARGETS = new LinkedHashSet<>();

    private static String key(JsonObject r) {
        return str(r, "f") + "|" + str(r, "orig");
    }

    private static boolean marked(JsonObject r) {
        return from != null ? TARGETS.contains(key(r)) : PICKED.contains(str(r, "orig"));
    }

    private static void press(JsonObject r, boolean add) {
        String k = str(r, "orig");
        if (from != null) {
            if (!key(r).equals(key(from)) && !TARGETS.remove(key(r))) TARGETS.add(key(r));
        } else if (add || several) {
            if (!PICKED.contains(k)) PICKED.add(k);
            else if (PICKED.size() > 1) PICKED.remove(k);
        } else {
            PICKED.clear();
            PICKED.add(k);
        }
    }

    private static List<JsonObject> rows(JsonObject group) {
        List<JsonObject> out = new ArrayList<>();
        if (group != null) for (JsonElement e : SettingsColumn.arr(group, "rooms")) out.add(e.getAsJsonObject());
        return out;
    }

    private static int storey(JsonObject group) {
        List<JsonObject> rs = rows(group);
        return rs.isEmpty() ? 0 : SettingsColumn.num(rs.get(0), "f");
    }

    // the rooms of the floor a layer is in, or null (a core from before the map)
    private static JsonObject groupAt(JsonObject rooms, int layer) {
        JsonObject at = null;
        for (JsonElement g : SettingsColumn.arr(rooms, "groups")) {
            JsonObject o = g.getAsJsonObject();
            if (o.has("map") && (at == null || SettingsColumn.num(o, "y") <= layer)) at = o;
        }
        return at;
    }

    private static int[] rects(JsonObject map) {
        JsonArray a = SettingsColumn.arr(map, "rects");
        int[] q = new int[a.size()];
        for (int i = 0; i < q.length; i++) q[i] = a.get(i)
            .getAsInt();
        return q;
    }

    /** The boxes {x0, z0, x1, z1} of the rooms picked that are on a layer, in blocks of the base. */
    static List<int[]> outlines(JsonObject rooms, int layer) {
        List<int[]> out = new ArrayList<>();
        JsonObject group = groupAt(rooms, layer);
        if (group == null || storey(group) != floor && from == null) return out;
        JsonObject map = block(group, "map");
        int x = SettingsColumn.num(map, "x"), z = SettingsColumn.num(map, "z");
        List<JsonObject> rs = rows(group);
        int[][] box = new int[rs.size()][];
        int[] q = rects(map);
        for (int i = 0; i < q.length; i += 5) {
            if (q[i] < 0 || !marked(rs.get(q[i]))) continue;
            int x0 = x + q[i + 1], z0 = z + q[i + 2], x1 = x0 + q[i + 3], z1 = z0 + q[i + 4];
            int[] b = box[q[i]];
            box[q[i]] = b == null ? new int[] { x0, z0, x1, z1 }
                : new int[] { Math.min(b[0], x0), Math.min(b[1], z0), Math.max(b[2], x1), Math.max(b[3], z1) };
        }
        for (int[] b : box) if (b != null) out.add(b);
        return out;
    }

    /** A click on block (x, z) of the base, on a layer of the map: picks the room there. */
    static void pickAt(JsonObject rooms, int layer, int x, int z, boolean add) {
        JsonObject group = groupAt(rooms, layer);
        if (group == null) return;
        JsonObject map = block(group, "map");
        int n = roomAt(rects(map), x - SettingsColumn.num(map, "x"), z - SettingsColumn.num(map, "z"));
        if (n < 0) return;
        if (storey(group) != floor) {
            floor = storey(group);
            PICKED.clear();
        }
        press(rows(group).get(n), add);
    }

    /** Picks the nth room of all the floors' together (for the autotest). */
    static void pick(JsonObject rooms, int n) {
        for (JsonElement g : SettingsColumn.arr(rooms, "groups")) for (JsonObject r : rows(g.getAsJsonObject())) {
            if (n-- != 0) continue;
            floor = SettingsColumn.num(r, "f");
            from = null;
            several = false;
            PICKED.clear();
            press(r, false);
        }
    }

    /** The first names of the rooms picked (for the autotest). */
    static Set<String> picked() {
        return PICKED;
    }

    // ------------------------------------------------------------------------------------------------- drawing

    // buttons side by side, going on to a new line where they don't fit
    private static final class Buttons {

        final SettingsColumn col;
        final int X, cw, mx, my;
        int x, y;

        Buttons(SettingsColumn col, int X, int yy, int cw, int mx, int my) {
            this.col = col;
            this.X = x = X;
            this.cw = cw;
            this.mx = mx;
            this.my = my;
            y = yy;
        }

        Buttons add(String name, String label, boolean on, boolean enabled, String tip, Runnable click) {
            int bw = Draw.font()
                .getStringWidth(label) + 10;
            if (x + bw > X + cw && x > X) {
                x = X;
                y += 17;
            }
            boolean over = mx >= x && my >= y && mx < x + bw && my < y + 14 && col.inside(mx, my);
            Draw.button(x, y, bw, 14, label, on, over, enabled);
            col.area(name, x, y, bw, 14, enabled ? click : null, tip == null ? null : Draw.wrap(I18n.format(tip), 220));
            x += bw + 3;
            return this;
        }

        int end() {
            return y + 18;
        }
    }

    /** Settings for all rooms: Reassign colours, Reset all rooms, and the least size of every room. */
    static int all(SettingsColumn col, JsonObject rooms, JsonObject settings, Actions act, int X, int yy, int cw,
        int mx, int my) {
        if (rooms == null) return yy;
        Buttons b = new Buttons(col, X, yy, cw, mx, my);
        for (String k : new String[] { "recolor", "reset" }) b.add(
            "rooms:" + k,
            I18n.format("baseplanner.rooms." + k),
            false,
            true,
            "baseplanner.rooms." + k + ".help",
            () -> {
                JsonObject op = new JsonObject();
                op.addProperty("do", k);
                // the page turns the colours a random number of steps along; the core keeps it in range
                if ("recolor".equals(k)) op.addProperty("rot", (int) (Math.random() * 1000));
                act.room(op);
            });
        yy = b.end();
        JsonObject all = block(rooms, "all");
        return all == null ? yy : allRooms(col, all, settings, act, X, yy, cw, mx, my);
    }

    /** One floor's rooms, as a map or a list, and the editor for those picked. */
    static int rooms(SettingsColumn col, JsonObject rooms, JsonObject settings, Actions act, int X, int yy, int cw,
        int mx, int my) {
        if (rooms == null) return note(I18n.format("baseplanner.blocks.matsNone"), X, yy, cw);
        JsonArray groups = SettingsColumn.arr(rooms, "groups");
        if (groups.size() == 0) return yy;
        // a core from before the map: a list, one room at a time, and the settings for all rooms above it
        boolean maps = groups.get(0)
            .getAsJsonObject()
            .has("map");
        if (!maps) yy = all(col, rooms, settings, act, X, yy, cw, mx, my);
        JsonObject group = groups.get(0)
            .getAsJsonObject();
        for (JsonElement g : groups) if (storey(g.getAsJsonObject()) <= floor) group = g.getAsJsonObject();
        floor = storey(group);
        List<JsonObject> rs = rows(group);
        if (rs.isEmpty()) return yy;
        Set<String> there = new LinkedHashSet<>();
        for (JsonObject r : rs) there.add(str(r, "orig"));
        PICKED.retainAll(there);
        if (PICKED.isEmpty()) PICKED.add(str(rs.get(0), "orig"));

        if (groups.size() > 1) {
            Buttons b = new Buttons(col, X, yy, cw, mx, my);
            for (JsonElement ge : groups) {
                JsonObject g = ge.getAsJsonObject();
                int f = storey(g);
                b.add("rooms:floor:" + f, str(g, "label"), f == floor, true, null, () -> {
                    if (f == floor) return;
                    floor = f;
                    PICKED.clear();
                });
            }
            yy = b.end();
        } else if (!str(group, "label").isEmpty())
            yy = note(I18n.format("baseplanner.rooms.alike", str(group, "label")), X, yy, cw);
        if (maps) yy = new Buttons(col, X, yy, cw, mx, my)
            .add("rooms:map", I18n.format("baseplanner.rooms.map"), !list, true, null, () -> list = false)
            .add("rooms:list", I18n.format("baseplanner.rooms.list"), list, true, null, () -> list = true)
            .end();
        yy = list || !maps ? list(col, rs, maps, X, yy, cw, mx, my)
            : map(col, block(group, "map"), rs, X, yy, cw, mx, my);
        if (from != null) return copy(col, rooms, rs, act, X, yy, cw, mx, my);
        JsonObject first = null;
        for (JsonObject r : rs) if (first == null && marked(r)) first = r;
        if (maps) {
            JsonObject one = first;
            Buttons b = new Buttons(col, X, yy, cw, mx, my).add(
                "rooms:several",
                I18n.format("baseplanner.rooms.several"),
                several,
                true,
                "baseplanner.rooms.several.help",
                () -> {
                    several = !several;
                    if (!several) {
                        PICKED.clear();
                        PICKED.add(str(one, "orig"));
                    }
                });
            yy = more(b, rs, one, like -> {
                PICKED.clear();
                for (JsonObject r : like) PICKED.add(str(r, "orig"));
            });
        }
        yy = editor(col, rooms, rs, maps, act, X, yy, cw, mx, my);
        return floor == 0 ? courtyards(col, block(rooms, "yards"), act, X, yy, cw) : yy;
    }

    // the courtyards with a way in, on the ground floor: a look of its own for each (none in an older core)
    private static int courtyards(SettingsColumn col, JsonObject yards, Actions act, int X, int yy, int cw) {
        JsonArray list = yards == null ? new JsonArray() : SettingsColumn.arr(yards, "list");
        if (list.size() == 0) return yy;
        Draw.rect(X, yy, cw, 1, Theme.RULE);
        yy = note(I18n.format("baseplanner.rooms.courtyards"), X, yy + 4, cw);
        int lw = LABEL;
        for (JsonElement e : list) lw = Math.max(
            lw,
            Draw.font()
                .getStringWidth(str(e.getAsJsonObject(), "label")) + 6);
        lw = Math.min(lw, cw / 2);
        for (JsonElement e : list) {
            JsonObject y = e.getAsJsonObject();
            String name = str(y, "name");
            Draw.font()
                .drawString(Draw.fit(str(y, "label"), lw - 4), X, yy + 3, Theme.MUTE);
            col.dropdown(
                "yard:" + name,
                SettingsColumn.arr(yards, "looks"),
                str(y, "look"),
                X + lw,
                yy,
                cw - lw,
                X,
                cw,
                v -> {
                    JsonObject op = new JsonObject();
                    op.addProperty("do", "yard");
                    op.addProperty("name", name);
                    op.addProperty("value", v);
                    act.room(op);
                });
            yy += 17;
        }
        return yy + 3;
    }

    // Whole floor, and every room of the same kind as one
    private static int more(Buttons b, List<JsonObject> rs, JsonObject one,
        java.util.function.Consumer<List<JsonObject>> mark) {
        b.add(
            "rooms:whole",
            I18n.format("baseplanner.rooms.whole"),
            false,
            true,
            "baseplanner.rooms.whole.help",
            () -> mark.accept(rs));
        List<JsonObject> like = new ArrayList<>();
        for (JsonObject r : rs) if (str(r, "kind").equals(str(one, "kind"))) like.add(r);
        if (like.size() > 1) b.add(
            "rooms:kind",
            I18n.format("baseplanner.rooms.kind", like.size()),
            false,
            true,
            "baseplanner.rooms.kind.help",
            () -> mark.accept(like));
        return b.end();
    }

    private static int colour(JsonObject block) {
        try {
            return 0xFF000000 | Integer.parseInt(str(block, "color"), 16);
        } catch (NumberFormatException e) {
            return 0xFF888888;
        }
    }

    private static List<String> tip(JsonObject r, int n) {
        List<String> tip = new ArrayList<>(Draw.wrap("\u00a7e" + n + ". " + str(r, "name"), 220));
        tip.addAll(Draw.wrap(str(r, "size"), 220));
        if (SettingsColumn.bool(r, "changed")) tip.add("\u00a77" + I18n.format("baseplanner.rooms.changed"));
        return tip;
    }

    // walls, doorways, corridors and courts, as rooms.js MAP numbers them from -1 down
    private static final int[] PLAN = { 0xFF6B7382, 0xFFB0964A, 0xFF343A46, 0xFF274030 };

    // the floor's map: every room in its accent colour, with its number; those picked ringed in yellow
    private static int map(SettingsColumn col, JsonObject map, List<JsonObject> rs, int X, int yy, int cw, int mx,
        int my) {
        int w = SettingsColumn.num(map, "w"), l = SettingsColumn.num(map, "l");
        if (w <= 0 || l <= 0) return yy;
        double k = Math.min((cw - 2) / (double) w, Math.min(190, col.h - 40) / (double) l);
        int mw = (int) Math.ceil(w * k), mh = (int) Math.ceil(l * k), x0 = X + (cw - mw) / 2, y0 = yy + 1;
        int[] q = rects(map);
        Draw.rect(x0 - 1, y0 - 1, mw + 2, mh + 2, 0xFF000000);
        Draw.rect(x0, y0, mw, mh, 0xFF14161B);
        double ring = Math.max(k, 1.5);
        Draw.quads();
        for (int i = 0; i < q.length; i += 5) if (q[i] < 0) cell(x0, y0, k, q, i, 0, PLAN[Math.min(3, -1 - q[i])]);
        for (int i = 0; i < q.length; i += 5) if (q[i] >= 0) {
            JsonObject r = rs.get(q[i]);
            if (from != null && key(r).equals(key(from))) cell(x0, y0, k, q, i, ring, 0xFFFFFFFF);
            else if (marked(r)) cell(x0, y0, k, q, i, ring, Theme.GLOW);
        }
        for (int i = 0; i < q.length; i += 5)
            if (q[i] >= 0) cell(x0, y0, k, q, i, 0, colour(block(rs.get(q[i]), "accent")));
        Draw.quadsEnd();
        FontRenderer f = Draw.font();
        JsonArray at = SettingsColumn.arr(map, "at");
        for (int n = 0; n < rs.size(); n++) {
            JsonObject r = rs.get(n);
            JsonArray p = at.get(n)
                .getAsJsonArray();
            String t = String.valueOf(n + 1);
            double px = x0 + p.get(0)
                .getAsDouble() * k, py = y0
                    + p.get(1)
                        .getAsDouble() * k;
            boolean half = Draw.halfText()
                && (SettingsColumn.num(r, "l") * k < 10 || SettingsColumn.num(r, "w") * k < f.getStringWidth(t) + 5);
            float s = half ? 0.5f : 1;
            GL11.glPushMatrix();
            GL11.glTranslated(px - f.getStringWidth(t) * s / 2, py - 4 * s, 0);
            GL11.glScalef(s, s, 1);
            f.drawStringWithShadow(t, 0, 0, 0xFFFFFFFF);
            if (SettingsColumn.bool(r, "changed")) {
                Draw.rect(f.getStringWidth(t), -2, 4, 4, 0xFF000000);
                Draw.rect(f.getStringWidth(t) + 1, -1, 2, 2, Theme.GLOW);
            }
            GL11.glPopMatrix();
        }
        int over = roomAt(q, (mx - x0) / k, (my - y0) / k);
        col.area("rooms:plan", x0, y0, mw, mh, () -> {
            int n = roomAt(q, (col.clickX - x0 + 0.5) / k, (col.clickY - y0 + 0.5) / k);
            if (n >= 0) press(rs.get(n), GuiScreen.isCtrlKeyDown() || GuiScreen.isShiftKeyDown());
        }, over >= 0 ? tip(rs.get(over), over + 1) : null);
        return y0 + mh + 5;
    }

    private static void cell(int x0, int y0, double k, int[] q, int i, double out, int colour) {
        Draw.quad(
            x0 + q[i + 1] * k - out,
            y0 + q[i + 2] * k - out,
            x0 + (q[i + 1] + q[i + 3]) * k + out,
            y0 + (q[i + 2] + q[i + 4]) * k + out,
            colour);
    }

    private static int roomAt(int[] q, double x, double z) {
        for (int i = 0; i < q.length; i += 5)
            if (q[i] >= 0 && x >= q[i + 1] && x < q[i + 1] + q[i + 3] && z >= q[i + 2] && z < q[i + 2] + q[i + 4])
                return q[i];
        return -1;
    }

    // the rooms, a line each: number, accent, name, a mark if changed, size
    private static int list(SettingsColumn col, List<JsonObject> rs, boolean add, int X, int yy, int cw, int mx,
        int my) {
        FontRenderer f = Draw.font();
        for (int n = 0; n < rs.size(); n++) {
            JsonObject r = rs.get(n);
            boolean on = marked(r), over = mx >= X && my >= yy && mx < X + cw && my < yy + 12 && col.inside(mx, my);
            if (on || over) Draw.rect(X, yy, cw, 12, on ? Theme.GLOW : Theme.HI);
            int ink = on ? Theme.argb("pri-ink") : Theme.INK, mute = on ? ink : Theme.MUTE;
            String t = String.valueOf(n + 1), size = str(r, "w") + " \u00d7 " + str(r, "l");
            f.drawString(t, X + 14 - f.getStringWidth(t), yy + 2, mute);
            Draw.rect(X + 17, yy + 2, 8, 8, 0xFF000000);
            Draw.rect(X + 18, yy + 3, 6, 6, colour(block(r, "accent")));
            int sw = f.getStringWidth(size);
            f.drawString(size, X + cw - 2 - sw, yy + 2, mute);
            boolean changed = SettingsColumn.bool(r, "changed");
            if (changed) Draw.rect(X + cw - 9 - sw, yy + 4, 3, 3, on ? ink : Theme.GLOW);
            f.drawString(Draw.fit(str(r, "name"), cw - 42 - sw), X + 29, yy + 2, ink);
            col.area(
                "roomrow:" + n,
                X,
                yy,
                cw,
                12,
                () -> press(r, add && (GuiScreen.isCtrlKeyDown() || GuiScreen.isShiftKeyDown())),
                null);
            yy += 12;
        }
        return yy + 5;
    }

    // ------------------------------------------------------------------------------------------------- copying a look

    private static int copy(SettingsColumn col, JsonObject rooms, List<JsonObject> rs, Actions act, int X, int yy,
        int cw, int mx, int my) {
        Draw.rect(X, yy, cw, 1, Theme.RULE);
        yy = note(I18n.format("baseplanner.rooms.copy.to", str(from, "name")), X, yy + 4, cw);
        yy = more(
            new Buttons(col, X, yy, cw, mx, my),
            rs,
            from,
            like -> { for (JsonObject r : like) if (!key(r).equals(key(from))) TARGETS.add(key(r)); });
        JsonArray to = new JsonArray();
        for (JsonElement g : SettingsColumn.arr(rooms, "groups"))
            for (JsonObject r : rows(g.getAsJsonObject())) if (TARGETS.contains(key(r))) to.add(ref(r));
        return new Buttons(col, X, yy, cw, mx, my).add(
            "rooms:copygo",
            I18n.format("baseplanner.rooms.copy.go", to.size()),
            to.size() > 0,
            to.size() > 0,
            null,
            () -> {
                JsonObject op = new JsonObject();
                op.addProperty("do", "look");
                op.add("rooms", to);
                for (String k : new String[] { "accent", "bar", "floor", "piece" })
                    if (from.has(k)) op.add(k, from.get(k));
                from = null;
                act.room(op);
            })
            .add("rooms:copyno", I18n.format("baseplanner.rooms.copy.cancel"), false, true, null, () -> from = null)
            .end();
    }

    private static JsonObject ref(JsonObject r) {
        JsonObject o = new JsonObject();
        for (String k : new String[] { "f", "name", "orig" }) o.add(k, r.get(k));
        return o;
    }

    // ------------------------------------------------------------------------------------------------- the editor

    private static final int LABEL = 58;

    // what a key says of every room, or "~" where they differ
    private static String same(List<JsonObject> rs, java.util.function.Function<JsonObject, String> of) {
        String v = of.apply(rs.get(0));
        for (JsonObject r : rs) if (!v.equals(of.apply(r))) return "~";
        return v;
    }

    private static void label(String key, int X, int yy) {
        Draw.font()
            .drawString(Draw.fit(I18n.format("baseplanner.rooms." + key), LABEL - 4), X, yy + 3, Theme.MUTE);
    }

    private static int editor(SettingsColumn col, JsonObject rooms, List<JsonObject> all, boolean maps, Actions act,
        int X, int yy, int cw, int mx, int my) {
        FontRenderer f = Draw.font();
        List<JsonObject> rs = new ArrayList<>(), sized = new ArrayList<>();
        for (JsonObject r : all) if (marked(r)) rs.add(r);
        for (JsonObject r : rs) if (SettingsColumn.bool(r, "sizable")) sized.add(r);
        JsonObject r = rs.get(0);
        boolean many = rs.size() > 1;
        Draw.rect(X, yy, cw, 1, Theme.RULE);
        yy += 4;
        if (many) {
            f.drawString(I18n.format("baseplanner.rooms.count", rs.size()), X, yy + 3, Theme.INK);
            yy += 17;
        } else yy = col.textBox("room", str(r, "name"), X, yy, cw, v -> {
            JsonObject op = op("rename", rs);
            op.addProperty("value", v);
            act.room(op);
        }) + 4;
        int bx = X + LABEL, bw = cw - LABEL;
        for (String which : new String[] { "accent", "bar" }) {
            label(which, X, yy);
            String title = I18n.format("baseplanner.rooms." + which);
            JsonObject b = block(r, which);
            boolean one = !"~".equals(
                same(
                    rs,
                    o -> str(block(o, which), "id") + ":"
                        + str(block(o, which), "meta")
                        + str(block(o, which), "glow")));
            boolean over = mx >= bx && my >= yy && mx < bx + bw && my < yy + 18 && col.inside(mx, my);
            Draw.sunk(bx, yy, bw, 18);
            if (over) Draw.rect(bx, yy, bw, 1, Theme.GLOW);
            int sx = bx + 1;
            for (int n = 0; n < (one ? 1 : Math.min(3, rs.size())); n++) {
                JsonObject o = block(rs.get(n), which);
                if (o != null) BlockIcon.draw(
                    str(o, "id"),
                    SettingsColumn.num(o, "meta"),
                    str(o, "color"),
                    SettingsColumn.bool(o, "glow"),
                    sx,
                    yy + 1,
                    16);
                sx += 17;
            }
            String text = one ? str(b, "label") : I18n.format("baseplanner.rooms.mixed");
            f.drawString(Draw.fit(text, bx + bw - sx - 4), sx + 2, yy + 5, Theme.INK);
            List<String> tip = new ArrayList<>(Draw.wrap("\u00a7e" + title, 220));
            tip.addAll(Draw.wrap(text, 220));
            tip.add("\u00a77" + I18n.format("baseplanner.blocks.change"));
            if (one && b != null) {
                tip = NeiLink.hint(tip);
                if (over) NeiLink.offer(str(b, "id"), SettingsColumn.num(b, "meta"), bx, yy, bw, 18);
            }
            col.area("room:" + which, bx, yy, bw, 18, () -> {
                JsonObject op = op("block", rs);
                op.addProperty("which", which);
                act.pickRoomBlock(
                    title + ": " + (many ? I18n.format("baseplanner.rooms.count", rs.size()) : str(r, "name")),
                    b,
                    op);
            }, tip);
            yy += 21;
        }
        yy = choice(col, "floor", "roomFloor", SettingsColumn.arr(rooms, "floors"), rs, act, X, yy, cw);
        // the centrepiece, with Fine detail on
        if (r.has("piece"))
            yy = choice(col, "piece", "roomPiece", SettingsColumn.arr(rooms, "pieces"), rs, act, X, yy, cw);
        label("size", X, yy);
        if (sized.isEmpty()) {
            f.drawString(many ? "" : str(r, "w") + " \u00d7 " + str(r, "l"), bx, yy + 3, Theme.INK);
            yy += 17;
        } else {
            JsonObject want = null;
            for (JsonObject o : sized) if (block(o, "want") != null) want = new JsonObject();
            String[] now = new String[2];
            for (int n = 0; n < 2; n++) {
                String side = n == 0 ? "w" : "l", v = same(sized, o -> str(o, side));
                now[n] = "~".equals(v) ? "..." : v;
                String set = same(
                    sized,
                    o -> block(o, "want") == null ? "0" : String.valueOf(SettingsColumn.num(block(o, "want"), side)));
                if (want != null) want.addProperty(side, "~".equals(set) ? 0 : Integer.parseInt(set));
            }
            sizeBoxes(col, "roomSize", want, now[0], now[1], () -> op("size", sized), act, bx, yy, mx, my);
            yy += 17;
            // a size that holds a multiblock, with room for hatches and walkways
            label("orfit", X, yy);
            JsonArray opts = new JsonArray();
            opts.add(pair("", I18n.format("baseplanner.rooms.fit")));
            for (JsonElement e : SettingsColumn.arr(rooms, "fits")) {
                JsonArray m = e.getAsJsonArray();
                opts.add(
                    pair(
                        m.get(1)
                            .getAsString(),
                        m.get(0)
                            .getAsString()));
            }
            col.dropdown("roomFit", opts, "", bx, yy, bw, X, cw, v -> {
                if (v.isEmpty()) return;
                JsonObject op = op("size", sized);
                op.addProperty("w", Integer.parseInt(v));
                op.addProperty("l", Integer.parseInt(v));
                act.room(op);
            });
            yy += 17;
            if (!many) yy = sizeNote(r, X, yy, cw);
        }
        // the building it is in, whose size its front room keeps
        JsonObject b = many ? null : block(r, "building");
        if (!many && b == null && r.has("front"))
            for (JsonObject o : all) if (str(o, "orig").equals(str(r, "front"))) b = block(o, "building");
        if (b != null) {
            String front = str(b, "name");
            label("itsBuilding", X, yy);
            sizeBoxes(col, "bldSize", block(b, "want"), str(b, "w"), str(b, "l"), () -> {
                JsonObject op = new JsonObject();
                op.addProperty("do", "bsize");
                op.add("f", r.get("f"));
                op.addProperty("name", front);
                return op;
            }, act, bx, yy, mx, my);
            yy = sizeNote(b, X, yy + 17, cw);
        }
        if (!maps) return yy;
        boolean changed = false;
        for (JsonObject o : rs) changed |= SettingsColumn.bool(o, "changed");
        Buttons buttons = new Buttons(col, X, yy, cw, mx, my).add(
            "rooms:clear",
            I18n.format(many ? "baseplanner.rooms.clear.many" : "baseplanner.rooms.clear"),
            false,
            changed,
            "baseplanner.rooms.clear.help",
            () -> act.room(op("clear", rs)));
        if (!many) buttons.add(
            "rooms:copy",
            I18n.format("baseplanner.rooms.copy"),
            false,
            true,
            "baseplanner.rooms.copy.help",
            () -> {
                from = r;
                TARGETS.clear();
            });
        return buttons.end();
    }

    // a dropdown for the rooms picked: what they share, or Mixed
    private static int choice(SettingsColumn col, String what, String name, JsonArray options, List<JsonObject> rs,
        Actions act, int X, int yy, int cw) {
        label(what, X, yy);
        String now = same(rs, o -> str(o, what));
        JsonArray opts = new JsonArray();
        if ("~".equals(now)) opts.add(pair("~", I18n.format("baseplanner.rooms.mixed")));
        for (JsonElement e : options) {
            String v = e.getAsJsonArray()
                .get(0)
                .getAsString();
            opts.add(v.isEmpty() ? pair("", I18n.format("baseplanner.rooms.asBuilding")) : e);
        }
        col.dropdown(name, opts, now, X + LABEL, yy, cw - LABEL, X, cw, v -> {
            if ("~".equals(v)) return;
            JsonObject op = op(what, rs);
            op.addProperty("value", v);
            act.room(op);
        });
        return yy + 17;
    }

    // the size for all rooms: a least size, with a padlock of its own (Randomize keeps it)
    private static int allRooms(SettingsColumn col, JsonObject all, JsonObject settings, Actions act, int X, int yy,
        int cw, int mx, int my) {
        boolean locked = false;
        for (JsonElement e : SettingsColumn.arr(settings, "locks"))
            if ("allRoomSize".equals(e.getAsString())) locked = true;
        JsonObject i = new JsonObject();
        i.addProperty("lock", "allRoomSize");
        i.addProperty("locked", locked);
        i.addProperty("help", I18n.format("baseplanner.rooms.all.help"));
        yy = col.labelFor(i, I18n.format("baseplanner.rooms.all"), X, yy, cw);
        String any = I18n.format("baseplanner.rooms.any");
        sizeBoxes(col, "allSize", block(all, "want"), any, any, () -> {
            JsonObject op = new JsonObject();
            op.addProperty("do", "allsize");
            return op;
        }, act, X, yy, mx, my);
        return sizeNote(all, X, yy + 17, cw);
    }

    // width x length: the size set, or the size as laid out in grey; one box changes its own side only. With a size
    // set, a button goes back to the size as laid out. Gives the x after them.
    private static int sizeBoxes(SettingsColumn col, String id, JsonObject want, String w, String l,
        java.util.function.Supplier<JsonObject> op, Actions act, int X, int yy, int mx, int my) {
        FontRenderer f = Draw.font();
        int bw = 30, x = X;
        for (String side : new String[] { "w", "l" }) {
            int set = want == null ? 0 : SettingsColumn.num(want, side);
            if ("l".equals(side)) {
                f.drawString("\u00d7", x, yy + 3, Theme.MUTE);
                x += 8;
            }
            col.sizeBox(id + ":" + side, set > 0 ? String.valueOf(set) : "", "w".equals(side) ? w : l, x, yy, bw, v -> {
                JsonObject o = op.get();
                o.addProperty(side, v);
                act.room(o);
            }, Draw.wrap(I18n.format("w".equals(side) ? "baseplanner.rooms.width" : "baseplanner.rooms.length"), 220));
            x += bw + 2;
        }
        if (want != null) {
            boolean over = mx >= x && my >= yy && mx < x + 13 && my < yy + 13 && col.inside(mx, my);
            Draw.button(x, yy, 13, 13, "x", false, over, true);
            col.area(id + ":clear", x, yy, 13, 13, () -> {
                JsonObject o = op.get();
                o.addProperty("w", 0);
                o.addProperty("l", 0);
                act.room(o);
            }, Draw.wrap(I18n.format("baseplanner.rooms.asLaidOut"), 220));
            x += 15;
        }
        return x + 2;
    }

    // what came of a size (short of it, grown to an odd one, a mirror image's...), as the page's note
    private static int sizeNote(JsonObject o, int X, int yy, int cw) {
        String note = str(o, "note");
        if (note.isEmpty()) return yy;
        for (String l : Draw.wrap(note, cw)) {
            Draw.font()
                .drawString(l, X, yy, Theme.GLOW);
            yy += 10;
        }
        return yy + 3;
    }

    private static JsonArray pair(String value, String label) {
        JsonArray a = new JsonArray();
        a.add(new com.google.gson.JsonPrimitive(value));
        a.add(new com.google.gson.JsonPrimitive(label));
        return a;
    }

    // a change to these rooms (f, name and orig: the first, for a change that goes to one)
    private static JsonObject op(String what, List<JsonObject> rs) {
        JsonObject op = ref(rs.get(0));
        op.addProperty("do", what);
        JsonArray to = new JsonArray();
        for (JsonObject r : rs) to.add(ref(r));
        op.add("rooms", to);
        return op;
    }

    /** The light levels: the line of figures, and a bar for each height above the floor (low ones marked). */
    static int light(SettingsColumn col, JsonObject light, int X, int yy, int cw) {
        FontRenderer f = Draw.font();
        if (light == null) return note(I18n.format("baseplanner.blocks.matsNone"), X, yy, cw);
        yy = note(str(light, "note"), X, yy, cw);
        int lw = f.getStringWidth("+00") + 4, pw = f.getStringWidth("99.9%") + 4, bw = cw - lw - pw;
        for (JsonElement e : SettingsColumn.arr(light, "bars")) {
            JsonArray b = e.getAsJsonArray();
            int y = b.get(0)
                .getAsInt();
            float p = b.get(1)
                .getAsFloat();
            String ps = b.get(1)
                .getAsString() + "%";
            boolean low = b.get(2)
                .getAsBoolean();
            String h = "+" + y;
            f.drawString(h, X + lw - 4 - f.getStringWidth(h), yy + 1, Theme.MUTE);
            Draw.rect(X + lw, yy + 1, bw, 7, Theme.alpha(0xFF000000, 90));
            Draw.rect(
                X + lw,
                yy + 1,
                Math.round(bw * Math.max(0, Math.min(100, p)) / 100),
                7,
                low ? Theme.WARN : Theme.OK);
            f.drawString(ps, X + cw - f.getStringWidth(ps), yy + 1, low ? Theme.WARN : Theme.INK);
            col.area(null, X, yy, cw, 10, null, Draw.wrap(I18n.format("baseplanner.light.bar", ps, y), 220));
            yy += 11;
        }
        return yy + 4;
    }

    private static int note(String text, int X, int yy, int cw) {
        for (String l : Draw.wrap(text, cw)) {
            Draw.font()
                .drawString(l, X, yy, Theme.MUTE);
            yy += 10;
        }
        return yy + 4;
    }
}
