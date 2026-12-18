package com.druidicdata.baseplanner.client;

import java.util.ArrayList;
import java.util.List;

import net.minecraft.client.gui.FontRenderer;

import org.lwjgl.input.Keyboard;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

/**
 * A window over the planner screen, as the page's dialogs: a title band with a close button, a body that scrolls,
 * and a row of buttons at the foot. The gradient maker and the palette generator are drawn on it; each keeps what
 * is being edited as the core last gave it, and sends each change back to the core.
 */
abstract class Overlay {

    /** What the windows ask of the screen. */
    interface Actions {

        /** A change to what is being edited (the core's gradient() or palette() op). */
        void change(Overlay win, JsonObject op);

        /** Opens the block picker; the block chosen goes into op as ref, and op is sent as a change. */
        void pick(Overlay win, String title, JsonObject current, JsonObject op, JsonObject on);

        void apply(Overlay win);

        /** The gradient's Remove gradient. */
        void remove(Overlay win);

        void close();
    }

    protected final Actions act;
    private final List<int[]> boxes = new ArrayList<>();
    private final List<Runnable> clicks = new ArrayList<>();
    private final List<String> names = new ArrayList<>();
    private final List<List<String>> tips = new ArrayList<>();
    private List<String> tip = new ArrayList<>();
    private int scroll, content, bodyX, bodyY, bodyW, bodyH;
    private boolean inBody;
    /** What is being edited, as the core last gave it (gd or pg), and the view to draw. */
    JsonElement state;
    JsonObject view;
    private int asked, shownN, drawnN;

    Overlay(Actions act) {
        this.act = act;
    }

    abstract String title();

    /** The body, from y down; gives the y under it. */
    abstract int body(int x, int y, int w, int mx, int my);

    /** The buttons at the foot, as {name, label, primary}. */
    abstract List<String[]> footer();

    abstract void footerClick(String name);

    /** A number for the newest request: {@link #show} keeps only the answer to the newest. */
    int ask() {
        return ++asked;
    }

    /** The core's answer: {gd or pg, view}. */
    void show(JsonObject answer, String stateKey, int n) {
        if (n < shownN || answer == null) return;
        shownN = n;
        state = answer.get(stateKey);
        view = answer.getAsJsonObject("view");
    }

    boolean upToDate() {
        return view != null && shownN == asked;
    }

    /** Whether the newest answer has been drawn (so {@link #where} gives where its controls are). */
    boolean ready() {
        return upToDate() && drawnN == asked;
    }

    List<String> tooltip() {
        return tip;
    }

