package com.druidicdata.baseplanner.client;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.resources.I18n;

import org.lwjgl.input.Keyboard;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;

/**
 * The block picker, as the page's: find a block for a part by name (every word, in the name, mod or id) or by colour
 * (the nearest first, with the page's filters), in one group of the catalogue or all; each row shows the game's item
 * for it, its id and the stage it needs. Tick Glowing to make a full block a light with the Architect's Glowbrush.
 * The list comes from the core's pick() (parts.js), so it is the page's list.
 */
final class BlockPicker {

    interface Actions {

        /** Ask the core for the list with these options; give it back with {@link #show}, with n. */
        void ask(JsonObject opts, int n);

        /** A block chosen, as {id, meta, glow}. */
        void choose(String part, JsonObject ref);

        void close();
    }

    private final Actions act;
    private final java.util.function.Consumer<JsonObject> chosen;
    final String part, title;
    private final JsonObject current;
    private String mode = "name", q = "", hex;
    private int group = -1, limit = 200, scroll, content, asked, shownN;
    private JsonObject on; // the colour filters, as the page keeps them (null: the core's own start)
    private boolean glow;
    private JsonObject list;
    private final List<int[]> boxes = new ArrayList<>();
    private final List<Runnable> clicks = new ArrayList<>();
    private final List<String> names = new ArrayList<>();
    private final List<List<String>> tips = new ArrayList<>();
    private int lx, ly, lw, lh;
    private List<String> tip = new ArrayList<>();

    BlockPicker(Actions act, String part, String title, JsonObject current) {
        this(act, part, title, current, null, null, null);
    }

    /**
     * A picker for something other than a part (a room's colour, a gradient's block): it opens in colour mode with
     * these filters when on is given (as the page's gradient maker opens it), and the block chosen goes to chosen.
     */
    BlockPicker(Actions act, String part, String title, JsonObject current, String mode, JsonObject on,
        java.util.function.Consumer<JsonObject> chosen) {
        this.act = act;
        this.chosen = chosen;
        if (mode != null) this.mode = mode;
        if (on != null) this.on = on;
        this.part = part;
        this.title = title;
        this.current = current;
        this.hex = current != null && !SettingsColumn.str(current, "color")
            .isEmpty() ? SettingsColumn.str(current, "color") : "15808f";
        this.glow = current != null && SettingsColumn.bool(current, "glow");
        ask();
    }

    private void ask() {
        JsonObject o = new JsonObject();
        o.addProperty("mode", mode);
        o.addProperty("q", q);
        o.addProperty("group", group);
        o.addProperty("hex", hex);
        o.addProperty("limit", limit);
        if (on != null) o.add("on", on);
        act.ask(o, ++asked);
    }

    /** The core's list, for the newest request (an older one arriving late is dropped). */
    void show(JsonObject l, int n) {
        if (n < shownN) return;
        shownN = n;
        list = l;
    }

    /** Whether typed letters go to the search box (By name), so NEI's keys must not be taken from it. */
    boolean typesLetters() {
        return "name".equals(mode);
    }

    /** Whether the list shown answers the newest request. */
    boolean upToDate() {
        return list != null && shownN == asked;
    }

    int asked() {
        return asked;
    }

    List<String> tooltip() {
        return tip;
    }

    /** The rows as last drawn (for the autotest). */
    JsonObject list() {
        return list;
    }

    /** Where a named control was drawn ("row:0", "glow", "colour", "group:1"...), as {x, y, w, h}, or null. */
    int[] where(String name) {
        for (int i = 0; i < names.size(); i++) if (name.equals(names.get(i))) return boxes.get(i);
        return null;
    }

    // ------------------------------------------------------------------------------------------------- drawing

