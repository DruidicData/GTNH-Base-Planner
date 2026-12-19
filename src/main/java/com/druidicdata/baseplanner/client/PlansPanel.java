package com.druidicdata.baseplanner.client;

import java.text.DateFormat;
import java.util.Date;
import java.util.List;

import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.gui.GuiScreen;
import net.minecraft.client.resources.I18n;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.engine.ShareCode;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

/**
 * The Plans section (MOD-PLAN.md §3.6): save the plan under a name, the saved plans to open, duplicate, rename or
 * delete (the website's project files, in baseplanner/plans/), and share codes both ways: Copy share link puts the
 * website's own share link on the clipboard, and Paste share link takes a link or a bare code from the website or
 * another player.
 */
final class PlansPanel {

    interface Actions {

        Session session();

        /** Makes a plan (settings JSON, from a file or a code) the current plan, with Undo back to the one before. */
        void openPlan(String json, String name, String said);

        void say(String text);

        void fail(String text);
    }

    private final Actions act;
    private String name; // the name box
    private String selected; // the saved plan picked in the list
    private String confirm; // "delete:<name>" or "save:<name>" after a first click
    private List<Plans.Entry> list;
    private long listAt;

    PlansPanel(Actions act) {
        this.act = act;
    }

    /** The section's groups, for the settings column. */
    static JsonArray groups() {
        JsonArray g = new JsonArray();
        g.add(group("baseplanner.plans.this", "planSave"));
        g.add(group("baseplanner.plans.share", "planShare"));
        g.add(group("baseplanner.plans.saved", "planList"));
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
    int custom(SettingsColumn col, String key, int X, int yy, int cw, int mx, int my) {
        switch (key) {
            case "planSave":
                return save(col, X, yy, cw, mx, my);
            case "planShare":
                return share(col, X, yy, cw, mx, my);
            case "planList":
                return list(col, X, yy, cw, mx, my);
            default:
                return -1;
        }
    }

    private Session s() {
        return act.session();
    }

    private String defaultName() {
        if (!s().planName()
            .isEmpty()) return s().planName();
        return s().settings() == null ? "base" : Placement.baseName(s().settings());
    }

    // the plan's name (type a new one), and Save
    private int save(SettingsColumn col, int X, int yy, int cw, int mx, int my) {
        if (name == null) name = defaultName();
        String now = s().planName()
            .isEmpty() ? I18n.format("baseplanner.plans.unsaved") : s().planName();
        yy = note(I18n.format("baseplanner.plans.current", now), X, yy, cw, Theme.INK);
        yy = col.textBox("plans:name", name, X, yy, cw, v -> {
            name = Plans.clean(v);
            confirm = null;
        }) + 4;
        String n = Plans.clean(name);
        boolean replacing = s().plans.exists(n) && !n.equals(s().planName());
        String label = ("save:" + n).equals(confirm) ? I18n.format("baseplanner.plans.saveAgain", n)
            : I18n.format("baseplanner.plans.save");
        yy = button(col, "plans:save", label, true, s().settings() != null, X, yy, cw, mx, my, () -> {
            // the name as it is now: a name just typed is committed by this same click
            String n2 = Plans.clean(name);
            if (n2.isEmpty()) return;
            saveAs(n2);
        });
        if (replacing && !("save:" + n).equals(confirm))
            yy = note(I18n.format("baseplanner.plans.exists", n), X, yy, cw, Theme.MUTE);
        return yy + 2;
    }

    private void saveAs(String n) {
        boolean replacing = s().plans.exists(n) && !n.equals(s().planName());
        {
            if (replacing && !("save:" + n).equals(confirm)) {
                confirm = "save:" + n; // a different plan has that name: a second press replaces it
                return;
            }
            confirm = null;
            try {
                s().plans.save(n, s().settings());
                s().setPlanName(n);
                selected = n;
                listAt = 0;
                act.say(I18n.format("baseplanner.plans.savedAs", n));
            } catch (Exception e) {
                BasePlanner.LOG.warn("Could not save the plan", e);
                act.fail(I18n.format("baseplanner.plans.failed", e.getMessage()));
            }
        }
    }

    // share codes both ways
    private int share(SettingsColumn col, int X, int yy, int cw, int mx, int my) {
        yy = note(I18n.format("baseplanner.plans.shareHow"), X, yy, cw, Theme.MUTE);
        yy = button(
            col,
            "plans:copy",
            I18n.format("baseplanner.plans.copy"),
            false,
            s().settings() != null,
            X,
            yy,
            cw,
            mx,
            my,
            () -> {
                GuiScreen.setClipboardString(ShareCode.link(s().settings()));
                act.say(I18n.format("baseplanner.plans.copied"));
            });
        yy = button(
            col,
            "plans:paste",
            I18n.format("baseplanner.plans.paste"),
            false,
            true,
            X,
            yy,
            cw,
            mx,
            my,
            () -> paste(GuiScreen.getClipboardString()));
        return yy + 2;
    }

    /** The row of a saved plan in the list as last drawn, or -1 (for the autotest). */
    int row(String n) {
        if (list == null) return -1;
        for (int i = 0; i < list.size(); i++) if (list.get(i).name.equals(n)) return i;
        return -1;
    }

    /** Opens the plan in a share link or code (from the clipboard, or the autotest). */
    void paste(String text) {
        String json;
        try {
            json = ShareCode.decode(text);
            if (!new JsonParser().parse(json)
                .isJsonObject()) throw new IllegalArgumentException("not a plan");
        } catch (RuntimeException e) {
            act.fail(I18n.format("baseplanner.plans.notCode"));
            return;
        }
        act.openPlan(json, "", I18n.format("baseplanner.plans.pasted"));
    }

    // the saved plans: pick one, then open, duplicate, rename (to the name above) or delete it
    private int list(SettingsColumn col, int X, int yy, int cw, int mx, int my) {
        FontRenderer f = Draw.font();
        long now = System.currentTimeMillis();
        if (list == null || now - listAt > 2000) { // the folder can change outside the game
            list = s().plans.list();
            listAt = now;
        }
        if (list.isEmpty()) return note(
            I18n.format(
                "baseplanner.plans.none",
                s().plans.folder()
                    .getPath()),
            X,
            yy,
            cw,
            Theme.MUTE);
        boolean have = false;
        for (Plans.Entry e : list) if (e.name.equals(selected)) have = true;
        if (!have) selected = null;
        if (selected != null) {
            String sel = selected;
            int bx = X;
            String[][] acts = { { "open", "pri" }, { "duplicate", "" }, { "rename", "" }, { "delete", "" } };
            for (String[] a : acts) {
                String l = "delete".equals(a[0]) && ("delete:" + sel).equals(confirm)
                    ? I18n.format("baseplanner.plans.deleteAgain")
                    : I18n.format("baseplanner.plans." + a[0]);
                int bw = f.getStringWidth(l) + 10;
                if (bx + bw > X + cw && bx > X) {
                    bx = X;
                    yy += 17;
                }
                boolean over = mx >= bx && my >= yy && mx < bx + bw && my < yy + 14 && col.inside(mx, my);
                Draw.button(bx, yy, bw, 14, l, !a[1].isEmpty(), over, true);
                col.area(
                    "plans:" + a[0],
                    bx,
                    yy,
                    bw,
                    14,
                    () -> listAction(a[0], sel),
                    "rename".equals(a[0]) ? Draw.wrap(I18n.format("baseplanner.plans.renameHow"), 200) : null);
                bx += bw + 3;
            }
            yy += 19;
        }
        DateFormat df = DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT);
        int i = 0;
        for (Plans.Entry e : list) {
            boolean on = e.name.equals(selected), cur = e.name.equals(s().planName());
            boolean over = mx >= X && my >= yy && mx < X + cw && my < yy + 22 && col.inside(mx, my);
            if (on || over) Draw.rect(X - 2, yy - 1, cw + 4, 22, on ? Theme.PLATE : Theme.alpha(Theme.PLATE, 140));
            if (on) Draw.rect(X - 2, yy - 1, 2, 22, Theme.GLOW);
            f.drawString(
                Draw.fit((cur ? "\u25b8 " : "") + e.name, cw - 4),
                X + 2,
                yy + 1,
                cur ? Theme.GLOW : Theme.INK);
            String about = (e.about == null ? I18n.format("baseplanner.plans.unreadable") : e.about) + "  \u00b7  "
                + df.format(new Date(e.modified));
            Draw.small(Draw.fitSmall(about, cw - 4), X + 2, yy + 12, Theme.MUTE);
            String n = e.name;
            col.area("plans:row:" + i++, X - 2, yy - 1, cw + 4, 22, () -> {
                selected = n;
                confirm = null;
                name = n;
            }, null);
            yy += 23;
        }
        return yy;
    }

