package com.druidicdata.baseplanner.client;

import java.util.ArrayList;
import java.util.List;

import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.resources.I18n;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

/**
 * The gradient maker, as the page's: the blocks to blend between (a middle block or two can be added), the number
 * of steps, which way it runs, how neighbouring steps mix, the filters the steps are chosen with, the steps (click
 * one to pick another block for it) and a preview. Everything shown comes from the core's gradient().
 */
final class GradientWindow extends Overlay {

    final String part;

    GradientWindow(Actions act, String part) {
        super(act);
        this.part = part;
    }

    @Override
    String title() {
        return view == null ? I18n.format("baseplanner.grad.title") : SettingsColumn.str(view, "title");
    }

    private void send(String key, Object value) {
        JsonObject op = new JsonObject();
        if (value instanceof Number) op.addProperty(key, (Number) value);
        else if (value instanceof Boolean) op.addProperty(key, (Boolean) value);
        else op.addProperty(key, String.valueOf(value));
        act.change(this, op);
    }

    @Override
    int body(int x, int y, int w, int mx, int my) {
        FontRenderer f = Draw.font();
        y = text(SettingsColumn.str(view, "hint"), x, y, w, Theme.MUTE) + 4;
        // the blocks to blend between
        y = heading(I18n.format("baseplanner.grad.between"), null, x, y, w);
        JsonArray stops = SettingsColumn.arr(view, "stops");
        int sx = x, cardW = Math.max(70, Math.min(110, (w - 70) / Math.max(2, stops.size())));
        for (int i = 0; i < stops.size(); i++) {
            JsonObject s = stops.get(i)
                .getAsJsonObject();
            JsonObject b = obj(s.get("block"));
            if (sx + cardW > x + w) {
                sx = x;
                y += 24;
            }
            boolean over = hover(sx, y, cardW, 20, mx, my);
            if (over && b != null)
                NeiLink.offer(SettingsColumn.str(b, "id"), SettingsColumn.num(b, "meta"), sx, y, cardW, 20);
            Draw.plate(sx, y, cardW, 20, false, over);
            block(b, sx + 2, y + 2);
            f.drawString(
                Draw.fit(b == null ? "-" : SettingsColumn.str(b, "label"), cardW - 22),
                sx + 20,
                y + 2,
                Theme.INK);
            Draw.small(SettingsColumn.str(s, "role"), sx + 20, y + 12, Theme.MUTE);
            int k = i;
            String role = SettingsColumn.str(s, "role")
                .toLowerCase(java.util.Locale.ROOT);
            add("stop:" + i, sx, y, cardW, 20, () -> {
                JsonObject op = new JsonObject();
                op.addProperty("stop", k);
                act.pick(
                    this,
                    I18n.format("baseplanner.grad.stopTitle", partLabel(), role),
                    b,
                    op,
                    obj(view.get("on")));
            }, NeiLink.hint(Draw.wrap(I18n.format("baseplanner.grad.stopTip"), 220)));
            sx += cardW;
            if (stops.size() > 2) {
                Draw.button(sx, y + 3, 11, 13, "x", false, hover(sx, y + 3, 11, 13, mx, my), true);
                add(
                    "removeStop:" + i,
                    sx,
                    y + 3,
                    11,
                    13,
                    () -> send("remove", k),
                    Draw.wrap(I18n.format("baseplanner.grad.removeStop"), 220));
                sx += 11;
            }
            sx += 4;
        }
        if (SettingsColumn.bool(view, "canAdd")) {
            String l = I18n.format("baseplanner.grad.middle");
            int bw = f.getStringWidth(l) + 8;
            if (sx + bw > x + w) {
                sx = x;
                y += 24;
            }
            Draw.rect(
                sx,
                y + 4,
                bw,
                11,
                hover(sx, y + 4, bw, 11, mx, my) ? Theme.argb("btn-hi") : Theme.argb("btn-face"));
            f.drawString(l, sx + 4, y + 6, Theme.argb("btn-ink"));
            add(
                "middle",
                sx,
                y + 4,
                bw,
                11,
                () -> send("middle", true),
                Draw.wrap(I18n.format("baseplanner.grad.middleTip"), 220));
        }
        y += 26;
        // the number of steps
        int n = SettingsColumn.num(view, "n");
        f.drawString(I18n.format("baseplanner.grad.steps"), x, y + 2, Theme.MUTE);
        int nx = x + f.getStringWidth(I18n.format("baseplanner.grad.steps")) + 6;
        Draw.button(nx, y, 13, 12, "-", false, hover(nx, y, 13, 12, mx, my), n > 2);
        add("n:-", nx, y, 13, 12, n > 2 ? () -> send("n", n - 1) : null, null);
        Draw.sunk(nx + 15, y, 22, 12);
        String ns = String.valueOf(n);
        f.drawStringWithShadow(ns, nx + 15 + 11 - f.getStringWidth(ns) / 2, y + 2, Theme.NUM);
        Draw.button(nx + 39, y, 13, 12, "+", false, hover(nx + 39, y, 13, 12, mx, my), n < 16);
        add("n:+", nx + 39, y, 13, 12, n < 16 ? () -> send("n", n + 1) : null, null);
        y += 16;
        // which way it runs, and the blend
        y = heading(I18n.format("baseplanner.grad.runs"), null, x, y, w);
        List<Object[]> dirs = new ArrayList<>();
        String dir = SettingsColumn.str(view, "dir");
        for (JsonElement e : SettingsColumn.arr(view, "dirs")) {
            JsonArray d = e.getAsJsonArray();
            String k = d.get(0)
                .getAsString();
            dirs.add(
                new Object[] { "dir:" + k, d.get(1)
                    .getAsString(), k.equals(dir), null, (Runnable) () -> send("dir", k) });
        }
        y = chips(dirs, x, y, w, mx, my);
        y = heading(I18n.format("baseplanner.grad.blend"), null, x, y, w);
        List<Object[]> blends = new ArrayList<>();
        String blend = SettingsColumn.str(view, "blend");
        for (JsonElement e : SettingsColumn.arr(view, "blends")) {
            JsonArray d = e.getAsJsonArray();
            String k = d.get(0)
                .getAsString();
            blends.add(
                new Object[] { "blend:" + k, d.get(1)
                    .getAsString(), k.equals(blend), Draw.wrap(I18n.format("baseplanner.grad.blend." + k), 220),
                    (Runnable) () -> send("blend", k) });
        }
        y = chips(blends, x, y, w, mx, my);
        y = heading(I18n.format("baseplanner.grad.from"), null, x, y, w);
        y = filters(SettingsColumn.arr(view, "filters"), obj(view.get("on")), x, y, w, mx, my);
        // the steps
        y = heading(I18n.format("baseplanner.grad.stepsList"), I18n.format("baseplanner.grad.stepsNote"), x, y, w);
        JsonArray steps = SettingsColumn.arr(view, "steps");
        int px = x;
        for (int k = 0; k < steps.size(); k++) {
            JsonObject s = steps.get(k)
                .getAsJsonObject();
            if (px + 20 > x + w) {
                px = x;
                y += 30;
            }
            boolean pinned = SettingsColumn.bool(s, "pinned");
            if (hover(px, y, 20, 20, mx, my))
                NeiLink.offer(SettingsColumn.str(s, "id"), SettingsColumn.num(s, "meta"), px, y, 20, 20);
            Draw.rect(
                px,
                y,
                20,
                20,
                pinned ? Theme.GLOW : hover(px, y, 20, 20, mx, my) ? Theme.argb("btn-hi") : 0xFF000000);
            block(s, px + 2, y + 2);
            String num = String.valueOf(k + 1);
            Draw.small(num, px + 10 - Draw.smallWidth(num) / 2, y + 22, Theme.MUTE);
            int kk = k;
            List<String> tip = new ArrayList<>(
                Draw.wrap(
                    SettingsColumn.str(s, "label") + (pinned ? " " + I18n.format("baseplanner.grad.pinned") : ""),
                    220));
            tip = NeiLink.hint(tip);
            add("step:" + k, px, y, 20, 20, () -> {
                JsonObject op = new JsonObject();
                op.addProperty("pin", kk);
                act.pick(
                    this,
                    I18n.format("baseplanner.grad.stepTitle", partLabel(), kk + 1),
                    s,
                    op,
                    obj(view.get("on")));
            }, tip);
            px += 22;
        }
        y += 32;
        // the preview: a wall face or a floor from above, each cell in its step's colour
        y = heading(I18n.format("baseplanner.grad.preview"), null, x, y, w);
        JsonObject pv = obj(view.get("preview"));
        if (pv != null) {
            JsonArray rows = SettingsColumn.arr(pv, "cells");
            int[] colour = new int[steps.size()];
            for (int k = 0; k < steps.size(); k++) colour[k] = 0xFF000000 | BlockIcon.hex(
                SettingsColumn.str(
                    steps.get(k)
                        .getAsJsonObject(),
                    "color"));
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
                    int i = row.get(q)
                        .getAsInt();
                    c[r][q] = i >= 0 && i < colour.length ? colour[i] : 0xFF888888;
                }
            }
            Draw.rect(x, y, cols * cell, rows.size() * cell, 0xFF0F1D1F);
            cells(c, x, y, cell);
            for (JsonElement b : SettingsColumn.arr(pv, "bars")) {
                int by = y + Math.round(rows.size() * cell * b.getAsFloat());
                Draw.rect(x, by - 1, cols * cell, 2, 0xD90F1D1F);
            }
            y += rows.size() * cell + 4;
        }
        return y;
    }

    private String partLabel() {
        String t = SettingsColumn.str(view, "title");
        int i = t.indexOf(": ");
        return i >= 0 ? t.substring(i + 2) : t;
    }

    @Override
    List<String[]> footer() {
        List<String[]> out = new ArrayList<>();
        if (view != null && SettingsColumn.bool(view, "had"))
            out.add(new String[] { "remove", I18n.format("baseplanner.grad.remove"), "" });
        out.add(new String[] { "cancel", I18n.format("baseplanner.cancel"), "" });
        out.add(new String[] { "apply", I18n.format("baseplanner.apply"), view == null ? "off" : "pri" });
        return out;
    }

    @Override
    void footerClick(String name) {
        if ("remove".equals(name)) act.remove(this);
        else if ("apply".equals(name)) act.apply(this);
        else act.close();
    }
}