    void draw(int width, int height, int mx, int my) {
        FontRenderer f = Draw.font();
        boxes.clear();
        clicks.clear();
        names.clear();
        tips.clear();
        tip = new ArrayList<>();
        Draw.rect(0, 0, width, height, 0x8C000000);
        int w = Math.min(360, width - 30), h = height - 24, x = (width - w) / 2, y = 12;
        Draw.rect(x - 1, y - 1, w + 2, h + 2, 0xFF000000);
        Draw.rect(x, y, w, h, Theme.PANEL);
        Draw.rect(x, y, w, 16, Theme.BAND);
        Draw.rect(x, y + 16, w, 2, Theme.GLOW);
        f.drawStringWithShadow(Draw.fit(title, w - 26), x + 5, y + 4, Theme.GLOW);
        Draw.button(x + w - 16, y + 2, 13, 12, "x", false, over(x + w - 16, y + 2, 13, 12, mx, my), true);
        add("close", x + w - 16, y + 2, 13, 12, act::close, null);
        int yy = y + 22;
        // By name / By colour
        int tx = x + 5;
        for (String m : new String[] { "name", "colour" }) {
            String l = I18n.format("baseplanner.pick.by." + m);
            int tw = f.getStringWidth(l) + 12;
            boolean sel = m.equals(mode);
            Draw.rect(tx, yy, tw, 13, sel ? Theme.GLOW : Theme.argb("btn-face"));
            f.drawString(l, tx + 6, yy + 3, sel ? Theme.argb("pri-ink") : Theme.argb("btn-ink"));
            add("mode:" + m, tx, yy, tw, 13, () -> {
                mode = m;
                limit = 200;
                scroll = 0;
                ask();
            }, null);
            tx += tw + 2;
        }
        yy += 17;
        if ("name".equals(mode)) {
            Draw.sunk(x + 5, yy, w - 10, 13);
            Draw.rect(x + 5, yy, w - 10, 1, Theme.GLOW);
            if (q.isEmpty()) f.drawString(I18n.format("baseplanner.pick.search"), x + 9, yy + 3, Theme.argb("btn-hi"));
            f.drawString(
                Draw.fit(q, w - 24) + (System.currentTimeMillis() / 400 % 2 == 0 ? "_" : ""),
                x + 9,
                yy + 3,
                Theme.INK);
            add("search", x + 5, yy, w - 10, 13, null, null);
            yy += 17;
        } else {
            Draw.rect(x + 5, yy, 13, 13, 0xFF000000);
            Draw.rect(x + 6, yy + 1, 11, 11, 0xFF000000 | BlockIcon.hex(hex));
            Draw.sunk(x + 21, yy, 60, 13);
            Draw.rect(x + 21, yy, 60, 1, Theme.GLOW);
            f.drawString("#" + hex + (System.currentTimeMillis() / 400 % 2 == 0 ? "_" : ""), x + 25, yy + 3, Theme.INK);
            add("hex", x + 21, yy, 60, 13, null, null);
            if (current != null && !SettingsColumn.str(current, "color")
                .isEmpty()) {
                String l = I18n.format("baseplanner.pick.fromCurrent");
                int bw = f.getStringWidth(l) + 10;
                Draw.button(x + 86, yy - 1, bw, 14, l, false, over(x + 86, yy - 1, bw, 14, mx, my), true);
                add("fromCurrent", x + 86, yy - 1, bw, 14, () -> {
                    hex = SettingsColumn.str(current, "color");
                    limit = 200;
                    ask();
                }, null);
            }
            yy += 17;
        }
        // the groups, and the filters for a colour search
        yy = chips(groups(), x + 5, yy, w - 10, mx, my);
        if ("colour".equals(mode)) yy = chips(filters(), x + 5, yy, w - 10, mx, my);
        // the footer: Glowing, and the count
        int fy = y + h - 30;
        Draw.rect(x, fy - 3, w, 1, Theme.RULE);
        Draw.checkBox(x + 5, fy, glow);
        String gl = Draw.fit(I18n.format("baseplanner.pick.glow"), w - 30);
        f.drawString(gl, x + 18, fy + 1, Theme.INK);
        add("glow", x + 5, fy - 1, f.getStringWidth(gl) + 16, 11, () -> glow = !glow, null);
        if (list != null) f.drawString(Draw.fit(SettingsColumn.str(list, "count"), w - 10), x + 5, fy + 14, Theme.MUTE);
        // the list
        lx = x + 4;
        ly = yy + 2;
        lw = w - 8;
        lh = fy - 6 - ly;
        Draw.rect(lx, ly, lw, lh, Theme.alpha(0xFF000000, 60));
        Draw.clip(lx, ly, lw, lh);
        int ry = ly + 2 - scroll, top = ry;
        if (list != null) {
            JsonArray rows = SettingsColumn.arr(list, "rows");
            for (int i = 0; i < rows.size(); i++) {
                JsonObject r = rows.get(i)
                    .getAsJsonObject();
                int rh = 20;
                if (ry + rh >= ly && ry < ly + lh) row(r, i, lx + 2, ry, lw - 8, mx, my);
                ry += rh + 1;
            }
            int more = SettingsColumn.num(list, "more");
            if (more > 0) {
                String l = "colour".equals(mode) ? I18n.format("baseplanner.pick.moreColour")
                    : I18n.format("baseplanner.pick.more", String.format(Locale.ROOT, "%,d", more));
                Draw.button(lx + 2, ry, lw - 8, 14, l, false, over(lx + 2, ry, lw - 8, 14, mx, my), true);
                if (ry + 14 >= ly && ry < ly + lh) add("more", lx + 2, ry, lw - 8, 14, () -> {
                    limit += 400;
                    ask();
                }, null);
                ry += 18;
            }
        } else f.drawString(I18n.format("baseplanner.starting"), lx + 4, ly + 4, Theme.MUTE);
        Draw.unclip();
        content = ry - top + 4; // (top is already moved up by the scroll)
        scroll = Math.max(0, Math.min(scroll, content - lh));
        if (content > lh) {
            int bar = Math.max(16, lh * lh / content), by = ly + (lh - bar) * scroll / Math.max(1, content - lh);
            Draw.rect(lx + lw - 3, ly, 2, lh, Theme.RULE);
            Draw.rect(lx + lw - 3, by, 2, bar, Theme.MUTE);
        }
        for (int i = boxes.size() - 1; i >= 0; i--) {
            int[] b = boxes.get(i);
            if (tips.get(i) != null && over(b[0], b[1], b[2], b[3], mx, my)) {
                tip = tips.get(i);
                break;
            }
        }
    }