    private void listAction(String what, String sel) {
        try {
            switch (what) {
                case "open":
                    act.openPlan(s().plans.read(sel), sel, I18n.format("baseplanner.plans.opened", sel));
                    break;
                case "duplicate": {
                    String n = s().plans.duplicate(sel);
                    selected = n;
                    name = n;
                    act.say(I18n.format("baseplanner.plans.duplicated", sel, n));
                    break;
                }
                case "rename": {
                    String to = Plans.clean(name); // as typed: this click commits the box
                    if (to.isEmpty() || to.equals(sel)) {
                        act.fail(I18n.format("baseplanner.plans.renameHow"));
                        return;
                    }
                    s().plans.rename(sel, to);
                    if (sel.equals(s().planName())) s().setPlanName(to);
                    selected = to;
                    act.say(I18n.format("baseplanner.plans.renamed", sel, to));
                    break;
                }
                case "delete":
                    if (!("delete:" + sel).equals(confirm)) {
                        confirm = "delete:" + sel; // a second press deletes
                        return;
                    }
                    s().plans.delete(sel);
                    if (sel.equals(s().planName())) s().setPlanName("");
                    selected = null;
                    act.say(I18n.format("baseplanner.plans.deleted", sel));
                    break;
                default:
            }
            confirm = null;
            listAt = 0;
        } catch (Exception e) {
            BasePlanner.LOG.warn("Plans: {} {} failed", what, sel, e);
            act.fail(
                I18n.format(
                    "rename".equals(what) && "taken".equals(e.getMessage()) ? "baseplanner.plans.taken"
                        : "baseplanner.plans.failed",
                    e.getMessage()));
        }
    }

    private static int note(String text, int X, int yy, int cw, int colour) {
        for (String l : Draw.wrap(text, cw)) {
            Draw.font()
                .drawString(l, X, yy, colour);
            yy += 10;
        }
        return yy + 3;
    }

    private static int button(SettingsColumn col, String name, String label, boolean primary, boolean on, int X, int yy,
        int cw, int mx, int my, Runnable click) {
        int bw = Math.min(
            cw,
            Math.max(
                110,
                Draw.font()
                    .getStringWidth(label) + 12));
        boolean over = mx >= X && my >= yy && mx < X + bw && my < yy + 15 && col.inside(mx, my);
        Draw.button(X, yy, bw, 15, Draw.fit(label, bw - 6), primary, over, on);
        col.area(name, X, yy, bw, 15, on ? click : null, null);
        return yy + 18;
    }
}
