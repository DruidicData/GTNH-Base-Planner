package com.druidicdata.baseplanner.client;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.resources.I18n;

import org.lwjgl.input.Keyboard;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonPrimitive;

/**
 * A column of settings controls drawn from the planner's settings table (the core's form(): groups of selects,
 * ranges, check boxes, notes and window buttons, with the website's rules already applied), as the website draws
 * its settings column: labels, dropdowns, sliders with number boxes, check boxes, padlocks and notes. Nothing here
 * knows any setting: a new control on the website appears here with the next core. Changes go to {@link Actions}.
 */
final class SettingsColumn {

    interface Actions {

        /** A setting changed from its control; the core applies it as the page does. */
        void set(String key, JsonElement value);

        /** Padlocks pressed: these settings locked, or unlocked when they all are. */
        void lock(List<String> keys);

        /** A window's button pressed (Castle options, Per-floor plans...). */
        void open(String window);

        /** The seed's Shuffle button. */
        void shuffle();

        /**
         * Draws a control the page draws itself (the theme card, the parts list, the materials list...) at X, yy,
         * cw wide, adding its click areas with {@link SettingsColumn#area}; gives the y under it, or -1 when the
         * screen doesn't draw that one (the column then shows a "later" note).
         */
        default int custom(SettingsColumn col, String key, JsonObject item, int X, int yy, int cw, int mx, int my) {
            return -1;
        }
    }

    private static final int SCROLLBAR = 4;
    private static final String[][] DIRS = { { "N", "baseplanner.dir.N" }, { "S", "baseplanner.dir.S" },
        { "W", "baseplanner.dir.W" }, { "E", "baseplanner.dir.E" } };

    private final Actions act;
    int x, y, w, h;
    private int scroll, content, end;
    private final Set<String> collapsed = new HashSet<>(), seen = new HashSet<>();

    // what the player is doing: dragging a slider, typing in a number box, choosing from a dropdown
    private String dragKey, editKey, openKey;
    private int dragValue, dragTrackX, dragTrackW, dragMin, dragMax, openScroll;
    private String editText = "";
    private int editMax = 40;
    private JsonArray openOptions;
    private String openValue;
    private int openX, openY, openW;
    // a dropdown or text box of the screen's own (a room's floor design, its name): what a choice does
    private java.util.function.Consumer<String> openPick, editCommit;

    // patterns drawn by hand (16 by 16 letters, one for each pixel's ink), one for each detail that can show one: the
    // ink picked, and the grid the mouse draws on
    private String ink = "1";
    private final Map<String, Grid> grids = new HashMap<>();
    private Grid at;
    private boolean drawing, erasing, mirror = true;

    /** One pattern's grid: the drawing while the mouse draws and until the setting has it. */
    private static final class Grid {

        final String key;
        String drawn, over; // over: the setting's before that
        final Set<String> sent = new HashSet<>(); // sent to the setting, and not all there yet
        int x, y, cell;

        Grid(String key) {
            this.key = key;
        }
    }

    private final List<Hit> hits = new ArrayList<>();
    private String naming;
    private List<String> tip = new ArrayList<>();

    private static final class Hit {

        final int x, y, w, h;
        final Runnable click;
        List<String> tip;
        String edit; // the number box's setting, for a number box
        String name; // what it is, for the autotest

        Hit(int x, int y, int w, int h, Runnable click, List<String> tip) {
            this.x = x;
            this.y = y;
            this.w = w;
            this.h = h;
            this.click = click;
            this.tip = tip;
        }

        boolean over(int mx, int my) {
            return mx >= x && my >= y && mx < x + w && my < y + h;
        }
    }

    SettingsColumn(Actions act) {
        this.act = act;
    }

