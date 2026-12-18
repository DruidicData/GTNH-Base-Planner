package com.druidicdata.baseplanner.client;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.resources.I18n;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

/**
 * The controls of the Blocks section that the page draws itself, drawn from the core's blocks() (the planner's
 * parts.js): the theme card with its strip of blocks, the themes to choose from, the parts in groups, and the
 * materials list. Blocks show as the game's own items. Nothing here decides anything: which parts show, the stage
 * each block needs and what a change does all come from the core.
 */
final class BlocksPanel {

    interface Actions {

        void useTheme(String name);

        void adapt();

        /** Opens the block picker for a part ({key, label, block}). */
        void pickPart(JsonObject part);

        /** Opens a window of the form (the themes). */
        void open(String window);

        /** Opens the gradient maker for a gradient part (walls, tower walls, floors...). */
        void openGradient(String part);

        void openPalette();
    }

    private BlocksPanel() {}

    private static String str(JsonObject o, String k) {
        return SettingsColumn.str(o, k);
    }

    /** The theme card: its name and stage, its strip, Change theme… and Adapt to my tier, and the last Adapt note. */
    static int theme(SettingsColumn col, JsonObject item, JsonObject blocks, String adaptNote, Actions act, int X,
        int yy, int cw, int mx, int my) {
        FontRenderer f = Draw.font();
        yy = col.labelFor(item, I18n.format("baseplanner.form.theme"), X, yy, cw);
        if (blocks == null) return note(I18n.format("baseplanner.starting"), X, yy, cw);
        String tier = str(blocks, "tier");
        int tw = tier.isEmpty() ? 0 : Draw.smallWidth(tier.toUpperCase(Locale.ROOT)) + 6;
        Draw.sunk(X, yy, cw, 13);
        f.drawStringWithShadow(Draw.fit(str(blocks, "theme"), cw - 10 - tw), X + 4, yy + 3, Theme.INK);
        if (tw > 0) tag(tier, X + cw - tw - 2, yy + 3, false);
        yy += 15;
        yy = strip(SettingsColumn.arr(blocks, "strip"), X, yy, cw) + 3;
        String ch = I18n.format("baseplanner.blocks.changeTheme");
        int bw = f.getStringWidth(ch) + 10, bx = X;
        boolean over = mx >= bx && my >= yy && mx < bx + bw && my < yy + 14 && col.inside(mx, my);
        Draw.button(bx, yy, bw, 14, ch, false, over, true);
        col.area("blocks:themes", bx, yy, bw, 14, () -> act.open("themeWin"), null);
        bx += bw + 3;
        String pl = I18n.format("baseplanner.blocks.palette");
        int pw = f.getStringWidth(pl) + 10;
        if (bx + pw > X + cw) {
            bx = X;
            yy += 17;
        }
        boolean op = mx >= bx && my >= yy && mx < bx + pw && my < yy + 14 && col.inside(mx, my);
        Draw.button(bx, yy, pw, 14, pl, false, op, true);
        col.area(
            "blocks:palette",
            bx,
            yy,
            pw,
            14,
            act::openPalette,
            Draw.wrap(I18n.format("baseplanner.blocks.paletteTip"), 220));
        bx += pw + 3;
        JsonElement ad = blocks.get("adapt");
        if (ad != null && ad.isJsonObject()) {
            int n = SettingsColumn.num(ad.getAsJsonObject(), "blocks");
            String al = I18n.format(n == 1 ? "baseplanner.blocks.adapt1" : "baseplanner.blocks.adapt", n);
            int aw = f.getStringWidth(al) + 10;
            if (bx + aw > X + cw) {
                bx = X;
                yy += 17;
            }
            List<String> labels = new ArrayList<>();
            for (JsonElement e : SettingsColumn.arr(ad, "labels")) labels.add(e.getAsString());
            boolean o2 = mx >= bx && my >= yy && mx < bx + aw && my < yy + 14 && col.inside(mx, my);
            Draw.button(bx, yy, aw, 14, al, true, o2, true);
            col.area(
                "blocks:adapt",
                bx,
                yy,
                aw,
                14,
                act::adapt,
                Draw.wrap(I18n.format("baseplanner.blocks.adaptTip", String.join(", ", labels)), 220));
        }
        yy += 18;
        if (adaptNote != null) yy = note(adaptNote, X, yy, cw);
        return yy;
    }