    private void row(JsonObject r, int i, int x, int y, int w, int mx, int my) {
        FontRenderer f = Draw.font();
        boolean can = SettingsColumn.bool(r, "can");
        boolean sel = current != null && SettingsColumn.str(current, "id")
            .equals(SettingsColumn.str(r, "id"))
            && SettingsColumn.num(current, "meta") == SettingsColumn.num(r, "meta");
        boolean over = over(x, y, w, 20, mx, my) && mx >= lx && my >= ly && mx < lx + lw && my < ly + lh;
        int vy = Math.max(y, ly), vh = Math.min(y + 20, ly + lh) - vy; // the part of the row in view
        if (vh > 0) NeiLink.offer(SettingsColumn.str(r, "id"), SettingsColumn.num(r, "meta"), x, vy, w, vh);
        if (sel) Draw.rect(x, y, w, 20, Theme.alpha(Theme.GLOW, 70));
        else if (over) Draw.rect(x, y, w, 20, Theme.argb("btn-face"));
        BlockIcon.draw(
            SettingsColumn.str(r, "id"),
            SettingsColumn.num(r, "meta"),
            SettingsColumn.str(r, "color"),
            false,
            x + 2,
            y + 2,
            16);
        // the tags on the right: the closeness, the stage, the light
        List<String[]> tags = new ArrayList<>();
        for (JsonElement t : SettingsColumn.arr(r, "tags")) {
            JsonArray a = t.getAsJsonArray();
            tags.add(
                new String[] { a.get(0)
                    .getAsString(),
                    a.get(1)
                        .getAsString() });
        }
        int tagX = x + w - 2;
        List<String> rest = new ArrayList<>();
        for (int k = tags.size() - 1; k >= 0; k--) {
            String[] t = tags.get(k);
            if (t[1].isEmpty()) {
                rest.add(0, t[0]);
                continue;
            }
            String s = t[0].toUpperCase(Locale.ROOT);
            int tw = Draw.smallWidth(s) + 4;
            if (tagX - tw < x + w / 2) break;
            tagX -= tw + 2;
            int c = t[1].contains("above") ? Theme.WARN : t[1].equals("l") ? 0xFFFFE87A : Theme.GLOW;
            Draw.rect(tagX, y + 2, tw, Draw.smallHeight() + 2, Theme.alpha(c, 50));
            Draw.small(s, tagX + 2, y + 3 + (Draw.halfText() ? 1 : 0), c);
        }
        int textW = tagX - (x + 22) - 3;
        f.drawString(Draw.fit(SettingsColumn.str(r, "label"), textW), x + 22, y + 1, can ? Theme.INK : Theme.MUTE);
        Draw.small(
            Draw.fit(
                SettingsColumn.str(r, "id") + ":" + SettingsColumn.num(r, "meta"),
                textW * (Draw.halfText() ? 2 : 1)),
            x + 22,
            y + 11,
            Theme.MUTE);
        List<String> tip = new ArrayList<>(Draw.wrap("\u00a7e" + SettingsColumn.str(r, "label"), 220));
        tip.addAll(Draw.wrap(SettingsColumn.str(r, "title"), 220));
        if (!rest.isEmpty()) tip.add("\u00a77" + String.join(" · ", rest));
        tip = NeiLink.hint(tip);
        boolean canGlow = SettingsColumn.num(r, "light") == 0 && !SettingsColumn.bool(r, "glass");
        add("row:" + i, x, Math.max(y, ly), w, Math.min(y + 20, ly + lh) - Math.max(y, ly), () -> {
            JsonObject ref = new JsonObject();
            ref.addProperty("id", SettingsColumn.str(r, "id"));
            ref.addProperty("meta", SettingsColumn.num(r, "meta"));
            ref.add("glow", new JsonPrimitive(glow && canGlow));
            if (chosen != null) chosen.accept(ref);
            else act.choose(part, ref);
        }, tip);
    }