    void place(int x, int y, int w, int h) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        scroll = Math.max(0, Math.min(scroll, content - h));
    }

    /**
     * A frame begins. Only a column drawn in the last frame takes the mouse and keys: the screen draws it for the
     * settings sections, not for Export or About, and its hit boxes are those of the last section it drew.
     */
    void begin() {
        if (!shown) {
            closeAll();
            hits.clear();
            tip = new ArrayList<>();
        }
        shown = false;
    }

    private boolean shown;

    /** Whether it is scrolled past its last line, onto nothing (for the autotest). */
    boolean pastEnd() {
        return scroll > 0 && end < y + h - 8;
    }

    void toEnd() {
        scroll = 1 << 24;
    }

    void toTop() {
        scroll = 0;
        closeAll();
    }

    /** Whether the player is typing in a number box (the screen then sends it the keys). */
    boolean typing() {
        return shown && editKey != null;
    }

    /** The lines to show under the mouse, after everything is drawn. */
    List<String> tooltip() {
        return shown ? tip : new ArrayList<>();
    }

    // ------------------------------------------------------------------------------------------------- drawing

    /** Draws the groups (a form panel's, or search results) and keeps the hit boxes for the mouse. */
    void draw(JsonArray groups, JsonObject settings, int mx, int my) {
        shown = true;
        hits.clear();
        tip = new ArrayList<>();
        int cw = w - 10 - SCROLLBAR, X = x + 5;
        int yy = y + 3 - scroll, top = yy;
        // notes that fold into an "i" beside the control they explain
        Map<String, String> notes = new HashMap<>();
        for (JsonElement g : groups) for (JsonElement e : arr(g, "items")) {
            JsonObject i = e.getAsJsonObject();
            if (is(i, "type", "hint") && bool(i, "fold")
                && !bool(i, "hidden")
                && has(i, "for")
                && !str(i, "text").isEmpty()) notes.put(str(i, "for"), str(i, "text"));
        }
        Draw.clip(x, y, w, h);
        boolean first = true;
        for (JsonElement ge : groups) {
            JsonObject g = ge.getAsJsonObject();
            if (bool(g, "hidden")) continue;
            if (!first) {
                Draw.rect(x + 4, yy, w - 8 - SCROLLBAR, 1, Theme.RULE);
                yy += 4;
            }
            first = false;
            yy = groupHeader(g, X, yy, cw, mx, my);
            if (collapsed.contains(str(g, "label"))) continue;
            for (JsonElement e : arr(g, "items")) {
                JsonObject i = e.getAsJsonObject();
                if (bool(i, "hidden")) continue;
                yy = item(i, settings, notes, X, yy, cw, mx, my);
            }
            yy += 2;
        }
        Draw.unclip();
        content = yy - top + 6; // (top is already moved up by the scroll)
        end = yy;
        scroll = Math.max(0, Math.min(scroll, content - h)); // the list may have become shorter
        if (content > h) {
            int bar = Math.max(16, h * h / content), by = y + (h - bar) * scroll / Math.max(1, content - h);
            Draw.rect(x + w - SCROLLBAR, y, 2, h, Theme.RULE);
            Draw.rect(x + w - SCROLLBAR, by, 2, bar, Theme.MUTE);
        }
        if (openKey != null) drawPopup(mx, my);
        else for (Hit hit : hits)
            if (hit.tip != null && !hit.tip.isEmpty() && hit.over(mx, my) && inside(mx, my)) tip = hit.tip;
    }

    private int groupHeader(JsonObject g, int X, int yy, int cw, int mx, int my) {
        String label = str(g, "label");
        if (label.isEmpty()) return yy;
        if (bool(g, "shut") && seen.add(label)) collapsed.add(label); // closed until opened
        boolean shut = collapsed.contains(label), ctx = bool(g, "ctx");
        int c = ctx ? Theme.GLOW : Theme.MUTE, hh = Draw.smallHeight() + 5;
        if (ctx) Draw.rect(X - 2, yy - 1, 3, hh - 1, Theme.GLOW);
        Draw.rect(X + (ctx ? 3 : 0), yy + 2, 3, 3, c);
        Draw.small(label, X + (ctx ? 9 : 6), yy + 1, c);
        Draw.rect(X + cw - 6, yy + 3, 5, 1, c);
        if (shut) Draw.rect(X + cw - 4, yy + 1, 1, 5, c);
        naming = "group:" + label;
        hit(X, yy - 1, cw, hh, () -> { if (!collapsed.remove(label)) collapsed.add(label); }, null);
        return yy + hh;
    }

    /** Draws one control; notes are those that fold into an "i", by setting. Gives the y under it. */
    int item(JsonObject i, JsonObject s, Map<String, String> notes, int X, int yy, int cw, int mx, int my) {
        String type = str(i, "type"), key = str(i, "key");
        FontRenderer f = Draw.font();
        List<String> help = help(i, notes.get(key));
        switch (type) {
            case "select": {
                yy = label(i, str(i, "label"), help, X, yy, cw);
                JsonArray opts = arr(i, "options");
                String value = str(i, "value"), shown = value;
                for (JsonElement o : opts) if (o.getAsJsonArray()
                    .get(0)
                    .getAsString()
                    .equals(value))
                    shown = o.getAsJsonArray()
                        .get(1)
                        .getAsString();
                boolean open = key.equals(openKey);
                Draw.sunk(X, yy, cw, 13);
                f.drawStringWithShadow(Draw.fit(shown, cw - 16), X + 4, yy + 3, Theme.INK);
                Draw.caret(X + cw - 9, yy + 5, Theme.INK);
                if (open) Draw.rect(X, yy, cw, 1, Theme.GLOW);
                final int py = yy;
                naming = "select:" + key;
                hit(X, yy, cw, 13, () -> openPopup(key, opts, value, X, py + 13, cw), null);
                return yy + 17;
            }
            case "range": {
                yy = label(i, str(i, "label"), help, X, yy, cw);
                int min = num(i, "min"), max = num(i, "max");
                JsonArray sl = arr(i, "slider");
                int smin = sl.size() == 2 ? sl.get(0)
                    .getAsInt() : min, smax = sl.size() == 2
                        ? sl.get(1)
                            .getAsInt()
                        : max;
                int value = key.equals(dragKey) ? dragValue : num(i, "value");
                int numW = Math.max(20, f.getStringWidth(String.valueOf(max)) + 8), tw = cw - numW - 4;
                int k = smax > smin
                    ? Math.round((tw - 5) * (float) (Math.max(smin, Math.min(smax, value)) - smin) / (smax - smin))
                    : 0;
                Draw.rect(X, yy + 4, tw, 2, Theme.RULE);
                Draw.rect(X, yy + 4, k + 2, 2, Theme.GLOW);
                Draw.rect(X + k, yy + 1, 5, 8, 0xFF000000);
                Draw.rect(X + k + 1, yy + 2, 3, 6, Theme.GLOW);
                numberBox(key, String.valueOf(value), X + tw + 4, yy - 1, numW);
                final int fmin = smin, fmax = smax;
                naming = "range:" + key;
                hit(X - 2, yy - 1, tw + 4, 12, () -> {
                    dragKey = key;
                    dragTrackX = X;
                    dragTrackW = tw - 5;
                    dragMin = fmin;
                    dragMax = fmax;
                    dragValue = value;
                    drag(mx);
                }, null);
                return yy + 14;
            }
            case "text": {
                yy = label(i, str(i, "label"), help, X, yy, cw);
                String value = str(i, "value");
                boolean blank = value.isEmpty() && !key.equals(editKey);
                int end = textBox(key, value, X, yy, cw, v -> act.set(key, new JsonPrimitive(v)));
                if (blank) f.drawString(Draw.fit(str(i, "placeholder"), cw - 8), X + 4, yy + 3, Theme.MUTE);
                if (key.equals(editKey) && has(i, "max")) editMax = num(i, "max");
                return has(i, "drawing") ? drawingGrid(i, key, X, end + 4, cw, mx, my) : end + 4;
            }
            case "check": {
                boolean on = bool(i, "value"), off = bool(i, "off");
                Draw.checkBox(X, yy, on);
                String label = str(i, "label");
                List<String> lines = Draw.wrap(label, cw - 13 - 10 - (help.isEmpty() ? 0 : 11)); // room for the padlock
                                                                                                 // and the "i"
                for (int n = 0; n < lines.size(); n++)
                    f.drawString(lines.get(n), X + 13, yy + 1 + n * 10, off ? Theme.MUTE : Theme.INK);
                if (!help.isEmpty()) Draw
                    .info(X + 13 + f.getStringWidth(lines.get(lines.size() - 1)) + 3, yy + 1 + (lines.size() - 1) * 10);
                if (has(i, "lock")) padlock(i, X + cw - 6, yy + 1);
                if (off) Draw.rect(X, yy, 9, 9, Theme.alpha(Theme.PANEL, 150));
                int rh = Math.max(14, lines.size() * 10 + 4);
                naming = "check:" + key;
                hit(
                    X,
                    yy - 1,
                    cw - 10,
                    rh - 2,
                    off ? null : () -> act.set(key, new JsonPrimitive(!on)),
                    off ? lines(I18n.format("baseplanner.form.off")) : help);
                return yy + rh;
            }
            case "hint": {
                if (bool(i, "fold") && has(i, "for")) return yy; // shown under the control's "i"
                String text = str(i, "text");
                if (text.isEmpty()) return yy;
                for (String l : Draw.wrap(text, cw)) {
                    f.drawString(l, X, yy, Theme.MUTE);
                    yy += 10;
                }
                return yy + 3;
            }
            case "more": {
                boolean over = mx >= X && my >= yy && mx < X + cw && my < yy + 23 && inside(mx, my);
                Draw.plate(X, yy, cw, 23, false, over);
                f.drawStringWithShadow(str(i, "label"), X + 6, yy + 4, Theme.argb("btn-ink"));
                Draw.small(Draw.fit(str(i, "sub"), (cw - 12) * (Draw.halfText() ? 2 : 1)), X + 6, yy + 14, Theme.MUTE);
                f.drawString(">", X + cw - 10, yy + 8, Theme.GLOW);
                String win = str(i, "win");
                naming = "more:" + win;
                hit(X, yy, cw, 23, () -> act.open(win), null);
                return yy + 27;
            }
            case "custom":
                return custom(i, s, help, X, yy, cw, mx, my);
            default:
                return yy;
        }
    }

    /** The grid a pattern is drawn on, as the page's: its inks, Erase, Mirror and Clear, and four blocks of it. */
    private int drawingGrid(JsonObject i, String key, int X, int yy, int cw, int mx, int my) {
        String saved = str(i, "drawing");
        Grid g = grids.computeIfAbsent(key, Grid::new);
        if (g.drawn == null || !(drawing && g == at) && (saved.equals(g.drawn) || !g.sent.contains(saved))
            && (saved.equals(g.drawn) || g.sent.isEmpty() || !saved.equals(g.over))) {
            g.drawn = g.over = saved;
            g.sent.clear();
        }
        String drawn = g.drawn;
        if (drawn.length() != 256) return yy;
        JsonArray inks = arr(i, "inks");
        Map<Character, Integer> colours = new HashMap<>();
        Set<Character> glowing = new HashSet<>();
        String inkName = "";
        for (JsonElement e : inks) {
            JsonObject q = e.getAsJsonObject();
            char c = str(q, "ink").charAt(0);
            String hex = str(q, "color");
            colours.put(c, hex.isEmpty() ? 0xFFA9ADB0 : 0xFF000000 | Integer.parseInt(hex, 16));
            if (bool(q, "glow")) glowing.add(c);
            if (ink.equals(str(q, "ink"))) inkName = str(q, "name");
        }
        // (small enough for its colours to be in view under it)
        int cell = Math.max(5, Math.min(9, Math.min(cw - 56, h - 105) / 16)), size = 16 * cell, sx = X + size + 6,
            sw = X + cw - sx;
        g.x = X;
        g.y = yy;
        g.cell = cell;
        Draw.rect(X - 1, yy - 1, size + 2, size + 2, 0xFF000000);
        Draw.rect(sx - 1, yy - 1, 34, 34, 0xFF000000);
        Draw.quads();
        for (int p = 0; p < 256; p++) {
            int px = p & 15, py = p >> 4, c = colours.getOrDefault(drawn.charAt(p), 0xFFA9ADB0);
            Draw.quad(X + px * cell, yy + py * cell, X + (px + 1) * cell, yy + (py + 1) * cell, c);
            for (int k = 0; k < 4; k++) {
                int ox = sx + 16 * (k & 1) + px, oy = yy + 16 * (k >> 1) + py;
                Draw.quad(ox, oy, ox + 1, oy + 1, c);
            }
            if (glowing.contains(drawn.charAt(p))) {
                int gx = X + px * cell + cell / 2, gy = yy + py * cell + cell / 2;
                Draw.quad(gx, gy, gx + 1, gy + 1, 0xFFFFFFFF);
            }
        }
        Draw.quadsEnd();
        for (int k = 1; k < 16; k++) {
            int c = k == 8 ? 0xA0000000 : 0x38000000;
            Draw.rect(X + k * cell, yy, 1, size, c);
            Draw.rect(X, yy + k * cell, size, 1, c);
        }
        naming = "draw:" + key;
        hit(X, yy, size, size, () -> {
            at = g;
            drawing = true;
            drawAt(clickX, clickY);
        }, null);
        int by = yy + 38;
        for (JsonElement e : inks) {
            JsonObject q = e.getAsJsonObject();
            if ("0".equals(str(q, "ink"))) by = inkButton(q, sx, by, sw, mx, my) + 2;
        }
        by = drawButton("draw:mirror", "baseplanner.draw.mirror", mirror, sx, by, sw, mx, my, () -> mirror = !mirror);
        drawButton("draw:clear", "baseplanner.draw.clear", false, sx, by, sw, mx, my, () -> {
            g.drawn = new String(new char[256]).replace('\0', '0');
            sendDrawn(g);
        });
        yy += size + 5;
        for (JsonElement e : inks) {
            JsonObject q = e.getAsJsonObject();
            String k = str(q, "ink");
            if ("1".equals(k)) inkButton(q, X, yy, cw / 2 - 1, mx, my);
            if ("2".equals(k)) inkButton(q, X + cw / 2 + 1, yy, cw - cw / 2 - 1, mx, my);
        }
        yy += 16;
        for (int glow = 0; glow < 2; glow++) {
            Draw.small(
                I18n.format(glow == 1 ? "baseplanner.draw.glowing" : "baseplanner.draw.plain"),
                X,
                yy,
                Theme.MUTE);
            yy += Draw.smallHeight() + 2;
            int px = X;
            for (JsonElement e : inks) {
                JsonObject q = e.getAsJsonObject();
                String k = str(q, "ink");
                if ("012".contains(k) || bool(q, "glow") != (glow == 1)) continue;
                if (px + 11 > X + cw) {
                    px = X;
                    yy += 13;
                }
                if (k.equals(ink)) Draw.rect(px - 1, yy - 1, 13, 13, Theme.GLOW);
                Draw.rect(px, yy, 11, 11, 0xFF000000);
                int c = colours.get(k.charAt(0));
                Draw.rect(px + 1, yy + 1, 9, 9, c);
                if (glow == 1) Draw.rect(px + 4, yy + 4, 3, 3, 0xFFFFFFFF);
                naming = "ink:" + k;
                hit(px, yy, 11, 11, () -> ink = k, lines(str(q, "name")));
                px += 13;
            }
            yy += 15;
        }
        Draw.font()
            .drawString(Draw.fit(I18n.format("baseplanner.draw.with", inkName), cw), X, yy, Theme.INK);
        return yy + 14;
    }

    private int inkButton(JsonObject q, int bx, int by, int bw, int mx, int my) {
        String k = str(q, "ink"), hint = str(q, "hint");
        boolean over = mx >= bx && my >= by && mx < bx + bw && my < by + 13 && inside(mx, my);
        Draw.button(bx, by, bw, 13, Draw.fit(str(q, "name"), bw - 4), k.equals(ink), over, true);
        naming = "ink:" + k;
        hit(bx, by, bw, 13, () -> ink = k, withTitle(str(q, "name"), hint.isEmpty() ? new ArrayList<>() : lines(hint)));
        return by + 13;
    }

    private int drawButton(String name, String label, boolean on, int bx, int by, int bw, int mx, int my,
        Runnable click) {
        boolean over = mx >= bx && my >= by && mx < bx + bw && my < by + 13 && inside(mx, my);
        Draw.button(bx, by, bw, 13, Draw.fit(I18n.format(label), bw - 4), on, over, true);
        naming = name;
        hit(bx, by, bw, 13, click, lines(I18n.format(label + ".tip")));
        return by + 15;
    }

    private void sendDrawn(Grid g) {
        if (g.drawn.equals(g.over) && g.sent.isEmpty()) return;
        g.sent.add(g.drawn);
        act.set(g.key, new JsonPrimitive(g.drawn));
    }

    // the pixel under the mouse, and its mirror image, in the ink picked
    private void drawAt(int mx, int my) {
        int px = Math.floorDiv(mx - at.x, at.cell), py = Math.floorDiv(my - at.y, at.cell);
        if (px < 0 || py < 0 || px > 15 || py > 15) return;
        char[] d = at.drawn.toCharArray();
        char c = erasing ? '0' : ink.charAt(0);
        d[px + 16 * py] = c;
        if (mirror) d[15 - px + 16 * py] = c;
        at.drawn = new String(d);
    }

    private int custom(JsonObject i, JsonObject s, List<String> help, int X, int yy, int cw, int mx, int my) {
        FontRenderer f = Draw.font();
        String key = str(i, "key");
        int drawn = act.custom(this, key, i, X, yy, cw, mx, my);
        if (drawn >= 0) return drawn;
        switch (key) {
            case "entrances": {
                yy = label(i, I18n.format("baseplanner.form.entrances"), help, X, yy, cw);
                List<String> on = new ArrayList<>();
                for (JsonElement e : arr(i, "value")) on.add(e.getAsString());
                int cx = X;
                for (String[] d : DIRS) {
                    boolean has = on.contains(d[0]);
                    String name = I18n.format(d[1]);
                    Draw.checkBox(cx, yy, has);
                    f.drawString(name, cx + 12, yy + 1, Theme.INK);
                    int ww = f.getStringWidth(name) + 18;
                    hit(cx, yy - 1, ww - 4, 11, () -> {
                        JsonArray next = new JsonArray();
                        for (String[] dd : DIRS)
                            if (dd[0].equals(d[0]) ? !has : on.contains(dd[0])) next.add(new JsonPrimitive(dd[0]));
                        act.set("entrances", next);
                    }, null);
                    cx += ww;
                }
                return yy + 14;
            }
            case "seed": {
                yy = label(i, I18n.format("baseplanner.form.seed"), help, X, yy, cw);
                numberBox("seed", String.valueOf(num(i, "value")), X, yy - 1, 44);
                String sh = I18n.format("baseplanner.form.shuffle");
                int bw = f.getStringWidth(sh) + 10;
                Draw.button(X + 48, yy - 2, bw, 14, sh, false, false, true);
                hit(X + 48, yy - 2, bw, 14, act::shuffle, null);
                return yy + 16;
            }
            default:
                return note(I18n.format("baseplanner.form.later." + key), X, yy, cw);
        }
    }

    // a note for a part of the page that comes in a later version
    private int note(String text, int X, int yy, int cw) {
        for (String l : Draw.wrap(text, cw)) {
            Draw.font()
                .drawString(l, X, yy, Theme.MUTE);
            yy += 10;
        }
        return yy + 4;
    }

    // a setting's label, with its "i" when it has help, and its padlock on the right
    private int label(JsonObject i, String text, List<String> help, int X, int yy, int cw) {
        FontRenderer f = Draw.font();
        String t = Draw.fit(text, cw - (help.isEmpty() ? 12 : 22));
        f.drawString(t, X, yy, Theme.MUTE);
        int tw = f.getStringWidth(t);
        if (!help.isEmpty()) Draw.info(X + tw + 3, yy);
        if (has(i, "lock")) padlock(i, X + cw - 6, yy);
        hit(
            X,
            yy - 1,
            tw + (help.isEmpty() ? 0 : 11),
            10,
            null,
            help.isEmpty() && t.equals(text) ? null : withTitle(text, help));
        return yy + 11;
    }

    private void padlock(JsonObject i, int px, int py) {
        String lock = str(i, "lock");
        Draw.padlock(px, py, bool(i, "locked") ? "all" : "off");
        List<String> keys = new ArrayList<>();
        keys.add(lock);
        naming = "lock:" + lock;
        hit(
            px - 2,
            py - 2,
            9,
            11,
            () -> act.lock(keys),
            lines(I18n.format(bool(i, "locked") ? "baseplanner.form.unlock" : "baseplanner.form.lock")));
    }

    private void numberBox(String key, String value, int bx, int by, int bw) {
        FontRenderer f = Draw.font();
        boolean editing = key.equals(editKey);
        Draw.sunk(bx, by, bw, 12);
        if (editing) Draw.rect(bx, by, bw, 1, Theme.GLOW);
        String t = editing ? editText + ((System.currentTimeMillis() / 400) % 2 == 0 ? "_" : " ") : value;
        f.drawStringWithShadow(t, bx + bw - 3 - f.getStringWidth(editing ? editText + "_" : t), by + 2, Theme.NUM);
        naming = "box:" + key;
        hit(bx, by, bw, 12, () -> {
            editKey = key;
            editText = value;
            editCommit = null;
        }, null);
        if (!hits.isEmpty() && hits.get(hits.size() - 1).y == by) hits.get(hits.size() - 1).edit = key;
    }

    // ------------------------------------------------------------------------------------------------- dropdowns

    private void openPopup(String key, JsonArray opts, String value, int px, int py, int pw) {
        openPick = null;
        openKey = key;
        openOptions = opts;
        openValue = value;
        openX = px;
        openY = py;
        openW = pw;
        openScroll = 0;
        for (int n = 0; n < opts.size(); n++) if (opts.get(n)
            .getAsJsonArray()
            .get(0)
            .getAsString()
            .equals(value)) openScroll = Math.max(0, n - 3);
    }

    private int[] popupBox() {
        int screenH = net.minecraft.client.Minecraft.getMinecraft().currentScreen.height;
        int n = openOptions.size(), rows = Math.min(n, Math.max(4, (screenH - 8) / 11 - 1));
        int ph = rows * 11 + 1, py = openY;
        if (py + ph + 2 > screenH) py = Math.max(2, openY - 13 - ph);
        openScroll = Math.max(0, Math.min(openScroll, n - rows));
        return new int[] { openX, py, openW, ph, rows };
    }

    private void drawPopup(int mx, int my) {
        int[] b = popupBox();
        org.lwjgl.opengl.GL11.glPushMatrix();
        org.lwjgl.opengl.GL11.glTranslatef(0, 0, 300);
        Draw.rect(b[0] - 1, b[1] - 1, b[2] + 2, b[3] + 2, 0xFF000000);
        Draw.rect(b[0], b[1], b[2], b[3], Theme.WELL);
        FontRenderer f = Draw.font();
        for (int r = 0; r < b[4]; r++) {
            JsonArray o = openOptions.get(openScroll + r)
                .getAsJsonArray();
            int ry = b[1] + r * 11;
            boolean sel = o.get(0)
                .getAsString()
                .equals(openValue), hov = mx >= b[0] && mx < b[0] + b[2] && my >= ry && my < ry + 11;
            if (sel) Draw.rect(b[0], ry, b[2], 11, Theme.GLOW);
            else if (hov) Draw.rect(b[0], ry, b[2], 11, Theme.HI);
            String t = Draw.fit(
                o.get(1)
                    .getAsString(),
                b[2] - 8);
            if (sel) f.drawString(t, b[0] + 4, ry + 2, Theme.argb("pri-ink"));
            else f.drawStringWithShadow(t, b[0] + 4, ry + 2, Theme.INK);
            if (hov) {
                String full = o.get(1)
                    .getAsString();
                if (!t.equals(full)) tip = Draw.wrap(full, 200);
            }
        }
        if (openOptions.size() > b[4]) {
            int bar = Math.max(8, b[3] * b[4] / openOptions.size()),
                by = b[1] + (b[3] - bar) * openScroll / Math.max(1, openOptions.size() - b[4]);
            Draw.rect(b[0] + b[2] - 2, by, 2, bar, Theme.MUTE);
        }
        org.lwjgl.opengl.GL11.glPopMatrix();
    }

    // ------------------------------------------------------------------------------------------------- input

    /** Where the press being handled is, for an area that is more than a button. */
    int clickX, clickY;

    /** A mouse press; true when the column used it. */
    boolean click(int mx, int my, int button) {
        if (!shown) return false;
        clickX = mx;
        clickY = my;
        // the right button erases on a drawing's grid
        if (button == 1 && openKey == null && inside(mx, my))
            for (Hit hit : hits) if (hit.name != null && hit.name.startsWith("draw:")
                && grids.containsKey(hit.name.substring(5))
                && hit.over(mx, my)) {
                    commitEdit();
                    erasing = true;
                    hit.click.run();
                    return true;
                }
        if (button != 0) return false;
        if (openKey != null) {
            int[] b = popupBox();
            if (mx >= b[0] && mx < b[0] + b[2] && my >= b[1] && my < b[1] + b[3]) {
                int r = (my - b[1]) / 11;
                if (r < b[4]) {
                    String v = openOptions.get(openScroll + r)
                        .getAsJsonArray()
                        .get(0)
                        .getAsString();
                    if (openPick != null) openPick.accept(v);
                    else act.set(openKey, new JsonPrimitive(v));
                }
            }
            openKey = null;
            return true;
        }
        if (!inside(mx, my)) {
            commitEdit();
            return false;
        }
        for (Hit hit : hits) if (hit.click != null && hit.over(mx, my)) {
            if (hit.edit != null && hit.edit.equals(editKey)) return true; // already typing here
            commitEdit();
            hit.click.run();
            return true;
        }
        commitEdit();
        return true;
    }

    void dragTo(int mx, int my) {
        if (drawing) drawAt(mx, my);
        if (dragKey != null) drag(mx);
    }

    private void drag(int mx) {
        float t = dragTrackW <= 0 ? 0 : (mx - 2 - dragTrackX) / (float) dragTrackW;
        dragValue = dragMin + Math.round(Math.max(0, Math.min(1, t)) * (dragMax - dragMin));
    }

    void release() {
        if (drawing) {
            drawing = erasing = false;
            sendDrawn(at);
        }
        if (dragKey == null) return;
        String k = dragKey;
        dragKey = null;
        act.set(k, new JsonPrimitive(dragValue));
    }

    /** The mouse wheel; true when the column used it. */
    boolean wheel(int mx, int my, int d) {
        if (!shown) return false;
        if (openKey != null) {
            openScroll -= Integer.signum(d);
            return true;
        }
        if (!inside(mx, my)) return false;
        scroll = Math.max(0, Math.min(Math.max(0, content - h), scroll - Integer.signum(d) * 22));
        return true;
    }

    /** A key; true when the column used it (typing in a number box, or Escape closing a dropdown). */
    boolean key(char c, int code) {
        if (!shown) return false;
        if (openKey != null && code == Keyboard.KEY_ESCAPE) {
            openKey = null;
            return true;
        }
        if (editKey == null) return false;
        if (code == Keyboard.KEY_ESCAPE) editKey = null;
        else if (code == Keyboard.KEY_RETURN || code == Keyboard.KEY_NUMPADENTER || code == Keyboard.KEY_TAB)
            commitEdit();
        else if (code == Keyboard.KEY_BACK) {
            if (!editText.isEmpty()) editText = editText.substring(0, editText.length() - 1);
        } else if (editCommit != null && c == 22) { // Ctrl+V
            String t = net.minecraft.client.gui.GuiScreen.getClipboardString()
                .replaceAll("\\p{Cntrl}", "");
            // (a pattern's code takes the place of the one there)
            t = grids.containsKey(editKey) ? t.trim() : editText + t;
            editText = t.substring(0, Math.min(t.length(), editMax));
        } else if (editCommit != null && c == 3) { // Ctrl+C
            net.minecraft.client.gui.GuiScreen.setClipboardString(editText);
        } else if (editCommit != null ? c >= ' ' && c != '\u007f' && editText.length() < editMax
            : (Character.isDigit(c) || c == '-') && editText.length() < 6) editText += c;
        return true;
    }

    void closeAll() {
        drawing = erasing = false;
        openKey = null;
        dragKey = null;
        editKey = null;
    }

    private void commitEdit() {
        if (editKey == null) return;
        String k = editKey;
        editKey = null;
        if (editCommit != null) editCommit.accept(editText);
        else act.set(k, new JsonPrimitive(editText));
    }

    /**
     * A dropdown of the screen's own ({value, label} options): drawn as the column's, choosing calls pick. name
     * is unique to it (the autotest finds it as "select:" + name).
     */
    int dropdown(String name, JsonArray opts, String value, int X, int yy, int cw,
        java.util.function.Consumer<String> pick) {
        return dropdown(name, opts, value, X, yy, cw, X, cw, pick);
    }

    /** As above, with its list at listX, listW wide (for a narrow dropdown of long choices). */
    int dropdown(String name, JsonArray opts, String value, int X, int yy, int cw, int listX, int listW,
        java.util.function.Consumer<String> pick) {
        FontRenderer f = Draw.font();
        String shown = value;
        for (JsonElement o : opts) if (o.getAsJsonArray()
            .get(0)
            .getAsString()
            .equals(value))
            shown = o.getAsJsonArray()
                .get(1)
                .getAsString();
        Draw.sunk(X, yy, cw, 13);
        f.drawStringWithShadow(Draw.fit(shown, cw - 16), X + 4, yy + 3, Theme.INK);
        Draw.caret(X + cw - 9, yy + 5, Theme.INK);
        if (name.equals(openKey)) Draw.rect(X, yy, cw, 1, Theme.GLOW);
        naming = "select:" + name;
        hit(X, yy, cw, 13, () -> {
            openPopup(name, opts, value, listX, yy + 13, listW);
            openPick = pick;
        }, null);
        return yy + 13;
    }

    /** A text box of the screen's own: click to type, Enter (or a click elsewhere) calls commit, Esc cancels. */
    int textBox(String name, String value, int X, int yy, int cw, java.util.function.Consumer<String> commit) {
        FontRenderer f = Draw.font();
        boolean editing = name.equals(editKey);
        Draw.sunk(X, yy, cw, 13);
        if (editing) Draw.rect(X, yy, cw, 1, Theme.GLOW);
        String t = editing ? editText + (System.currentTimeMillis() / 400 % 2 == 0 ? "_" : "") : value;
        f.drawString(Draw.fit(t, cw - 8), X + 4, yy + 3, Theme.INK);
        naming = "text:" + name;
        hit(X, yy, cw, 13, () -> {
            editKey = name;
            editText = value;
            editMax = 40;
            editCommit = commit;
        }, null);
        if (!hits.isEmpty() && hits.get(hits.size() - 1).y == yy) hits.get(hits.size() - 1).edit = name;
        return yy + 13;
    }

    /**
     * A box for a whole number of blocks: empty shows what in grey (the size as it is). Leaving it empty again, or 0,
     * commits 0; text that isn't a number changes nothing.
     */
    void sizeBox(String name, String value, String what, int X, int yy, int bw, java.util.function.IntConsumer commit,
        List<String> tipLines) {
        textBox(name, value, X, yy, bw, v -> {
            String n = v.trim();
            if (n.equals(value) || !n.matches("\\d{0,6}")) return;
            commit.accept(n.isEmpty() ? 0 : Integer.parseInt(n));
        });
        if (value.isEmpty() && !name.equals(editKey)) Draw.font()
            .drawString(Draw.fit(what, bw - 8), X + 4, yy + 3, Theme.MUTE);
        if (!hits.isEmpty() && name.equals(hits.get(hits.size() - 1).edit)) hits.get(hits.size() - 1).tip = tipLines;
    }

    boolean inside(int mx, int my) {
        return mx >= x && my >= y && mx < x + w && my < y + h;
    }

    /** A click area (and tooltip) for a control the screen draws; name is for the autotest's {@link #where}. */
    void area(String name, int hx, int hy, int hw, int hh, Runnable click, List<String> tipLines) {
        naming = name;
        hit(hx, hy, hw, hh, click, tipLines);
    }

    /** A setting's label, with its "i" and padlock, as the column draws them; gives the y under it. */
    int labelFor(JsonObject i, String text, int X, int yy, int cw) {
        return label(i, text, help(i, null), X, yy, cw);
    }

    private void hit(int hx, int hy, int hw, int hh, Runnable click, List<String> tipLines) {
        String name = naming;
        naming = null;
        if (hy + hh < y || hy > y + h) return; // scrolled out of sight
        Hit hit = new Hit(hx, hy, hw, hh, click, tipLines);
        hit.name = name;
        hits.add(hit);
    }

    /** Opens a group that starts closed (for the autotest). */
    void expand(String label) {
        seen.add(label);
        collapsed.remove(label);
    }

    /** Where a control was drawn, as {x, y, w, h}, or null (for the autotest: "select:style", "box:width"...). */
    int[] where(String name) {
        for (Hit hit : hits) if (name.equals(hit.name)) return new int[] { hit.x, hit.y, hit.w, hit.h };
        return null;
    }

    /** What is typed so far in a text box of the screen's own, or null when it isn't being typed in. */
    String editing(String name) {
        return name.equals(editKey) ? editText : null;
    }

    /** The open dropdown's list, as {x, y, w, h, rows}, or null. */
    int[] dropdown() {
        return openKey == null ? null : popupBox();
    }

    // ------------------------------------------------------------------------------------------------- JSON

    private static List<String> help(JsonObject i, String note) {
        List<String> out = new ArrayList<>();
        if (has(i, "help")) out.addAll(Draw.wrap(str(i, "help"), 220));
        if (note != null) {
            if (!out.isEmpty()) out.add("");
            out.addAll(Draw.wrap(note, 220));
        }
        return out;
    }

    private static List<String> withTitle(String title, List<String> help) {
        List<String> out = new ArrayList<>(Draw.wrap(title, 220));
        if (!help.isEmpty()) {
            for (int n = 0; n < out.size(); n++) out.set(n, "\u00a7e" + out.get(n));
            out.addAll(help);
        }
        return out;
    }

    private static List<String> lines(String s) {
        return Draw.wrap(s, 220);
    }

    static JsonArray arr(JsonElement o, String key) {
        JsonElement e = o.getAsJsonObject()
            .get(key);
        return e != null && e.isJsonArray() ? e.getAsJsonArray() : new JsonArray();
    }

    static String str(JsonObject o, String key) {
        JsonElement e = o == null ? null : o.get(key);
        return e == null || e.isJsonNull() ? "" : e.isJsonPrimitive() ? e.getAsString() : e.toString();
    }

    static boolean bool(JsonObject o, String key) {
        JsonElement e = o.get(key);
        return e != null && e.isJsonPrimitive() && e.getAsBoolean();
    }

    static boolean has(JsonObject o, String key) {
        JsonElement e = o.get(key);
        return e != null && !e.isJsonNull();
    }

    static boolean is(JsonObject o, String key, String value) {
        return value.equals(str(o, key));
    }

    static int num(JsonObject o, String key) {
        try {
            return (int) Math.round(Double.parseDouble(str(o, key)));
        } catch (NumberFormatException e) {
            return 0;
        }
    }
}