    /** Every theme, with the stage its blocks need and its strip; choosing one sets every part's block. */
    static int themes(SettingsColumn col, JsonObject blocks, Actions act, int X, int yy, int cw, int mx, int my) {
        FontRenderer f = Draw.font();
        if (blocks == null) return note(I18n.format("baseplanner.starting"), X, yy, cw);
        for (JsonElement e : SettingsColumn.arr(blocks, "themes")) {
            JsonObject t = e.getAsJsonObject();
            boolean chosen = SettingsColumn.bool(t, "chosen"), above = SettingsColumn.bool(t, "above");
            int h = 32;
            boolean over = mx >= X && my >= yy && mx < X + cw && my < yy + h && col.inside(mx, my);
            Draw.plate(X, yy, cw, h, chosen, over);
            if (chosen) Draw.rect(X, yy, 2, h, Theme.GLOW);
            String tier = str(t, "tierName");
            int tw = Draw.smallWidth(tier.toUpperCase(Locale.ROOT)) + 6;
            f.drawStringWithShadow(
                Draw.fit(str(t, "name"), cw - 14 - tw),
                X + 5,
                yy + 3,
                chosen ? Theme.argb("pri-ink") : Theme.argb("btn-ink"));
            tag(tier, X + cw - tw - 4, yy + 3, above);
            strip(SettingsColumn.arr(t, "strip"), X + 5, yy + 14, cw - 10);
            String name = str(t, "name");
            List<String> tip = above ? Draw.wrap(I18n.format("baseplanner.blocks.themeAbove", tier), 220)
                : Draw.wrap(I18n.format("baseplanner.blocks.themeOk", tier), 220);
            col.area("theme:" + name, X, yy, cw, h, () -> act.useTheme(name), tip);
            yy += h + 3;
        }
        return yy;
    }

