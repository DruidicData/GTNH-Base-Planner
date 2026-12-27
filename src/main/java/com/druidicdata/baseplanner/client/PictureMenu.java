package com.druidicdata.baseplanner.client;

import java.io.File;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.gui.ScaledResolution;
import net.minecraft.client.resources.I18n;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

/**
 * The Plan, Details and Tiles sections as pictures, like the website's: a drawing of a building or a room to pick a
 * part from (Plan: the layout, and buttons for its parts), the part's settings with a small picture of the choice in
 * use, and a gallery with a picture of every choice. What there is to show comes from the core (menus(), the planner's
 * menuform.js), so a new design on the website appears here with the next core and its picture. Drawn inside
 * {@link SettingsColumn}s, which scroll, clip and take the mouse; plain controls (sliders, the drawing grid) are
 * theirs.
 */
final class PictureMenu {

    /** What the menus ask of the screen. */
    interface Host extends SettingsColumn.Actions {

        /** A choice made in a gallery or with a switch. */
        void pickMenu(JsonObject op);

        /** A file read as a piece of the plan's own, for that setting; a 3D model is made so many blocks long. */
        void addOwn(String key, File file, int blocks);

        void dropOwn(String id);

        /** Where schematics are kept: the game's folder, and WorldEdit's. */
        File[] folders();

        /** A control of the settings form, by its setting; null if the form has none. */
        JsonObject control(String key);

        /** The notes that fold into an "i", by setting. */
        Map<String, String> notes();

        JsonObject plan();

        /**
         * A choice for the rooms picked, as a menu's setting ({@link RoomsPanel#item}); null when there is none for
         * them.
         */
        JsonObject roomItem(String key);

        void pickRoom(String key, String value);

        /** A menu's section shown (More in Tiles, a setting found). */
        void section(String key);
    }

    private static final String[] TABS = { "plan", "details", "tiles" };
    static final String ROW = "menu-row:", HERO = "menu-hero", CARDS = "menu-cards", TAB = "menu:", ROOMS = "rooms";
    // the part looked at in each section, kept while the game runs (as the section is)
    private static final Map<String, String> PART = new HashMap<>();
    private static final Map<String, String> FIRST = new HashMap<>();
    static {
        PART.put("tiles", "walls");
        PART.put("details", "floors");
        PART.put("plan", "rooms");
        FIRST.put("castle", "castle");
        FIRST.put("pyramid", "pyrOut");
        FIRST.put("tomb", "tomb");
        FIRST.put("necropolis", "necro");
        FIRST.put("pavilion", "pav");
    }

    final Pictures pictures = new Pictures();
    /** The gallery's large picture, when it stays in view, and its choices. */
    final SettingsColumn head, body;
    private final Host host;
    private JsonObject menus;
    private String tab, key; // the gallery's setting, or null
    private String[] over, pointed; // the choice under the mouse, in this frame and the last: {setting, value}
    private String family = "", look = "";
    private boolean side, pinned;
    /** What to say about the piece of your own read last. */
    String ownNote = "";
    private List<File> files; // to pick one from, while the list is open
    private final Map<String, Integer> blocks = new HashMap<>(); // how long a 3D model is made, by setting
    // the section and setting whose gallery has each setting, and the words each can be found by
    private final Map<String, String[]> galleries = new HashMap<>();
    private final Map<String, String> words = new HashMap<>();

    PictureMenu(Host host) {
        this.host = host;
        head = new SettingsColumn(host);
        body = new SettingsColumn(host);
    }

    void use(JsonObject menus) {
        this.menus = menus;
        galleries.clear();
        words.clear();
        if (menus != null) for (String t : TABS) if (menus.has(t)) learn(t);
        settle();
    }

    private void learn(String t) {
        java.util.Set<String> listed = new java.util.HashSet<>();
        for (JsonElement p : SettingsColumn.arr(menu(t), "parts")) listed.addAll(strings(p.getAsJsonObject(), "keys"));
        listed.add("style");
        for (Map.Entry<String, JsonElement> e : menu(t).getAsJsonObject("items")
            .entrySet()) {
            JsonObject i = e.getValue()
                .getAsJsonObject();
            if (listed.contains(e.getKey())) {
                galleries.put(e.getKey(), new String[] { t, e.getKey() });
                for (String s : strings(i, "subs"))
                    if (item(t, s) != null) galleries.putIfAbsent(s, new String[] { t, e.getKey() });
            }
            StringBuilder b = new StringBuilder();
            b.append(SettingsColumn.str(i, "full"))
                .append(' ')
                .append(SettingsColumn.str(i, "label"))
                .append(' ')
                .append(SettingsColumn.str(i, "help"));
            for (JsonElement c : SettingsColumn.arr(i, "choices")) b.append(' ')
                .append(at(c, 1))
                .append(' ')
                .append(at(c, 2));
            words.put(
                e.getKey(),
                b.toString()
                    .toLowerCase(Locale.ROOT));
        }
    }

    boolean has(String section) {
        return menus != null && menus.has(section);
    }

    boolean galleryOpen() {
        return key != null;
    }

    /** The setting the gallery shows, or null. */
    String shown() {
        return key;
    }

    /** Every gallery there is now, as {section, setting}, in order (for the autotest). */
    List<String[]> all() {
        List<String[]> out = new ArrayList<>();
        if (menus != null) for (String t : TABS) {
            if ("plan".equals(t)) out.add(new String[] { t, "style" });
            for (JsonElement p : SettingsColumn.arr(menu(t), "parts"))
                for (String k : strings(p.getAsJsonObject(), "keys")) out.add(new String[] { t, k });
        }
        return out;
    }

    void begin() {
        head.begin();
        body.begin();
        pictures.frame();
        pointed = over;
        over = null;
    }

    /** Whether the large picture stays in view above the choices. */
    boolean pinned() {
        return key != null && pinned;
    }

    void closeGallery() {
        key = null;
        body.closeAll();
    }

    // ------------------------------------------------------------------------------------------------- the data

    private JsonObject menu(String t) {
        return menus.getAsJsonObject(t);
    }

