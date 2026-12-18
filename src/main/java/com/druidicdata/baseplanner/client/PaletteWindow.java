package com.druidicdata.baseplanner.client;

import java.util.ArrayList;
import java.util.List;

import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.resources.I18n;

import org.lwjgl.input.Keyboard;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

/**
 * The palette generator, as the page's: a colour (typed, the walls' own, or a block's) and a scheme give a block
 * for every structural part; untick a part to keep the theme's block, click one to choose another, and tick the
 * gradients to blend a part toward the accent. Everything shown comes from the core's palette().
 */
final class PaletteWindow extends Overlay {

    private static final String[] CONTRASTS = { "soft", "medium", "strong" };
    private final String wallHex;
    private final JsonObject wall;
    private String typing; // the colour being typed, or null

    /** wall: the walls' block now (for Use the walls' colour and Start from a block…). */
    PaletteWindow(Actions act, JsonObject wall) {
        super(act);
        this.wall = wall;
        this.wallHex = wall == null ? null : SettingsColumn.str(wall, "color");
    }

    @Override
    String title() {
        return I18n.format("baseplanner.pal.title");
    }

    private void send(String key, String value) {
        JsonObject op = new JsonObject();
        op.addProperty(key, value);
        act.change(this, op);
    }

    @Override
    int body(int x, int y, int w, int mx, int my) {
        FontRenderer f = Draw.font();
        y = text(I18n.format("baseplanner.pal.hint"), x, y, w, Theme.MUTE) + 4;
        // the colour to start from
        y = heading(I18n.format("baseplanner.pal.from"), null, x, y, w);
        String hex = typing != null ? typing : SettingsColumn.str(view, "hex");
        Draw.rect(x, y, 13, 13, 0xFF000000);
        Draw.rect(x + 1, y + 1, 11, 11, 0xFF000000 | BlockIcon.hex(SettingsColumn.str(view, "hex")));
        Draw.sunk(x + 16, y, 54, 13);
        if (typing != null) Draw.rect(x + 16, y, 54, 1, Theme.GLOW);
        f.drawString(
            "#" + hex + (typing != null && System.currentTimeMillis() / 400 % 2 == 0 ? "_" : ""),
            x + 20,
            y + 3,
            Theme.INK);
        add(
            "hex",
            x + 16,
            y,
            54,
            13,
            () -> { if (typing == null) typing = ""; },
            Draw.wrap(I18n.format("baseplanner.pal.hexTip"), 220));
        int bx = x + 74;
        if (wallHex != null && !wallHex.isEmpty()) {
            String l = I18n.format("baseplanner.pal.fromWall");
            int bw = f.getStringWidth(l) + 10;
            Draw.button(bx, y - 1, bw, 14, l, false, hover(bx, y - 1, bw, 14, mx, my), true);
            add("fromWall", bx, y - 1, bw, 14, () -> {
                typing = null;
                send("hex", wallHex);
            }, null);
            bx += bw + 3;
        }
        String pl = I18n.format("baseplanner.pal.pick");
        int pw = f.getStringWidth(pl) + 10;
        if (bx + pw > x + w) {
            bx = x;
            y += 17;
        }
        Draw.button(bx, y - 1, pw, 14, pl, false, hover(bx, y - 1, pw, 14, mx, my), true);
        add("fromBlock", bx, y - 1, pw, 14, () -> {
            typing = null;
            JsonObject op = new JsonObject();
            op.addProperty("as", "from"); // the block chosen goes in as from
            act.pick(this, I18n.format("baseplanner.pal.pickTitle"), wall, op, null);
        }, null);
        y += 18;
        // the scheme and the contrast
        y = heading(I18n.format("baseplanner.pal.scheme"), null, x, y, w);
        List<Object[]> schemes = new ArrayList<>();
        String scheme = SettingsColumn.str(view, "scheme");
        for (JsonElement e : SettingsColumn.arr(view, "schemes")) {
            JsonObject s = e.getAsJsonObject();
            String k = SettingsColumn.str(s, "key");
            schemes.add(
                new Object[] { "scheme:" + k, SettingsColumn.str(s, "label"), k.equals(scheme),
                    Draw.wrap(SettingsColumn.str(s, "hint"), 220), (Runnable) () -> send("scheme", k) });
        }
        y = chips(schemes, x, y, w, mx, my);
        y = heading(I18n.format("baseplanner.pal.contrast"), null, x, y, w);
        List<Object[]> cs = new ArrayList<>();
        String contrast = SettingsColumn.str(view, "contrast");
        for (String k : CONTRASTS) cs.add(
            new Object[] { "contrast:" + k, I18n.format("baseplanner.pal.contrast." + k), k.equals(contrast),
                Draw.wrap(I18n.format("baseplanner.pal.contrastTip." + k), 220),
                (Runnable) () -> send("contrast", k) });
        y = chips(cs, x, y, w, mx, my);
        y = heading(I18n.format("baseplanner.pal.blocksFrom"), null, x, y, w);
        y = filters(SettingsColumn.arr(view, "filters"), obj(view.get("on")), x, y, w, mx, my);
        // the parts
        y = heading(I18n.format("baseplanner.pal.blocks"), I18n.format("baseplanner.pal.blocksNote"), x, y, w);
        JsonArray parts = SettingsColumn.arr(view, "parts");
        int colW = w >= 260 ? (w - 4) / 2 : w;
        for (int i = 0; i < parts.size(); i++) {
            JsonObject p = parts.get(i)
                .getAsJsonObject();
            int cx = x + (colW < w ? (i % 2) * (colW + 4) : 0);
            if (colW == w || i % 2 == 0) {
                if (i > 0) y += 22;
            }
            row(p, cx, y, colW, mx, my);
        }
        y += 26;
        // the gradients
        JsonArray grads = SettingsColumn.arr(view, "grads");
        if (grads.size() > 0) {
            y = heading(I18n.format("baseplanner.pal.grads"), I18n.format("baseplanner.pal.gradsNote"), x, y, w);
            for (JsonElement e : grads) {
                JsonObject g = e.getAsJsonObject();
                boolean on = SettingsColumn.bool(g, "on");
                String k = SettingsColumn.str(g, "key");
                boolean over = hover(x, y, w, 20, mx, my);
                if (over) Draw.rect(x, y, w, 20, Theme.argb("btn-face"));
                Draw.checkBox(x + 1, y + 5, on);
                JsonArray st = SettingsColumn.arr(g, "steps");
                int sw = Math.min(48, w / 5), cell = Math.max(1, sw / Math.max(1, st.size()));
                for (int q = 0; q < st.size(); q++) Draw.rect(
                    x + 14 + q * cell,
                    y + 3,
                    cell,
                    14,
                    0xFF000000 | BlockIcon.hex(
                        SettingsColumn.str(
                            st.get(q)
                                .getAsJsonObject(),
                            "color")));
                int tx = x + 18 + sw;
                f.drawString(
                    Draw.fit(SettingsColumn.str(g, "label"), w - (tx - x)),
                    tx,
                    y + 1,
                    on ? Theme.INK : Theme.MUTE);
                Draw.small(
                    Draw.fit(SettingsColumn.str(g, "text"), (w - (tx - x)) * (Draw.halfText() ? 2 : 1)),
                    tx,
                    y + 11,
                    Theme.MUTE);
                add("grad:" + k, x, y, w, 20, () -> send("gradient", k), Draw.wrap(SettingsColumn.str(g, "hint"), 220));
                y += 22;
            }
            y += 4;
        }
        // the preview: a wall of two storeys from outside, with a doorway, in each part's colour
        y = heading(I18n.format("baseplanner.grad.preview"), null, x, y, w);
        JsonObject pv = obj(view.get("preview"));
        if (pv != null) {
            JsonArray rows = SettingsColumn.arr(pv, "cells");
            int cols = rows.size() == 0 ? 40
                : rows.get(0)
                    .getAsJsonArray()
                    .size(),
                cell = Math.max(2, Math.min(8, w / cols));
            int[][] c = new int[rows.size()][];
            for (int r = 0; r < rows.size(); r++) {
                JsonArray row = rows.get(r)
                    .getAsJsonArray();
                c[r] = new int[row.size()];
                for (int q = 0; q < row.size(); q++) {
                    JsonElement v = row.get(q);
                    c[r][q] = v == null || v.isJsonNull() ? 0 : 0xFF000000 | BlockIcon.hex(v.getAsString());
                }
            }
            Draw.rect(x, y, cols * cell, rows.size() * cell, 0xFF0F1D1F);
            cells(c, x, y, cell);
            JsonArray door = SettingsColumn.arr(pv, "door");
            if (door.size() == 4) Draw.rect(
                x + door.get(0)
                    .getAsInt() * cell,
                y + door.get(1)
                    .getAsInt() * cell,
                door.get(2)
                    .getAsInt() * cell,
                door.get(3)
                    .getAsInt() * cell,
                0xE6080E0F);
            y += rows.size() * cell + 4;
        }
        return y;
    }