    /** Where a named control was drawn, as {x, y, w, h}, or null (for the autotest). */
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
        int w = Math.min(380, width - 30), h = height - 24, x = (width - w) / 2, y = 12;
        Draw.rect(x - 1, y - 1, w + 2, h + 2, 0xFF000000);
        Draw.rect(x, y, w, h, Theme.PANEL);
        Draw.rect(x, y, w, 16, Theme.BAND);
        Draw.rect(x, y + 16, w, 2, Theme.GLOW);
        f.drawStringWithShadow(Draw.fit(title(), w - 26), x + 5, y + 4, Theme.GLOW);
        Draw.button(x + w - 16, y + 2, 13, 12, "x", false, over(x + w - 16, y + 2, 13, 12, mx, my), true);
        add("close", x + w - 16, y + 2, 13, 12, act::close, null);
        // the foot
        int fy = y + h - 20;
        Draw.rect(x, fy - 3, w, 1, Theme.RULE);
        int bx = x + w - 5;
        List<String[]> foot = footer();
        for (int i = foot.size() - 1; i >= 0; i--) {
            String[] b = foot.get(i);
            int bw = f.getStringWidth(b[1]) + 12;
            bx -= bw;
            boolean on = !"off".equals(b[2]);
            Draw.button(bx, fy, bw, 15, b[1], "pri".equals(b[2]), over(bx, fy, bw, 15, mx, my), on);
            String n = b[0];
            add("foot:" + n, bx, fy, bw, 15, on ? () -> footerClick(n) : null, null);
            bx -= 4;
        }
        // the body
        bodyX = x + 2;
        bodyY = y + 20;
        bodyW = w - 4;
        bodyH = fy - 6 - bodyY;
        Draw.clip(bodyX, bodyY, bodyW, bodyH);
        inBody = true;
        int top = bodyY + 2 - scroll;
        int end = view == null ? top + 12 : body(x + 6, top, w - 16, mx, my);
        if (view == null)
            f.drawString(net.minecraft.client.resources.I18n.format("baseplanner.starting"), x + 6, top, Theme.MUTE);
        inBody = false;
        Draw.unclip();
        content = end - top + 4;
        scroll = Math.max(0, Math.min(scroll, content - bodyH));
        if (content > bodyH) {
            int bar = Math.max(16, bodyH * bodyH / content),
                sy = bodyY + (bodyH - bar) * scroll / Math.max(1, content - bodyH);
            Draw.rect(bodyX + bodyW - 3, bodyY, 2, bodyH, Theme.RULE);
            Draw.rect(bodyX + bodyW - 3, sy, 2, bar, Theme.MUTE);
        }
        for (int i = boxes.size() - 1; i >= 0; i--) {
            int[] b = boxes.get(i);
            if (tips.get(i) != null && over(b[0], b[1], b[2], b[3], mx, my)) {
                tip = tips.get(i);
                break;
            }
        }
        drawnN = shownN;
    }

    /** A click area; in the body it is cut to what can be seen. */
    protected void add(String name, int x, int y, int w, int h, Runnable click, List<String> tip) {
        if (inBody) {
            int y0 = Math.max(y, bodyY), y1 = Math.min(y + h, bodyY + bodyH);
            if (y1 <= y0) return;
            y = y0;
            h = y1 - y0;
        }
        names.add(name);
        boxes.add(new int[] { x, y, w, h });
        clicks.add(click);
        tips.add(tip);
    }

    /** Whether the mouse is over a box (and, in the body, over what can be seen of it). */
    protected boolean hover(int x, int y, int w, int h, int mx, int my) {
        return over(x, y, w, h, mx, my) && (!inBody || over(bodyX, bodyY, bodyW, bodyH, mx, my));
    }

    protected static boolean over(int x, int y, int w, int h, int mx, int my) {
        return mx >= x && my >= y && mx < x + w && my < y + h;
    }

    /** A field's heading, in the page's muted label style, with a note after it. */
    protected int heading(String text, String note, int x, int y, int w) {
        FontRenderer f = Draw.font();
        f.drawString(text, x, y, Theme.MUTE);
        if (note != null && !note.isEmpty()) Draw.small(
            Draw.fit(note, (w - f.getStringWidth(text) - 6) * (Draw.halfText() ? 2 : 1)),
            x + f.getStringWidth(text) + 6,
            y + (Draw.halfText() ? 2 : 0),
            Theme.MUTE);
        return y + 11;
    }

    protected int text(String text, int x, int y, int w, int colour) {
        for (String l : Draw.wrap(text, w)) {
            Draw.font()
                .drawString(l, x, y, colour);
            y += 10;
        }
        return y;
    }

    /** A row of chips that wraps: {name, label, pressed, tip lines, click}; gives the y under it. */
    protected int chips(List<Object[]> chips, int x, int y, int w, int mx, int my) {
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
            if (!on && hover(cx, y, cw, 11, mx, my)) Draw.rect(cx, y, cw, 11, Theme.argb("btn-hi"));
            f.drawString(l, cx + 4, y + 2, on ? Theme.argb("pri-ink") : Theme.argb("btn-ink"));
            @SuppressWarnings("unchecked")
            List<String> t = (List<String>) c[3];
            add((String) c[0], cx, y, cw, 11, (Runnable) c[4], t);
            cx += cw + 2;
        }
        return y + 15;
    }

    /** The filter chips ({key, label, hint} with the state in on); a click sends {filter, on}. */
    protected int filters(JsonArray filters, JsonObject on, int x, int y, int w, int mx, int my) {
        List<Object[]> out = new ArrayList<>();
        for (JsonElement e : filters) {
            JsonObject fl = e.getAsJsonObject();
            String k = SettingsColumn.str(fl, "key");
            boolean set = on != null && SettingsColumn.bool(on, k);
            out.add(
                new Object[] { "filter:" + k, SettingsColumn.str(fl, "label"), set,
                    Draw.wrap(SettingsColumn.str(fl, "hint"), 220), (Runnable) () -> {
                        JsonObject op = new JsonObject();
                        op.addProperty("filter", k);
                        op.addProperty("on", !set);
                        act.change(this, op);
                    } });
        }
        return chips(out, x, y, w, mx, my);
    }

    /** A block as the game's item (or its colour), 16 pixels, at x, y. */
    protected static void block(JsonObject b, int x, int y) {
        if (b == null) {
            Draw.rect(x, y, 16, 16, Theme.RULE);
            return;
        }
        BlockIcon.draw(
            SettingsColumn.str(b, "id"),
            SettingsColumn.num(b, "meta"),
            SettingsColumn.str(b, "color"),
            SettingsColumn.bool(b, "glow"),
            x,
            y,
            16);
    }

    protected static JsonObject obj(JsonElement e) {
        return e != null && e.isJsonObject() ? e.getAsJsonObject() : null;
    }

    /** A preview drawn cell by cell in the blocks' colours: cells are colour hex strings (or null for empty). */
    protected static void cells(int[][] colours, int x, int y, int px) {
        for (int r = 0; r < colours.length; r++) for (int c = 0; c < colours[r].length; c++)
            if (colours[r][c] != 0) Draw.rect(x + c * px, y + r * px, px, px, colours[r][c]);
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
        scroll = Math.max(0, Math.min(Math.max(0, content - bodyH), scroll - Integer.signum(d) * 30));
    }

    /** Whether keys go to a box being typed in (so NEI's keys must not be taken from it). */
    boolean typing() {
        return false;
    }

    /** A key: Esc closes the window; the palette types its colour. */
    void key(char c, int code) {
        if (code == Keyboard.KEY_ESCAPE) act.close();
    }
}