    private JsonObject item(String t, String k) {
        if (ROOMS.equals(t)) return host.roomItem(k);
        JsonElement e = menu(t).getAsJsonObject("items")
            .get(k);
        return e == null ? null : e.getAsJsonObject();
    }

    private static List<String> strings(JsonObject o, String k) {
        List<String> out = new ArrayList<>();
        for (JsonElement e : SettingsColumn.arr(o, k)) out.add(e.getAsString());
        return out;
    }

    private JsonObject part(String t) {
        JsonArray ps = SettingsColumn.arr(menu(t), "parts");
        for (JsonElement p : ps)
            if (SettingsColumn.is(p.getAsJsonObject(), "id", PART.get(t))) return p.getAsJsonObject();
        return ps.get(0)
            .getAsJsonObject();
    }

    private JsonObject partWith(String t, String k) {
        for (JsonElement p : SettingsColumn.arr(menu(t), "parts"))
            if (strings(p.getAsJsonObject(), "keys").contains(k)) return p.getAsJsonObject();
        return null;
    }

    /** The section and setting whose gallery has this one ({section, setting}), or null when no gallery has it. */
    String[] galleryOf(String k) {
        return galleries.get(k);
    }

    /** A section's settings whose name, explanation or choices have the words looked for, as rows of its list. */
    List<JsonObject> found(String t, String q) {
        List<JsonObject> out = new ArrayList<>();
        if (has(t)) for (Map.Entry<String, JsonElement> e : menu(t).getAsJsonObject("items")
            .entrySet())
            if (galleries.containsKey(e.getKey()) && words.get(e.getKey())
                .contains(q)) out.add(custom(ROW + t + ":" + e.getKey()));
        return out;
    }

    private static String at(JsonElement choice, int n) {
        return choice.getAsJsonArray()
            .get(n)
            .getAsString();
    }