    // a part: its tick (untick to keep the theme's block), and its block (click to choose another)
    private void row(JsonObject p, int x, int y, int w, int mx, int my) {
        FontRenderer f = Draw.font();
        boolean on = SettingsColumn.bool(p, "on"), can = SettingsColumn.bool(p, "can");
        String k = SettingsColumn.str(p, "key"), label = SettingsColumn.str(p, "label");
        Draw.checkBox(x + 1, y + 5, on);
        if (!can) Draw.rect(x + 1, y + 5, 9, 9, Theme.alpha(Theme.PANEL, 150));
        add(
            "part:" + k,
            x,
            y + 3,
            12,
            14,
            can ? () -> send("part", k) : null,
            Draw.wrap(I18n.format("baseplanner.pal.tick", label), 220));
        int bx = x + 14, bw = w - 14;
        boolean over = hover(bx, y, bw, 20, mx, my);
        if (over) Draw.rect(bx, y, bw, 20, Theme.argb("btn-face"));
        JsonObject b = obj(p.get("block"));
        if (over && b != null) NeiLink.offer(SettingsColumn.str(b, "id"), SettingsColumn.num(b, "meta"), bx, y, bw, 20);
        block(b, bx + 2, y + 2);
        f.drawString(Draw.fit(label, bw - 22), bx + 20, y + 1, on ? Theme.INK : Theme.MUTE);
        String sub = SettingsColumn.str(p, "text")
            + (SettingsColumn.bool(p, "picked") ? " · " + I18n.format("baseplanner.pal.picked") : "");
        Draw.small(Draw.fit(sub, (bw - 22) * (Draw.halfText() ? 2 : 1)), bx + 20, y + 11, Theme.MUTE);
        add("pin:" + k, bx, y, bw, 20, () -> {
            JsonObject op = new JsonObject();
            op.addProperty("pin", k);
            act.pick(this, I18n.format("baseplanner.pal.partTitle", label), b, op, obj(view.get("on")));
        },
            b == null ? Draw.wrap(I18n.format(on ? "baseplanner.blocks.change" : "baseplanner.pal.keeps"), 220)
                : NeiLink
                    .hint(Draw.wrap(I18n.format(on ? "baseplanner.blocks.change" : "baseplanner.pal.keeps"), 220)));
    }

