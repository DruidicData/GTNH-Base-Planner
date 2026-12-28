package com.druidicdata.baseplanner.client;

import java.util.Locale;

import net.minecraft.client.gui.GuiScreen;
import net.minecraft.client.resources.I18n;

import org.lwjgl.Sys;

import com.druidicdata.baseplanner.engine.Engine;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;

/**
 * The About section: what the mod is, and the performance settings (how the planner runs on this computer, kept in
 * {@code config/baseplanner-client.cfg} by {@link ClientConfig}).
 */
final class AboutPanel {

    static final int[] DELAYS = { 1, 2, 4, 6, 10, 20, 40, 100 };
    static final int[] MAX_3D = { 0, 100_000, 200_000, 400_000, 800_000, 1_200_000, 2_000_000 };

    private static final String GUIDE = "https://github.com/DruidicData/Base-Generator/blob/main/GUIDE.md";

    private AboutPanel() {}

    static JsonArray groups() {
        JsonArray g = new JsonArray();
        g.add(group("baseplanner.section.about", "aboutText"));
        g.add(group("baseplanner.guide", "guide"));
        g.add(group("baseplanner.perf", "performance"));
        return g;
    }

    private static JsonObject group(String label, String key) {
        JsonObject g = new JsonObject(), item = new JsonObject();
        g.addProperty("label", I18n.format(label));
        item.addProperty("type", "custom");
        item.addProperty("key", key);
        JsonArray items = new JsonArray();
        items.add(item);
        g.add("items", items);
        return g;
    }

    /** Draws one of the section's parts; -1 if the key isn't one. */
    static int custom(SettingsColumn col, String key, int X, int yy, int cw, int mx, int my) {
        switch (key) {
            case "aboutText":
                for (String l : I18n
                    .format("baseplanner.about", com.druidicdata.baseplanner.Tags.VERSION, Engine.coreVersion())
                    .split("\\\\n")) yy = note(l, X, yy, cw, Theme.INK) + 1;
                return yy;
            case "guide":
                yy = link(col, "steps", "#step-by-step", X, yy, cw, mx, my);
                yy = link(col, "all", "", X, yy, cw, mx, my);
                yy = link(col, "tiles", "#tiles-small-detail", X, yy, cw, mx, my);
                return note(I18n.format("baseplanner.guide.how"), X, yy, cw, Theme.MUTE);
            case "performance":
                return performance(col, X, yy, cw, mx, my);
            default:
                return -1;
        }
    }

    // a part of the guide, opened in the browser (or its link copied, where the game can't open one)
    private static int link(SettingsColumn col, String name, String part, int X, int yy, int cw, int mx, int my) {
        boolean over = mx >= X && my >= yy && mx < X + cw && my < yy + 14 && col.inside(mx, my);
        Draw.button(X, yy, cw, 14, I18n.format("baseplanner.guide." + name), false, over, true);
        col.area("guide:" + name, X, yy, cw, 14, () -> {
            boolean open;
            try {
                open = Sys.openURL(GUIDE + part);
            } catch (Throwable t) {
                open = false;
            }
            if (!open) GuiScreen.setClipboardString(GUIDE + part);
        }, null);
        return yy + 18;
    }

    private static int performance(SettingsColumn col, int X, int yy, int cw, int mx, int my) {
        yy = check(
            col,
            "perf:autoBuild",
            I18n.format("baseplanner.perf.autoBuild"),
            ClientConfig.autoBuild,
            X,
            yy,
            cw,
            () -> {
                ClientConfig.autoBuild = !ClientConfig.autoBuild;
                ClientConfig.turnedOn = ClientConfig.autoBuild;
                ClientConfig.save();
            });
        yy = note(I18n.format("baseplanner.perf.autoBuildHow"), X + 12, yy, cw - 12, Theme.MUTE);
        if (ClientConfig.autoBuild) yy = stepper(
            col,
            "perf:delay",
            I18n.format("baseplanner.perf.delay", String.format(Locale.ROOT, "%.2f", ClientConfig.buildDelay / 20.0)),
            DELAYS,
            ClientConfig.buildDelay,
            v -> ClientConfig.buildDelay = v,
            X,
            yy,
            cw,
            mx,
            my);
        yy = check(col, "perf:spin", I18n.format("baseplanner.perf.spin"), ClientConfig.spin, X, yy, cw, () -> {
            ClientConfig.spin = !ClientConfig.spin;
            ClientConfig.save();
        });
        yy = stepper(
            col,
            "perf:max3d",
            ClientConfig.maxBlocks3d == 0 ? I18n.format("baseplanner.perf.max3dOff")
                : I18n.format("baseplanner.perf.max3d", String.format(Locale.ROOT, "%,d", ClientConfig.maxBlocks3d)),
            MAX_3D,
            ClientConfig.maxBlocks3d,
            v -> ClientConfig.maxBlocks3d = v,
            X,
            yy,
            cw,
            mx,
            my);
        return note(I18n.format("baseplanner.perf.file"), X, yy + 2, cw, Theme.MUTE);
    }

    private static int check(SettingsColumn col, String name, String label, boolean on, int X, int yy, int cw,
        Runnable flip) {
        Draw.checkBox(X, yy + 1, on);
        int ly = yy;
        for (String l : Draw.wrap(label, cw - 14)) {
            Draw.font()
                .drawString(l, X + 13, ly + 2, Theme.INK);
            ly += 10;
        }
        col.area(name, X, yy, cw, ly - yy + 2, flip, null);
        return ly + 4;
    }

    // a value picked from steps with - and +
    private static int stepper(SettingsColumn col, String name, String label, int[] steps, int value,
        java.util.function.IntConsumer set, int X, int yy, int cw, int mx, int my) {
        int at = 0;
        for (int i = 0; i < steps.length; i++) if (steps[i] <= value) at = i;
        final int i0 = at;
        int bx = X;
        for (int d = -1; d <= 1; d += 2) {
            int to = i0 + d;
            boolean on = to >= 0 && to < steps.length, over = mx >= bx && my >= yy && mx < bx + 14 && my < yy + 14;
            Draw.button(bx, yy, 14, 14, d < 0 ? "-" : "+", false, over && col.inside(mx, my), on);
            col.area(name + (d < 0 ? ":less" : ":more"), bx, yy, 14, 14, on ? () -> {
                set.accept(steps[to]);
                ClientConfig.save();
            } : null, null);
            bx += 16;
        }
        int ly = yy + 3;
        for (String l : Draw.wrap(label, cw - (bx - X) - 4)) {
            Draw.font()
                .drawString(l, bx + 3, ly, Theme.INK);
            ly += 10;
        }
        return Math.max(yy + 18, ly + 4);
    }

    private static int note(String text, int X, int yy, int cw, int colour) {
        for (String l : Draw.wrap(text, cw)) {
            Draw.font()
                .drawString(l, X, yy, colour);
            yy += 10;
        }
        return yy + 3;
    }
}