    /** The parts that matter for the plan, in their groups: each with its block; click one to change it. */
    static int parts(SettingsColumn col, JsonObject blocks, Actions act, int X, int yy, int cw, int mx, int my) {
        FontRenderer f = Draw.font();
        if (blocks == null) return note(I18n.format("baseplanner.starting"), X, yy, cw);
        yy = note(I18n.format("baseplanner.blocks.partsHint"), X, yy, cw);
        for (JsonElement ge : SettingsColumn.arr(blocks, "groups")) {
            JsonObject g = ge.getAsJsonObject();
            JsonArray parts = SettingsColumn.arr(g, "parts");
            Draw.small(str(g, "label") + "  " + parts.size(), X, yy + 1, Theme.MUTE);
            yy += Draw.smallHeight() + 4;
            for (JsonElement pe : parts) {
                JsonObject p = pe.getAsJsonObject();
                JsonElement be = p.get("block");
                JsonObject b = be != null && be.isJsonObject() ? be.getAsJsonObject() : null;
                int h = 19;
                boolean over = mx >= X && my >= yy && mx < X + cw && my < yy + h && col.inside(mx, my);
                if (over) Draw.rect(X, yy, cw, h, Theme.argb("btn-face"));
                if (over && b != null) NeiLink.offer(str(b, "id"), SettingsColumn.num(b, "meta"), X, yy, cw, h);
                if (b != null) BlockIcon.draw(
                    str(b, "id"),
                    SettingsColumn.num(b, "meta"),
                    str(b, "color"),
                    SettingsColumn.bool(b, "glow"),
                    X + 1,
                    yy + 1,
                    16);
                else Draw.rect(X + 1, yy + 1, 16, 16, Theme.RULE);
                int tx = X + 21;
                f.drawString(Draw.fit(str(p, "label"), cw - 23), tx, yy + 1, Theme.INK);
                boolean above = b != null && SettingsColumn.bool(b, "above");
                String sub = b == null ? str(p, "none")
                    : above ? str(b, "label") + " · " + I18n.format("baseplanner.blocks.needs", str(b, "tierName"))
                        : str(b, "label");
                Draw.small(
                    Draw.fit(sub, (cw - 23) * (Draw.halfText() ? 2 : 1)),
                    tx,
                    yy + 11,
                    above ? Theme.WARN : Theme.MUTE);
                List<String> tip = new ArrayList<>(Draw.wrap("\u00a7e" + str(p, "label"), 220));
                tip.addAll(Draw.wrap(str(p, "hint"), 220));
                if (b != null) tip.addAll(Draw.wrap(str(b, "label") + " (" + str(b, "tierName") + ")", 220));
                tip.add("\u00a77" + I18n.format("baseplanner.blocks.change"));
                if (b != null) tip = NeiLink.hint(tip);
                col.area("part:" + str(p, "key"), X, yy, cw, h, () -> act.pickPart(p), tip);
                yy += h + 1;
                for (JsonElement ge2 : SettingsColumn.arr(p, "gradients"))
                    yy = gradient(col, ge2.getAsJsonObject(), act, X, yy, cw, mx, my);
            }
            yy += 3;
        }
        return yy;
    }

    // a part's gradient line: its steps and what it does, or Add gradient…; click to open the gradient maker
    private static int gradient(SettingsColumn col, JsonObject g, Actions act, int X, int yy, int cw, int mx, int my) {
        FontRenderer f = Draw.font();
        boolean on = SettingsColumn.bool(g, "on");
        int x = X + 21, w = cw - 21, h = on ? 20 : 12;
        boolean over = mx >= x && my >= yy && mx < x + w && my < yy + h && col.inside(mx, my);
        if (over) Draw.rect(x, yy, w, h, Theme.argb("btn-face"));
        if (on) {
            JsonArray steps = SettingsColumn.arr(g, "steps");
            int cell = Math.max(1, Math.min(6, 36 / Math.max(1, steps.size())));
            for (int i = 0; i < steps.size(); i++) {
                JsonElement e = steps.get(i);
                int c = e != null && e.isJsonObject() ? BlockIcon.hex(str(e.getAsJsonObject(), "color")) : 0x555555;
                Draw.rect(x + 1 + i * cell, yy + 2, cell, 16, 0xFF000000 | c);
            }
            int tx = x + 4 + Math.max(16, steps.size() * cell);
            f.drawString(Draw.fit(str(g, "title"), w - (tx - x)), tx, yy + 1, Theme.GLOW);
            Draw.small(Draw.fit(str(g, "sub"), (w - (tx - x)) * (Draw.halfText() ? 2 : 1)), tx, yy + 11, Theme.MUTE);
        } else Draw.small(
            Draw.fit(str(g, "title"), (w - 4) * (Draw.halfText() ? 2 : 1)),
            x + 2,
            yy + 2 + (Draw.halfText() ? 1 : 0),
            Theme.GLOW);
        String key = str(g, "key");
        col.area("gradient:" + key, x, yy, w, h, () -> act.openGradient(key), Draw.wrap(str(g, "sub"), 220));
        return yy + h + 1;
    }