    @Override
    List<String[]> footer() {
        List<String[]> out = new ArrayList<>();
        out.add(new String[] { "shuffle", I18n.format("baseplanner.pal.shuffle"), view == null ? "off" : "" });
        out.add(new String[] { "cancel", I18n.format("baseplanner.cancel"), "" });
        out.add(
            new String[] { "apply", view == null ? I18n.format("baseplanner.apply") : SettingsColumn.str(view, "apply"),
                view == null ? "off" : "pri" });
        return out;
    }

    @Override
    void footerClick(String name) {
        if ("shuffle".equals(name)) {
            JsonObject op = new JsonObject();
            op.addProperty("shuffle", true);
            act.change(this, op);
        } else if ("apply".equals(name)) act.apply(this);
        else act.close();
    }

    @Override
    void click(int mx, int my) {
        int[] box = where("hex");
        boolean onBox = box != null && over(box[0], box[1], box[2], box[3], mx, my);
        if (typing != null && !onBox) commit(); // a click elsewhere ends the typing
        super.click(mx, my);
    }

    /** Typing the colour: hex digits, Backspace, Enter; Esc stops typing (or closes the window). */
    @Override
    void key(char c, int code) {
        if (typing == null) {
            super.key(c, code);
            return;
        }
        if (code == Keyboard.KEY_ESCAPE) typing = null;
        else if (code == Keyboard.KEY_RETURN || code == Keyboard.KEY_NUMPADENTER) commit();
        else if (code == Keyboard.KEY_BACK) {
            if (!typing.isEmpty()) typing = typing.substring(0, typing.length() - 1);
        } else if (Character.digit(c, 16) >= 0 && typing.length() < 6) {
            typing += Character.toLowerCase(c);
            if (typing.length() == 6) commit();
        }
    }

    @Override
    boolean typing() {
        return typing != null;
    }

    private void commit() {
        String t = typing;
        typing = null;
        if (t != null && t.length() == 6) send("hex", t); // anything else isn't a colour: the old one stays
    }
}
