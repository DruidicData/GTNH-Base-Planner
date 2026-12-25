package com.druidicdata.baseplanner.client;

import java.util.ArrayList;
import java.util.List;

import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.resources.I18n;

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
         * A change in the Rooms section: {do: rename|block|floor|piece|size|bsize|allsize|recolor|reset, ...} (the
         * core's
         * room()).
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

    /** Reassign colours, Reset names and colours, then every room, floor by floor. */
    static int rooms(SettingsColumn col, JsonObject rooms, JsonObject settings, Actions act, int X, int yy, int cw,
        int mx, int my) {
        FontRenderer f = Draw.font();
        if (rooms == null) return note(I18n.format("baseplanner.blocks.matsNone"), X, yy, cw);
        int bx = X;
        for (String k : new String[] { "recolor", "reset" }) {
            String l = I18n.format("baseplanner.rooms." + k);
            int bw = f.getStringWidth(l) + 10;
            if (bx + bw > X + cw && bx > X) {
                bx = X;
                yy += 17;
            }
            boolean over = mx >= bx && my >= yy && mx < bx + bw && my < yy + 14 && col.inside(mx, my);
            Draw.button(bx, yy, bw, 14, l, false, over, true);
            col.area("rooms:" + k, bx, yy, bw, 14, () -> {
                JsonObject op = new JsonObject();
                op.addProperty("do", k);
                // the page turns the colours a random number of steps along; the core keeps it in range
                if ("recolor".equals(k)) op.addProperty("rot", (int) (Math.random() * 1000));
                act.room(op);
            }, null);
            bx += bw + 3;
        }
        yy += 19;
        JsonArray floors = SettingsColumn.arr(rooms, "floors");
        JsonObject all = block(rooms, "all");
        if (all != null) yy = allRooms(col, all, settings, act, X, yy, cw, mx, my);
        int n = 0;
        for (JsonElement ge : SettingsColumn.arr(rooms, "groups")) {
            JsonObject g = ge.getAsJsonObject();
            if (!str(g, "label").isEmpty()) {
                Draw.small(str(g, "label"), X, yy + 1, Theme.GLOW);
                yy += Draw.smallHeight() + 4;
            }
            for (JsonElement re : SettingsColumn.arr(g, "rooms")) {
                JsonObject r = re.getAsJsonObject(), b = block(r, "building");
                if (b != null) yy = building(col, b, SettingsColumn.num(r, "f"), n, act, X, yy, cw, mx, my);
                yy = room(
                    col,
                    r,
                    floors,
                    SettingsColumn.arr(rooms, "pieces"),
                    SettingsColumn.arr(rooms, "fits"),
                    n++,
                    act,
                    X,
                    yy,
                    cw,
                    mx,
                    my);
            }
        }
        return yy;
    }

    // one room: its name (click to type a new one), its two swatches, its floor design and its size
    private static int room(SettingsColumn col, JsonObject r, JsonArray floors, JsonArray pieces, JsonArray fits, int n,
        Actions act, int X, int yy, int cw, int mx, int my) {
        int f = SettingsColumn.num(r, "f");
        String name = str(r, "name"), orig = str(r, "orig");
        Draw.rect(X, yy, cw, 1, Theme.RULE);
        yy += 3;
        int sw = 18, nameW = cw - 2 * (sw + 2);
        col.textBox("room:" + n, name, X, yy + 2, nameW, v -> {
            JsonObject op = op("rename", f, name);
            op.addProperty("orig", orig);
            op.addProperty("value", v);
            act.room(op);
        });
        String[][] swatches = { { "accent", "baseplanner.rooms.accent" }, { "bar", "baseplanner.rooms.bar" } };
        for (int k = 0; k < 2; k++) {
            String which = swatches[k][0], title = I18n.format(swatches[k][1]);
            JsonObject b = block(r, which);
            int sx = X + nameW + 2 + k * (sw + 2);
            boolean over = mx >= sx && my >= yy && mx < sx + sw && my < yy + sw && col.inside(mx, my);
            Draw.rect(sx, yy, sw, sw, over ? Theme.GLOW : 0xFF000000);
            if (b != null) BlockIcon.draw(
                str(b, "id"),
                SettingsColumn.num(b, "meta"),
                str(b, "color"),
                SettingsColumn.bool(b, "glow"),
                sx + 1,
                yy + 1,
                16);
            List<String> tip = new ArrayList<>(Draw.wrap("\u00a7e" + title, 220));
            if (b != null) tip.addAll(Draw.wrap(str(b, "label"), 220));
            tip.add("\u00a77" + I18n.format("baseplanner.blocks.change"));
            if (b != null) {
                tip = NeiLink.hint(tip);
                if (over) NeiLink.offer(str(b, "id"), SettingsColumn.num(b, "meta"), sx, yy, sw, sw);
            }
            col.area("room:" + n + ":" + which, sx, yy, sw, sw, () -> {
                JsonObject op = op("block", f, name);
                op.addProperty("which", which);
                act.pickRoomBlock(title + ": " + name, b, op);
            }, tip);
        }
        yy += sw + 2;
        int dw = Math.max(60, cw * 3 / 5);
        col.dropdown("roomFloor:" + n, floors, str(r, "floor"), X, yy, dw, v -> {
            JsonObject op = op("floor", f, name);
            op.addProperty("value", v);
            act.room(op);
        });
        Draw.small(
            Draw.fit(str(r, "size"), (cw - dw - 4) * (Draw.halfText() ? 2 : 1)),
            X + dw + 4,
            yy + 3 + (Draw.halfText() ? 1 : 0),
            Theme.MUTE);
        yy += 17;
        // its own centrepiece, with Fine detail on
        if (r.has("piece")) {
            col.dropdown("roomPiece:" + n, pieces, str(r, "piece"), X, yy, cw, v -> {
                JsonObject op = op("piece", f, name);
                op.addProperty("value", v);
                act.room(op);
            });
            yy += 17;
        }
        if (!SettingsColumn.bool(r, "sizable")) return yy;
        JsonObject want = block(r, "want");
        int x = sizeBoxes(
            col,
            "roomSize:" + n,
            want,
            str(r, "w"),
            str(r, "l"),
            () -> op("size", f, name),
            act,
            X,
            yy,
            mx,
            my);
        // a size that holds a multiblock, with room for hatches and walkways
        JsonArray opts = new JsonArray();
        opts.add(pair("", I18n.format("baseplanner.rooms.fit")));
        for (JsonElement e : fits) {
            JsonArray m = e.getAsJsonArray();
            opts.add(
                pair(
                    m.get(1)
                        .getAsString(),
                    m.get(0)
                        .getAsString()));
        }
        col.dropdown("roomFit:" + n, opts, "", x, yy, X + cw - x, X, cw, v -> {
            if (v.isEmpty()) return;
            JsonObject op = op("size", f, name);
            op.addProperty("w", Integer.parseInt(v));
            op.addProperty("l", Integer.parseInt(v));
            act.room(op);
        });
        return sizeNote(r, X, yy + 17, cw);
    }

    // the size for all rooms: a least size, with a padlock of its own (Randomize keeps it)
    private static int allRooms(SettingsColumn col, JsonObject all, JsonObject settings, Actions act, int X, int yy,
        int cw, int mx, int my) {
        Draw.rect(X, yy, cw, 1, Theme.RULE);
        boolean locked = false;
        for (JsonElement e : SettingsColumn.arr(settings, "locks"))
            if ("allRoomSize".equals(e.getAsString())) locked = true;
        JsonObject i = new JsonObject();
        i.addProperty("lock", "allRoomSize");
        i.addProperty("locked", locked);
        i.addProperty("help", I18n.format("baseplanner.rooms.all.help"));
        yy = col.labelFor(i, I18n.format("baseplanner.rooms.all"), X, yy + 4, cw);
        String any = I18n.format("baseplanner.rooms.any");
        sizeBoxes(col, "allSize", block(all, "want"), any, any, () -> {
            JsonObject op = new JsonObject();
            op.addProperty("do", "allsize");
            return op;
        }, act, X, yy, mx, my);
        return sizeNote(all, X, yy + 17, cw);
    }

    // a district building's own row, before its rooms: its size inside, wall to wall
    private static int building(SettingsColumn col, JsonObject b, int f, int n, Actions act, int X, int yy, int cw,
        int mx, int my) {
        Draw.rect(X, yy, cw, 1, Theme.RULE);
        String name = str(b, "name");
        Draw.font()
            .drawString(Draw.fit(I18n.format("baseplanner.rooms.building", name), cw), X, yy + 4, Theme.INK);
        yy += 15;
        int x = sizeBoxes(
            col,
            "bldSize:" + n,
            block(b, "want"),
            str(b, "w"),
            str(b, "l"),
            () -> op("bsize", f, name),
            act,
            X,
            yy,
            mx,
            my);
        Draw.small(
            Draw.fit(str(b, "size"), (X + cw - x) * (Draw.halfText() ? 2 : 1)),
            x,
            yy + 3 + (Draw.halfText() ? 1 : 0),
            Theme.MUTE);
        return sizeNote(b, X, yy + 17, cw);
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

    private static JsonObject op(String what, int f, String name) {
        JsonObject op = new JsonObject();
        op.addProperty("do", what);
        op.addProperty("f", f);
        op.addProperty("name", name);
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