    private List<Object[]> groups() {
        List<Object[]> out = new ArrayList<>();
        out.add(
            new Object[] { "group:-1", I18n.format("baseplanner.pick.all"), group == -1, null,
                (Runnable) () -> group(-1) });
        if (list != null) {
            JsonArray gs = SettingsColumn.arr(list, "groups");
            for (int i = 0; i < gs.size(); i++) {
                int g = i;
                out.add(
                    new Object[] { "group:" + i, gs.get(i)
                        .getAsString(), group == i, null, (Runnable) () -> group(g) });
            }
        }
        return out;
    }

    private void group(int g) {
        group = g;
        limit = 200;
        scroll = 0;
        ask();
    }

    private List<Object[]> filters() {
        List<Object[]> out = new ArrayList<>();
        if (list == null) return out;
        JsonElement st = list.get("on");
        JsonObject state = on != null ? on : st != null && st.isJsonObject() ? st.getAsJsonObject() : null;
        for (JsonElement e : SettingsColumn.arr(list, "filters")) {
            JsonObject fl = e.getAsJsonObject();
            String k = SettingsColumn.str(fl, "key");
            boolean set = state != null && SettingsColumn.bool(state, k);
            out.add(
                new Object[] { "filter:" + k, SettingsColumn.str(fl, "label"), set,
                    Draw.wrap(SettingsColumn.str(fl, "hint"), 220), (Runnable) () -> {
                        JsonObject next = new JsonObject();
                        if (state != null) for (java.util.Map.Entry<String, JsonElement> en : state.entrySet())
                            next.add(en.getKey(), en.getValue());
                        next.addProperty(k, !set);
                        on = next;
                        limit = 200;
                        ask();
                    } });
        }
        return out;
    }

    // a row of chips that wraps: {name, label, pressed, tip, click}
    private int chips(List<Object[]> chips, int x, int y, int w, int mx, int my) {
        FontRenderer f = Draw.font();
        int cx = x;
        for (Object[] c : chips) {
            String l = (String) c[1];
            int cw = f.getStringWidth(l) + 8;
            if (cx + cw > x + w && cx > x) {
                cx = x;
                y += 13;
            }
            boolean on = (Boolean) c[2];
            Draw.rect(cx, y, cw, 11, on ? Theme.GLOW : Theme.argb("btn-face"));
            if (!on && over(cx, y, cw, 11, mx, my)) Draw.rect(cx, y, cw, 11, Theme.argb("btn-hi"));
            f.drawString(l, cx + 4, y + 2, on ? Theme.argb("pri-ink") : Theme.argb("btn-ink"));
            @SuppressWarnings("unchecked")
            List<String> tip = (List<String>) c[3];
            add((String) c[0], cx, y, cw, 11, (Runnable) c[4], tip);
            cx += cw + 2;
        }
        return y + 15;
    }

    private void add(String name, int x, int y, int w, int h, Runnable click, List<String> tip) {
        names.add(name);
        boxes.add(new int[] { x, y, w, h });
        clicks.add(click);
        tips.add(tip);
    }

    private static boolean over(int x, int y, int w, int h, int mx, int my) {
        return mx >= x && my >= y && mx < x + w && my < y + h;
    }

    // ------------------------------------------------------------------------------------------------- input

    void click(int mx, int my) {
        for (int i = boxes.size() - 1; i >= 0; i--) {
            int[] b = boxes.get(i);
            if (over(b[0], b[1], b[2], b[3], mx, my)) {
                if (clicks.get(i) != null) clicks.get(i)
                    .run();
                return;
            }
        }
    }

    void wheel(int d) {
        scroll = Math.max(0, Math.min(Math.max(0, content - lh), scroll - Integer.signum(d) * 30));
    }

    /** Typing goes to the search (or the colour's hex); Esc closes the picker. */
    void key(char c, int code) {
        if (code == Keyboard.KEY_ESCAPE) {
            act.close();
            return;
        }
        if ("colour".equals(mode)) {
            if (code == Keyboard.KEY_BACK && !hex.isEmpty()) hex = hex.substring(0, hex.length() - 1);
            else if (Character.digit(c, 16) >= 0) hex = (hex.length() >= 6 ? "" : hex) + Character.toLowerCase(c);
            else return;
            if (hex.length() == 6) {
                limit = 200;
                scroll = 0;
                ask();
            }
            return;
        }
        if (code == Keyboard.KEY_BACK) {
            if (q.isEmpty()) return;
            q = q.substring(0, q.length() - 1);
        } else if (c >= ' ' && q.length() < 60) q += c;
        else return;
        limit = 200;
        scroll = 0;
        ask();
    }
}