    /** The blocks to gather for the base: a line of totals, then each block with its count, stacks and stage. */
    static int materials(SettingsColumn col, JsonObject mats, int X, int yy, int cw, int mx, int my) {
        FontRenderer f = Draw.font();
        if (mats == null) return note(I18n.format("baseplanner.blocks.matsNone"), X, yy, cw);
        JsonArray rows = SettingsColumn.arr(mats, "rows");
        yy = note(
            I18n.format(
                "baseplanner.blocks.mats",
                String.format(Locale.ROOT, "%,d", SettingsColumn.num(mats, "total")),
                rows.size(),
                String.format(Locale.ROOT, "%,d", SettingsColumn.num(mats, "stacks"))),
            X,
            yy,
            cw);
        for (JsonElement e : rows) {
            JsonObject r = e.getAsJsonObject();
            int h = 19;
            if (yy + h > col.y - 40 && yy < col.y + col.h + 40) { // draw only what can be seen: a build has hundreds
                BlockIcon.draw(
                    str(r, "id"),
                    SettingsColumn.num(r, "meta"),
                    str(r, "color"),
                    SettingsColumn.bool(r, "glow"),
                    X + 1,
                    yy + 1,
                    16);
                String count = String.format(Locale.ROOT, "%,d", SettingsColumn.num(r, "count"));
                int cwid = f.getStringWidth(count);
                f.drawString(Draw.fit(str(r, "label"), cw - 27 - cwid), X + 21, yy + 1, Theme.INK);
                f.drawString(count, X + cw - cwid - 1, yy + 1, Theme.NUM);
                boolean above = SettingsColumn.bool(r, "above");
                String stacks = I18n.format("baseplanner.blocks.stacks", str(r, "stacks"));
                String sub = str(r, "tierName") + " · " + stacks;
                Draw.small(
                    Draw.fit(sub, (cw - 23) * (Draw.halfText() ? 2 : 1)),
                    X + 21,
                    yy + 11,
                    above ? Theme.WARN : Theme.MUTE);
                List<String> tip = new ArrayList<>(Draw.wrap("\u00a7e" + str(r, "label"), 220));
                String code = str(r, "item").equals(str(r, "id")) ? str(r, "id") + ":" + str(r, "meta")
                    : str(r, "item") + " · " + str(r, "id") + ":" + str(r, "meta");
                tip.add("\u00a77" + code);
                if (!str(r, "note").isEmpty()) tip.addAll(Draw.wrap(str(r, "note"), 220));
                tip = NeiLink.hint(tip);
                if (mx >= X && my >= yy && mx < X + cw && my < yy + h && col.inside(mx, my))
                    NeiLink.offer(str(r, "id"), SettingsColumn.num(r, "meta"), X, yy, cw, h);
                col.area(null, X, yy, cw, h, null, tip);
            }
            yy += h + 1;
        }
        return yy;
    }

    // a strip of block icons, as many as fit in the width (the theme's walls, base, pillars, accent...)
    private static int strip(JsonArray blocks, int X, int yy, int cw) {
        int n = Math.max(1, blocks.size()), size = Math.max(8, Math.min(16, cw / n - 1));
        int x = X;
        for (JsonElement e : blocks) {
            if (e != null && e.isJsonObject()) {
                JsonObject b = e.getAsJsonObject();
                BlockIcon.draw(
                    str(b, "id"),
                    SettingsColumn.num(b, "meta"),
                    str(b, "color"),
                    SettingsColumn.bool(b, "glow"),
                    x,
                    yy,
                    size);
            }
            x += size + 1;
        }
        return yy + size;
    }

    // a stage tag: the planner's tier name in small capitals, marked when it is past the player's progress
    private static void tag(String text, int x, int y, boolean above) {
        String t = text.toUpperCase(Locale.ROOT);
        int w = Draw.smallWidth(t) + 4;
        Draw.rect(
            x,
            y - 1,
            w,
            Draw.smallHeight() + 2,
            above ? Theme.alpha(Theme.WARN, 60) : Theme.alpha(Theme.GLOW, 40));
        Draw.small(t, x + 2, y + (Draw.halfText() ? 1 : 0), above ? Theme.WARN : Theme.GLOW);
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