    private static String sentence(String s) {
        return s.isEmpty() ? s : Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    private static JsonElement choice(JsonObject i, String value) {
        JsonArray cs = SettingsColumn.arr(i, "choices");
        for (JsonElement c : cs) if (at(c, 0).equals(value)) return c;
        return cs.get(0);
    }

    // the gallery's setting may have gone with a change (another layout, a detail turned off): the part's first, then
    private void settle() {
        if (menus == null) {
            key = null;
            return;
        }
        if (key == null || "style".equals(key) || ROOMS.equals(tab)) return;
        if (!menus.has(tab)) key = null;
        else if (item(tab, key) == null || partWith(tab, key) == null) {
            List<String> ks = strings(part(tab), "keys");
            key = ks.isEmpty() ? null : ks.get(0);
        }
    }

    // ------------------------------------------------------------------------------------------------- what is done

    /** Opens a setting's gallery. */
    void open(String t, String k) {
        if (menus == null || !ROOMS.equals(t) && !has(t) || item(t, k) == null) return; // (gone with a change that has
                                                                                        // just been made)
        if (!k.equals(key)) {
            body.toTop();
            family = look = "";
            files = null;
            ownNote = "";
        }
        body.closeAll();
        tab = t;
        key = k;
        JsonObject p = ROOMS.equals(t) ? null : partWith(t, k);
        if (p != null) PART.put(t, SettingsColumn.str(p, "id"));
    }

    /** Shows a part's settings; with the gallery open, it goes to that part's first. */
    void show(String t, String id) {
        PART.put(t, id);
        if (key == null) return;
        List<String> ks = strings(part(t), "keys");
        if (ks.isEmpty()) closeGallery();
        else open(t, ks.get(0));
    }

    /** Previous or Next: another setting of the same part. */
    void step(int d) {
        if (key == null || "style".equals(key) || ROOMS.equals(tab)) return;
        List<String> ks = strings(part(tab), "keys");
        if (ks.size() > 1) open(tab, ks.get(Math.floorMod(ks.indexOf(key) + d, ks.size())));
    }

    private void pick(String k, String value) {
        if (ROOMS.equals(tab)) {
            host.pickRoom(k, value);
            return;
        }
        if ("style".equals(k) && !value.equals(SettingsColumn.str(item("plan", k), "value")))
            PART.put("plan", FIRST.getOrDefault(value, "rooms"));
        JsonObject op = new JsonObject();
        op.addProperty("key", k);
        op.addProperty("value", value);
        host.pickMenu(op);
    }

    private void toggle(String k, JsonObject i) {
        pick(k, String.valueOf(!"true".equals(SettingsColumn.str(i, "value"))));
    }

    // ------------------------------------------------------------------------------------------------- drawing

    /** A section as groups for a {@link SettingsColumn}, whose custom controls {@link #draw} draws. */
    static JsonArray group(String... keys) {
        JsonObject g = new JsonObject();
        JsonArray items = new JsonArray(), out = new JsonArray();
        g.addProperty("label", "");
        for (String k : keys) items.add(custom(k));
        g.add("items", items);
        out.add(g);
        return out;
    }

    static JsonObject custom(String k) {
        JsonObject i = new JsonObject();
        i.addProperty("type", "custom");
        i.addProperty("key", k);
        return i;
    }

    /** Draws one of the menus' own controls; -1 when k isn't one. */
    int draw(SettingsColumn c, String k, int X, int y, int w, int mx, int my) {
        if (!k.startsWith("menu") || menus == null) return -1;
        Pen p = new Pen(c, X, w, mx, my);
        if (k.startsWith(TAB)) return section(p, k.substring(TAB.length()), y);
        if (k.startsWith(ROW)) {
            String[] a = k.split(":");
            return item(a[1], a[2]) == null ? y : row(p, a[1], a[2], y);
        }
        if (key == null) return y;
        if (HERO.equals(k)) return hero(p, y);
        return CARDS.equals(k) ? choices(p, y) : -1;
    }

    // where one of these is drawn: the column it is in, its left edge and width, and the mouse
    private static final class Pen {

        final SettingsColumn c;
        final int X, w, mx, my;
        final FontRenderer f = Draw.font();

        Pen(SettingsColumn c, int X, int w, int mx, int my) {
            this.c = c;
            this.X = X;
            this.w = w;
            this.mx = mx;
            this.my = my;
        }

        boolean over(int x, int y, int bw, int bh) {
            return mx >= x && my >= y && mx < x + bw && my < y + bh && c.inside(mx, my) && c.dropdown() == null;
        }

        void lock(Host host, String label, boolean locked, int x, int y, String... keys) {
            Draw.padlock(x, y, locked ? "all" : "off");
            List<String> ks = java.util.Arrays.asList(keys);
            c.area(
                "lock:" + keys[0],
                x - 2,
                y - 2,
                9,
                11,
                () -> host.lock(ks),
                tip(I18n.format(locked ? "baseplanner.form.unlock" : "baseplanner.form.lock")));
        }
    }

    private static List<String> tip(String s) {
        return s == null || s.isEmpty() ? null : Draw.wrap(s, 220);
    }

    // a title with its text under it, as the page's info notes
    private static List<String> tip(String title, String text) {
        if (text.isEmpty()) return null;
        List<String> out = new ArrayList<>(Draw.wrap("\u00a7e" + title, 220));
        out.addAll(Draw.wrap(text, 220));
        return out;
    }

    // at most n lines, the last cut with ... when there is more
    private static List<String> lines(String s, int w, int n) {
        List<String> l = Draw.wrap(s, w), out = new ArrayList<>();
        if (n <= 0) return out;
        for (int i = 0; i < Math.min(n, l.size()); i++) out.add(l.get(i));
        if (l.size() > n) {
            StringBuilder rest = new StringBuilder(l.get(n - 1));
            for (int i = n; i < l.size(); i++) rest.append(' ')
                .append(l.get(i));
            out.set(n - 1, Draw.fit(rest.toString(), w));
        }
        for (int i = 0; i < out.size(); i++) out.set(i, Draw.fit(out.get(i), w));
        return out;
    }

    private static int scale() {
        Minecraft mc = Minecraft.getMinecraft();
        return new ScaledResolution(mc, mc.displayWidth, mc.displayHeight).getScaleFactor();
    }

    // a choice's picture; your own pattern as drawn; "?" where each seed picks
    private void example(String k, JsonObject i, String value, int x, int y, int w, int h, boolean large) {
        String name = at(choice(i, value), 3);
        if (name.startsWith("own-")) { // (the building's, a piece of your own)
            Draw.rect(x, y, w, h, Theme.WELL);
            piece(name, x, y, w, h);
            return;
        }
        if (!name.isEmpty()) {
            if (large) pictures.drawLarge(name, x, y, w, h);
            else pictures.draw(name, x, y, w, h, w * scale());
            return;
        }
        Draw.rect(x, y, w, h, Theme.WELL);
        if (value.startsWith("own-")) {
            piece(value, x, y, w, h);
            return;
        }
        if (!"own".equals(value)) {
            Draw.font()
                .drawString("?", x + (w - 5) / 2, y + (h - 7) / 2, Theme.MUTE);
            return;
        }
        JsonObject d = host.control(k + "Drawing");
        String grid = SettingsColumn.str(d, "drawing");
        if (grid.length() != 256) return;
        Map<Character, Integer> colours = new HashMap<>();
        for (JsonElement e : SettingsColumn.arr(d, "inks")) {
            String hex = SettingsColumn.str(e.getAsJsonObject(), "color");
            colours.put(
                SettingsColumn.str(e.getAsJsonObject(), "ink")
                    .charAt(0),
                hex.isEmpty() ? 0xFFA9ADB0 : 0xFF000000 | Integer.parseInt(hex, 16));
        }
        double cell = h / 32.0;
        Draw.quads();
        for (int r = 0; r < 32; r++) for (int q = 0; q * cell < w; q++) Draw.quad(
            x + q * cell,
            y + r * cell,
            Math.min(x + w, x + (q + 1) * cell),
            y + (r + 1) * cell,
            colours.getOrDefault(grid.charAt((q & 15) + 16 * (r & 15)), 0xFFA9ADB0));
        Draw.quadsEnd();
    }

    // a piece of your own, as the core drew it
    private void piece(String value, int x, int y, int w, int h) {
        for (JsonElement e : SettingsColumn.arr(menus, "own")) {
            JsonObject o = e.getAsJsonObject();
            if (!SettingsColumn.is(o, "key", value)) continue;
            int pw = o.get("w")
                .getAsInt(),
                ph = o.get("h")
                    .getAsInt();
            String dots = SettingsColumn.str(o, "dots");
            JsonArray cs = SettingsColumn.arr(o, "colours");
            int[] colours = new int[cs.size()];
            for (int i = 0; i < colours.length; i++) colours[i] = 0xFF000000 | Integer.parseInt(
                cs.get(i)
                    .getAsString(),
                16);
            double s = Math.min(w / (double) pw, h / (double) ph), left = x + (w - pw * s) / 2,
                top = y + (h - ph * s) / 2;
            Draw.quads();
            for (int j = 0; j < ph; j++) for (int i = 0; i < pw;) { // (a run of one colour at a time)
                char c = dots.charAt(i + pw * j);
                int from = i;
                while (i < pw && dots.charAt(i + pw * j) == c) i++;
                if (c != ' ')
                    Draw.quad(left + from * s, top + j * s, left + i * s, top + (j + 1) * s, colours[c - '0']);
            }
            Draw.quadsEnd();
            return;
        }
    }

    // the plan's own pieces: a file to add, how large a 3D model is made, and those there are
    private int own(Pen p, int y) {
        Draw.rect(p.X, y + 1, p.w, 1, Theme.RULE);
        y += 6;
        p.f.drawStringWithShadow(I18n.format("baseplanner.menu.own"), p.X, y, Theme.INK);
        y += 12;
        for (String l : Draw.wrap(I18n.format("baseplanner.menu.own.tip"), p.w)) {
            p.f.drawString(l, p.X, y, Theme.MUTE);
            y += 10;
        }
        y += 2;
        int n = size(), x = p.X;
        x += chip(p, "own:add", I18n.format("baseplanner.menu.own.add"), files != null, x, y, () -> {
            if (files != null) files = null;
            else find();
        }) + 6;
        String models = I18n.format("baseplanner.menu.own.models", n);
        if (x + 32 + Draw.smallWidth(models) > p.X + p.w) {
            x = p.X;
            y += 14;
        }
        x += chip(p, "own:less", "-", false, x, y, () -> blocks.put(key, Math.max(1, size() - 1))) + 2;
        x += chip(p, "own:more", "+", false, x, y, () -> blocks.put(key, Math.min(24, size() + 1))) + 4;
        Draw.small(models, x, y + (Draw.halfText() ? 4 : 2), Theme.MUTE);
        y += 16;
        if (files != null) {
            if (files.isEmpty()) for (String l : Draw.wrap(I18n.format("baseplanner.menu.own.none"), p.w)) {
                p.f.drawString(l, p.X, y, Theme.MUTE);
                y += 10;
            }
            for (File f : files) {
                boolean hover = p.over(p.X, y, p.w, 12);
                Draw.rect(p.X, y, p.w, 12, hover ? Theme.LO : Theme.WELL);
                p.f.drawString(Draw.fit(f.getName(), p.w - 8), p.X + 4, y + 2, hover ? Theme.GLOW : Theme.INK);
                p.c.area("own:file:" + f.getName(), p.X, y, p.w, 12, () -> {
                    files = null;
                    host.addOwn(key, f, size());
                }, tip(f.getPath()));
                y += 13;
            }
            y += 3;
        }
        if (!ownNote.isEmpty()) {
            for (String l : Draw.wrap(ownNote, p.w)) {
                p.f.drawString(l, p.X, y, Theme.GLOW);
                y += 10;
            }
            y += 3;
        }
        List<String[]> of = new ArrayList<>();
        for (JsonElement e : SettingsColumn.arr(menus, "own")) of.add(
            new String[] { SettingsColumn.str(e.getAsJsonObject(), "id"),
                I18n.format("baseplanner.menu.own.drop", SettingsColumn.str(e.getAsJsonObject(), "name")) });
        return of.isEmpty() ? y : chips(p, "own:drop:", of, "", y, id -> {
            ownNote = "";
            host.dropOwn(id);
        });
    }

    /** Scrolls to it with its files listed, for the autotest. */
    void toOwn() {
        find();
        body.toEnd();
    }

    private int size() {
        return blocks.getOrDefault(key, "monument".equals(key) ? 12 : 3);
    }

    // the files that can be read, the newest first
    private void find() {
        files = new ArrayList<>();
        for (File d : host.folders()) {
            File[] in = d.listFiles(
                (dir, n) -> n.toLowerCase(Locale.ROOT)
                    .matches(".*\\.(schematic|obj|stl|vox)"));
            if (in != null) files.addAll(java.util.Arrays.asList(in));
        }
        Map<File, Long> when = new HashMap<>();
        for (File f : files) when.put(f, f.lastModified());
        files.sort((a, b) -> Long.compare(when.get(b), when.get(a)));
        if (files.size() > 40) files = new ArrayList<>(files.subList(0, 40));
    }

    /** A room's choice in use, drawn small in the Rooms section. */
    void example(JsonObject i, int x, int y, int w, int h) {
        example("", i, SettingsColumn.str(i, "value"), x, y, w, h, false);
    }

    private void switchAt(Pen p, String k, JsonObject i, int x, int y) {
        boolean on = "true".equals(SettingsColumn.str(i, "value"));
        Draw.rect(x, y, 17, 9, 0xFF000000);
        Draw.rect(x + 1, y + 1, 15, 7, on ? Theme.GLOW : Theme.WELL);
        Draw.rect(on ? x + 10 : x + 2, y + 2, 5, 5, Theme.argb(on ? "pri-ink" : "btn-hi"));
        p.c.area("check:" + k, x - 1, y - 2, 19, 13, () -> toggle(k, i), null);
    }

    private static int chipWidth(String l) {
        return Draw.smallWidth(l.toUpperCase(Locale.ROOT)) + 8;
    }

    // a small button; gives its width
    private static int chip(Pen p, String name, String l, boolean on, int x, int y, Runnable click) {
        int w = chipWidth(l);
        chip(l, on, x, y, w, p.over(x, y, w, 12));
        p.c.area(name, x, y, w, 12, click, null);
        return w;
    }

    static void chip(String l, boolean on, int x, int y, int w, boolean over) {
        Draw.plate(x, y, w, 12, on, over);
        Draw.small(l, x + 4, y + (Draw.halfText() ? 4 : 2), Theme.argb(on ? "pri-ink" : "btn-ink"));
    }

    // a row of small buttons, on as many lines as they need; gives the y under it
    private int chips(Pen p, String name, List<String[]> of, String on, int y,
        java.util.function.Consumer<String> click) {
        int x = p.X;
        for (String[] o : of) {
            if (x > p.X && x + chipWidth(o[1]) > p.X + p.w) {
                x = p.X;
                y += 14;
            }
            x += chip(p, name + o[0], o[1], o[0].equals(on), x, y, () -> click.accept(o[0])) + 3;
        }
        return y + 16;
    }

    // ------------------------------------------------------------------------------------------------- a section

    private int section(Pen p, String t, int y) {
        JsonObject m = menu(t);
        if ("tiles".equals(t)) {
            y = art(p, t, modes(p, m, y)) + 1;
            y = list(p, t, y) + 4;
            if (!SettingsColumn.is(m, "mode", "off")) {
                y = plain(p, "detailAmount", y);
                y = plain(p, "detailLimit", y);
            }
            return y;
        }
        if ("details".equals(t)) {
            y = slopes(p, y);
            y = art(p, t, y) + 1;
            y = list(p, t, y) + 4;
            List<String> more = strings(part(t), "tiles");
            if (more.size() < 2) return y;
            Draw.plate(p.X, y, p.w, 23, false, p.over(p.X, y, p.w, 23));
            p.f.drawStringWithShadow(I18n.format("baseplanner.menu.moreTiles"), p.X + 6, y + 4, Theme.argb("btn-ink"));
            Draw.small(Draw.fitSmall(more.get(1), p.w - 20), p.X + 6, y + 14, Theme.MUTE);
            p.f.drawString(">", p.X + p.w - 10, y + 8, Theme.GLOW);
            p.c.area("more:tiles", p.X, y, p.w, 23, () -> {
                closeGallery();
                PART.put("tiles", more.get(0));
                host.section("tiles");
            }, null);
            return y + 27;
        }
        y = layout(p, y);
        for (String k : new String[] { "width", "length", "rooms" }) y = plain(p, k, y);
        JsonArray ps = SettingsColumn.arr(m, "parts");
        if (ps.size() > 1) {
            List<String[]> of = new ArrayList<>();
            for (JsonElement e : ps) of.add(
                new String[] { SettingsColumn.str(e.getAsJsonObject(), "id"),
                    SettingsColumn.str(e.getAsJsonObject(), "name") });
            y = chips(p, "part:", of, SettingsColumn.str(part(t), "id"), y + 2, id -> show(t, id));
        }
        return plain(p, "seed", list(p, t, y) + 4);
    }

    // a setting's own control (a slider, the seed, a pattern's grid), as the column draws it
    private int plain(Pen p, String k, int y) {
        JsonObject i = host.control(k);
        return i == null || SettingsColumn.bool(i, "hidden") ? y
            : p.c.item(i, host.plan(), host.notes(), p.X, y, p.w, p.mx, p.my);
    }

    // Fine detail: Off, Match theme or By hand
    private int modes(Pen p, JsonObject m, int y) {
        JsonObject i = host.control("fineDetail"), set = host.control("detailSet");
        if (i == null) return y;
        String label = SettingsColumn.str(i, "label");
        p.f.drawString(label, p.X, y, Theme.MUTE);
        int tw = p.f.getStringWidth(label);
        Draw.info(p.X + tw + 3, y);
        p.c.area("info:fineDetail", p.X, y - 1, tw + 11, 10, null, tip(label, SettingsColumn.str(i, "help")));
        boolean locked = SettingsColumn.bool(i, "locked") && (set == null || SettingsColumn.bool(set, "locked"));
        p.lock(host, label, locked, p.X + p.w - 6, y, "fineDetail", "detailSet");
        y += 11;
        int bw = p.w / 3, n = 0;
        for (String v : new String[] { "off", "theme", "own" }) {
            String l = I18n.format("baseplanner.menu.mode." + v);
            if (p.f.getStringWidth(l) + 6 > bw) l = I18n.format("baseplanner.menu.mode." + v + ".short");
            int x = p.X + n++ * bw;
            Draw.button(x, y, bw, 14, l, SettingsColumn.is(m, "mode", v), p.over(x, y, bw, 14), true);
            p.c.area("mode:" + v, x, y, bw, 14, () -> {
                JsonObject op = new JsonObject();
                op.addProperty("mode", v);
                host.pickMenu(op);
            }, tip(I18n.format("baseplanner.menu.mode." + v + ".tip")));
        }
        return y + 18;
    }

    private int slopes(Pen p, int y) {
        JsonObject i = host.control("shapes");
        if (i == null) return y;
        String label = Draw.fit(I18n.format("baseplanner.menu.slopes"), p.w - 40);
        p.f.drawString(label, p.X, y + 1, Theme.INK);
        int tw = p.f.getStringWidth(label);
        Draw.info(p.X + tw + 3, y + 1);
        p.c.area(
            "info:shapes",
            p.X,
            y,
            tw + 11,
            10,
            null,
            tip(SettingsColumn.str(i, "label"), I18n.format("baseplanner.menu.slopes.tip")));
        p.lock(host, label, SettingsColumn.bool(i, "locked"), p.X + p.w - 27, y + 1, "shapes");
        switchAt(p, "shapes", i, p.X + p.w - 18, y);
        return y + 14;
    }

    // Plan: the layout in use as a picture, with Change
    private int layout(Pen p, int y) {
        JsonObject i = item("plan", "style");
        String v = SettingsColumn.str(i, "value"), about = sentence(at(choice(i, v), 2));
        int iw = Math.min(110, Math.round(p.w * .44f)), ih = Math.round(iw * 2 / 3f), tx = p.X + iw + 7,
            nw = p.w - iw - 9;
        boolean on = "style".equals(key) || p.over(p.X, y, p.w, ih + 4);
        Draw.rect(p.X, y, p.w, ih + 4, on ? Theme.GLOW : Theme.LO);
        Draw.rect(p.X + 1, y + 1, p.w - 2, ih + 2, Theme.PLATE);
        example("style", i, v, p.X + 2, y + 2, iw, ih, true);
        p.f.drawStringWithShadow(Draw.fit(at(choice(i, v), 1), nw - 9), tx, y + 5, Theme.INK);
        int ty = y + 16;
        for (String l : lines(about, nw, (ih - 31) / 9)) {
            p.f.drawString(l, tx, ty, Theme.MUTE);
            ty += 9;
        }
        p.lock(host, SettingsColumn.str(i, "label"), SettingsColumn.bool(i, "locked"), p.X + p.w - 9, y + 5, "style");
        String change = I18n.format("baseplanner.menu.change");
        int bw = p.f.getStringWidth(change) + 8;
        Draw.button(tx, y + ih - 13, bw, 14, change, true, p.over(tx, y + ih - 13, bw, 14), true);
        p.c.area("about:style", tx, y + 15, nw, Math.max(0, ih - 29), null, tip(about));
        p.c.area("gal:style", p.X, y, p.w, ih + 4, () -> open("plan", "style"), null);
        return y + ih + 9;
    }

    // the drawing of a building or a room: its parts, each with how many of its settings are on
    private int art(Pen p, String t, int y) {
        JsonObject m = menu(t);
        int h = Math.min(Math.round(p.w * 206 / 320f), Math.round(p.c.h * .46f)), pw = Math.round(h * 320 / 206f),
            px = p.X + (p.w - pw) / 2;
        double r = h / 206.0;
        Draw.rect(p.X, y, p.w, h, 0xFF101A22);
        pictures.drawLarge(SettingsColumn.str(m, "art"), px, y, pw, h);
        JsonObject under = null, at = null;
        boolean in = p.over(px, y, pw, h);
        String sel = SettingsColumn.str(part(t), "id");
        for (JsonElement e : SettingsColumn.arr(m, "zones")) { // (the last drawn is on top, as on the page)
            JsonObject z = e.getAsJsonObject();
            if (in && inside(SettingsColumn.arr(z, "shapes"), (p.mx + .5 - px) / r, (p.my + .5 - y) / r)) under = z;
            if (SettingsColumn.is(z, "id", sel)) at = z;
        }
        if (under != null) outline(under, px, y, r, 0xFFFFFFFF);
        if (at != null) outline(at, px, y, r, Theme.GLOW);
        List<String> tip = null;
        for (JsonElement e : SettingsColumn.arr(m, "zones")) {
            JsonObject z = e.getAsJsonObject(), q = partOf(t, SettingsColumn.str(z, "id"));
            if (q == null) continue;
            int n = SettingsColumn.num(q, "n"), of = SettingsColumn.num(q, "of"),
                cx = (int) Math.round(px + SettingsColumn.num(z, "x") * r),
                cy = (int) Math.round(y + SettingsColumn.num(z, "y") * r);
            boolean on = z == at;
            String s = String.valueOf(n);
            int hw = p.f.getStringWidth(s) / 2 + 2;
            Draw.rect(cx - hw - 1, cy - 5, 2 * hw + 2, 11, 0xFF000000);
            Draw.rect(cx - hw, cy - 4, 2 * hw, 9, on ? Theme.GLOW : Theme.BAND);
            p.f.drawString(s, cx - hw + 2, cy - 3, on ? Theme.argb("pri-ink") : n > 0 ? Theme.GLOW : Theme.MUTE);
            if (z == under) tip = tip(
                SettingsColumn.str(q, "name") + ": "
                    + (of > 0 ? I18n.format("baseplanner.menu.on", n, of) : I18n.format("baseplanner.menu.nothing")));
        }
        p.c.area("art:" + t, px, y, pw, h, () -> {
            JsonObject z = null;
            for (JsonElement e : SettingsColumn.arr(m, "zones")) if (inside(
                SettingsColumn.arr(e.getAsJsonObject(), "shapes"),
                (p.c.clickX + .5 - px) / r,
                (p.c.clickY + .5 - y) / r)) z = e.getAsJsonObject();
            if (z != null) show(t, SettingsColumn.str(z, "id"));
        }, tip);
        return y + h + 5;
    }

    private JsonObject partOf(String t, String id) {
        for (JsonElement p : SettingsColumn.arr(menu(t), "parts"))
            if (SettingsColumn.is(p.getAsJsonObject(), "id", id)) return p.getAsJsonObject();
        return null;
    }

    private static double num(JsonElement point, int n) {
        return point.getAsJsonArray()
            .get(n)
            .getAsDouble();
    }

    static boolean inside(JsonArray shapes, double x, double y) {
        for (JsonElement s : shapes) if (insideOne(s.getAsJsonArray(), x, y)) return true;
        return false;
    }

    private static boolean insideOne(JsonArray line, double x, double y) {
        boolean in = false;
        for (int i = 0, j = line.size() - 1; i < line.size(); j = i++) {
            double xi = num(line.get(i), 0), yi = num(line.get(i), 1), xj = num(line.get(j), 0),
                yj = num(line.get(j), 1);
            if (yi > y != yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) in = !in;
        }
        return in;
    }

    private static void outline(JsonObject z, int px, int py, double r, int c) {
        Draw.lines();
        for (JsonElement s : SettingsColumn.arr(z, "shapes")) {
            JsonArray l = s.getAsJsonArray();
            for (int i = 0; i < l.size(); i++) {
                JsonElement a = l.get(i), b = l.get((i + 1) % l.size());
                Draw.line(px + num(a, 0) * r, py + num(a, 1) * r, px + num(b, 0) * r, py + num(b, 1) * r, 1, c);
            }
        }
        Draw.linesEnd();
    }

    private int list(Pen p, String t, int y) {
        JsonObject q = part(t);
        List<String> ks = strings(q, "keys"), other = strings(q, "plain");
        p.f.drawStringWithShadow(SettingsColumn.str(q, "name"), p.X, y, Theme.INK);
        if (!"plan".equals(t) && !ks.isEmpty()) {
            String n = I18n.format("baseplanner.menu.on", SettingsColumn.num(q, "n"), SettingsColumn.num(q, "of"));
            Draw.small(
                n,
                p.X + p.w - Draw.smallWidth(n.toUpperCase(Locale.ROOT)),
                y + (Draw.halfText() ? 2 : 0),
                Theme.MUTE);
        }
        y += 12;
        for (String k : ks) y = row(p, t, k, y);
        if (!other.isEmpty()) y += 2;
        for (String k : other) y = plain(p, k, y);
        boolean off = SettingsColumn.is(menu(t), "mode", "off");
        if (ks.isEmpty() && other.isEmpty())
            for (String l : Draw.wrap(I18n.format(off ? "baseplanner.menu.isOff" : "baseplanner.menu.none"), p.w)) {
                p.f.drawString(l, p.X, y, Theme.MUTE);
                y += 10;
            }
        return y;
    }

    private int row(Pen p, String t, String k, int y) {
        JsonObject i = item(t, k);
        boolean on = SettingsColumn.bool(i, "on"), check = SettingsColumn.bool(i, "check"), sel = k.equals(key);
        String value = SettingsColumn.str(i, "value"), label = SettingsColumn.str(i, "label"),
            word = at(choice(i, value), 1);
        int bw = p.w - (check ? 29 : 18), nw = bw - 36;
        if (sel || p.over(p.X, y, p.w, 23)) Draw.rect(p.X - 3, y, p.w + 5, 23, Theme.PLATE);
        if (sel) Draw.rect(p.X - 5, y, 2, 23, Theme.GLOW);
        Draw.rect(p.X, y + 1, 32, 21, 0xFF000000);
        example(k, i, value, p.X + 1, y + 2, 30, 19, false);
        p.f.drawString(Draw.fit(label, nw), p.X + 36, y + 3, Theme.INK);
        p.f.drawString(Draw.fit(word, nw), p.X + 36, y + 13, on ? Theme.GLOW : Theme.MUTE);
        boolean cut = p.f.getStringWidth(label) > nw || p.f.getStringWidth(word) > nw;
        p.c.area("gal:" + k, p.X, y, bw, 23, () -> {
            String[] g = galleryOf(k);
            if (g == null) return;
            host.section(g[0]);
            open(g[0], g[1]);
        }, cut ? tip(label + ": " + word) : null);
        p.lock(host, label, SettingsColumn.bool(i, "locked"), p.X + p.w - (check ? 27 : 16), y + 8, k);
        if (check) switchAt(p, k, i, p.X + p.w - 18, y + 7);
        else p.f.drawString(">", p.X + p.w - 6, y + 8, Theme.MUTE);
        return y + 24;
    }

    // ------------------------------------------------------------------------------------------------- the gallery

    /**
     * The gallery in a box: its title line (whose buttons the screen keeps), the large picture and the choices.
     * inColumn: in the place of the settings list, with Back; else beside it, with an x.
     */
    void gallery(int x, int y, int w, int h, boolean inColumn, int mx, int my, Buttons buttons) {
        side = inColumn;
        boolean rooms = ROOMS.equals(tab);
        if (rooms && item(tab, key) == null) { // (the rooms picked have none of it, or none is picked)
            closeGallery();
            return;
        }
        Draw.rect(x, y, w, h, Theme.PANEL);
        Draw.rect(x, y, w, 16, Theme.BAND);
        Draw.rect(x, y + 16, w, 1, Theme.GLOW);
        boolean layout = "style".equals(key);
        String title = layout ? I18n.format("baseplanner.section.plan")
            : rooms ? SettingsColumn.str(item(tab, key), "title") : SettingsColumn.str(part(tab), "name");
        int bx = x + w - 4;
        if (inColumn) small(I18n.format("baseplanner.menu.back"), x + 4, y + 2, mx, my, buttons, this::closeGallery);
        else {
            bx -= 13;
            buttons.add(bx, y + 2, 13, 12, "x", this::closeGallery);
            bx -= 4;
        }
        if (!layout && !rooms && strings(part(tab), "keys").size() > 1) {
            String next = I18n.format("baseplanner.menu.next"), prev = I18n.format("baseplanner.menu.previous");
            bx -= chipWidth(next);
            small(next, bx, y + 2, mx, my, buttons, () -> step(1));
            bx -= chipWidth(prev) + 2;
            small(prev, bx, y + 2, mx, my, buttons, () -> step(-1));
        }
        if (!inColumn) Draw.font()
            .drawStringWithShadow(
                Draw.fit(title.toUpperCase(Locale.ROOT), Math.max(0, bx - x - 9)),
                x + 5,
                y + 4,
                Theme.GLOW);
        int top = y + 17;
        // the large picture stays in view above the choices when there is room for it
        pinned = !inColumn && h > 250;
        if (pinned) {
            int hh = heroHeight(w - 10 - 4) + 14; // (all it draws, so it never scrolls)
            head.place(x, top, w, hh);
            head.draw(group(HERO), host.plan(), mx, my);
            Draw.rect(x + 5, top + hh - 1, w - 14, 1, Theme.RULE);
            body.place(x, top + hh, w, y + h - top - hh);
            body.draw(group(CARDS), host.plan(), mx, my);
        } else {
            body.place(x, top, w, y + h - top);
            body.draw(group(HERO, CARDS), host.plan(), mx, my);
        }
    }

    /** The screen's own buttons, for what is outside the columns. */
    interface Buttons {

        void add(int x, int y, int w, int h, String label, Runnable click);
    }

    private static void small(String l, int x, int y, int mx, int my, Buttons buttons, Runnable click) {
        int w = chipWidth(l);
        chip(l, false, x, y, w, mx >= x && my >= y && mx < x + w && my < y + 12);
        buttons.add(x, y, w, 12, "", click);
    }

    private static int heroHeight(int w) {
        return Math.round(Math.min(180, Math.round(w * .44f)) * 2 / 3f);
    }

    // the setting, its choice in use (or the one pointed at) as a large picture, and what it is
    private int hero(Pen p, int y) {
        JsonObject i = item(tab, key);
        String v = pointed != null && pointed[0].equals(key) ? pointed[1] : SettingsColumn.str(i, "value"),
            label = SettingsColumn.str(i, "label");
        JsonElement c = choice(i, v);
        int iw = Math.min(180, Math.round(p.w * .44f)), ih = heroHeight(p.w), tx = p.X + iw + 7, nw = p.w - iw - 7,
            ty = y + 1;
        Draw.rect(p.X, y, iw, ih, 0xFF000000);
        example(key, i, v, p.X + 1, y + 1, iw - 2, ih - 2, true);
        for (String l : lines(label, nw - 9, 2)) {
            p.f.drawStringWithShadow(l, tx, ty, Theme.INK);
            ty += 10;
        }
        if (!ROOMS.equals(tab)) p.lock(host, label, SettingsColumn.bool(i, "locked"), p.X + p.w - 6, y + 1, key);
        for (String l : lines(at(c, 1), nw, 2)) {
            p.f.drawString(l, tx, ty + 1, Theme.GLOW);
            ty += 10;
        }
        ty += 4;
        String about = sentence(at(c, 2)), help = SettingsColumn.str(i, "help"),
            all = about.isEmpty() || help.contains(about) ? help : help.isEmpty() ? about : about + ". " + help;
        int room = (y + ih - ty) / 10, from = ty;
        List<String> shown = lines(all.replace("\n\n", " "), nw, room);
        for (String l : shown) {
            p.f.drawString(l, tx, ty, Theme.MUTE);
            ty += 10;
        }
        if (!all.isEmpty()) p.c.area(
            "about",
            tx,
            Math.min(from, y + ih - 10),
            nw,
            Math.max(10, y + ih - from),
            null,
            Draw.wrap(all.replace("\n\n", " "), nw)
                .size() > room ? tip(label, all) : null);
        return y + ih + 6;
    }

    private int choices(Pen p, int y) {
        JsonObject i = item(tab, key);
        int min = side ? 58 : "style".equals(key) ? 76 : 70;
        List<JsonElement> all = new ArrayList<>();
        for (JsonElement c : SettingsColumn.arr(i, "choices")) all.add(c);
        boolean grouped = false;
        for (JsonElement c : all) grouped |= !at(c, 4).isEmpty();
        if ("style".equals(key)) { // the layouts under their headings, in the page's order
            List<String> names = new ArrayList<>();
            for (JsonElement c : all) if (!names.contains(at(c, 4))) names.add(at(c, 4));
            for (String n : names) {
                p.f.drawStringWithShadow(n, p.X, y, Theme.INK);
                List<JsonElement> of = new ArrayList<>(all);
                of.removeIf(c -> !at(c, 4).equals(n));
                y = cards(p, key, i, of, y + 11, min) + 3;
            }
            return y;
        }
        if (grouped) { // the long lists: words to look for, and the kinds
            String typed = p.c.editing("menu-look");
            if (typed != null) look = typed;
            boolean blank = look.isEmpty() && typed == null;
            p.c.textBox("menu-look", look, p.X, y, p.w, s -> look = s);
            if (blank) p.f.drawString(I18n.format("baseplanner.menu.look"), p.X + 4, y + 3, Theme.argb("btn-hi"));
            List<String[]> of = new ArrayList<>();
            of.add(new String[] { "", I18n.format("baseplanner.menu.all") });
            for (String f : ROOMS.equals(tab) ? strings(i, "families") : strings(menu(tab), "families"))
                of.add(new String[] { f, f });
            y = chips(p, "family:", of, family, y + 16, f -> family = f);
            String q = look.trim()
                .toLowerCase(Locale.ROOT);
            all.removeIf(
                c -> !family.isEmpty() && !at(c, 4).equals(family)
                    || !(at(c, 4) + " " + at(c, 1)).toLowerCase(Locale.ROOT)
                        .contains(q));
            if (all.isEmpty()) {
                p.f.drawString(I18n.format("baseplanner.menu.noChoice"), p.X, y, Theme.MUTE);
                y += 12;
            }
        }
        y = cards(p, key, i, all, y, min);
        if ("centerpiece".equals(key) || "monument".equals(key)) y = own(p, y + 3);
        if (SettingsColumn.has(i, "drawing")) y = plain(p, SettingsColumn.str(i, "drawing"), y + 3);
        for (String s : strings(i, "subs")) {
            Draw.rect(p.X, y + 1, p.w, 1, Theme.RULE);
            y += 6;
            JsonObject o = item(tab, s);
            if (o == null) {
                y = plain(p, s, y);
                continue;
            }
            String label = SettingsColumn.str(o, "label");
            p.f.drawStringWithShadow(Draw.fit(label, p.w - 12), p.X, y, Theme.INK);
            p.lock(host, label, SettingsColumn.bool(o, "locked"), p.X + p.w - 6, y, s);
            List<JsonElement> cs = new ArrayList<>();
            for (JsonElement c : SettingsColumn.arr(o, "choices")) cs.add(c);
            boolean drawn = false;
            for (JsonElement c : cs) drawn |= !at(c, 3).isEmpty();
            if (drawn) y = cards(p, s, o, cs, y + 12, min);
            else { // (nothing to see in a picture, as where a centrepiece stands: plain buttons)
                List<String[]> of = new ArrayList<>();
                for (JsonElement c : cs) of.add(new String[] { at(c, 0), at(c, 1) });
                y = chips(p, "pick:" + s + ":", of, SettingsColumn.str(o, "value"), y + 12, v -> pick(s, v));
            }
        }
        return y;
    }

    private int cards(Pen p, String k, JsonObject i, List<JsonElement> of, int y, int min) {
        int n = Math.max(2, (p.w + 4) / (min + 4)), cw = (p.w + 4) / n - 4, ih = Math.round((cw - 2) * 2 / 3f),
            ch = ih + 23, m = 0;
        String now = SettingsColumn.str(i, "value");
        for (JsonElement c : of) {
            int x = p.X + m % n * (cw + 4), cy = y + m / n * (ch + 4);
            m++;
            if (cy > p.c.y + p.c.h || cy + ch < p.c.y) continue; // out of sight: its picture isn't read either
            String v = at(c, 0), word = at(c, 1), about = at(c, 2);
            boolean on = v.equals(now), hover = p.over(x, cy, cw, ch);
            Draw.rect(x, cy, cw, ch, on ? Theme.GLOW : hover ? Theme.INK : Theme.LO);
            Draw.rect(x + 1, cy + 1, cw - 2, ch - 2, Theme.PLATE);
            example(k, i, v, x + 1, cy + 1, cw - 2, ih, false);
            int ty = cy + ih + 3;
            for (String l : lines(word, cw - 6, 2)) {
                p.f.drawString(l, x + 4, ty, on ? Theme.GLOW : Theme.INK);
                ty += 9;
            }
            if (hover) over = new String[] { k, v };
            boolean cut = Draw.wrap(word, cw - 6)
                .size() > 2;
            p.c.area(
                "pick:" + k + ":" + v,
                x,
                cy,
                cw,
                ch,
                () -> pick(k, v),
                about.isEmpty() || pinned ? cut ? tip(word) : null : tip(word, sentence(about)));
        }
        return y + (of.size() + n - 1) / n * (ch + 4);
    }
}
