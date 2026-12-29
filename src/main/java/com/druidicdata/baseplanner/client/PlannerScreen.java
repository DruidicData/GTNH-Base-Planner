package com.druidicdata.baseplanner.client;

import java.io.File;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Random;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Future;
import java.util.function.Consumer;

import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.gui.GuiScreen;
import net.minecraft.client.renderer.RenderHelper;
import net.minecraft.client.resources.I18n;
import net.minecraft.init.Blocks;
import net.minecraft.init.Items;
import net.minecraft.item.ItemStack;

import org.lwjgl.input.Keyboard;
import org.lwjgl.input.Mouse;
import org.lwjgl.opengl.GL11;
import org.lwjgl.opengl.GL12;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.engine.Built;
import com.druidicdata.baseplanner.engine.Engine;
import com.druidicdata.baseplanner.engine.Randomized;
import com.druidicdata.baseplanner.engine.SchematicFile;
import com.druidicdata.baseplanner.engine.ShareCode;
import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.google.gson.JsonPrimitive;

/**
 * The planner screen, laid out and coloured like the website. Full screen: Randomize, Undo, Place here, Paste and
 * Export across the top, the sections down the left as item icons with labels, the settings column (drawn from
 * the planner's settings table by {@link SettingsColumn}), and the map of the base with its numbers on the right.
 * "In the world" switches to a panel on the left with the game visible beside it, where a placed base updates as
 * the settings change. Every change goes through the planner's own code, so it does what the website's control
 * does; builds run on the engine's thread and this screen only polls them, so the game never freezes.
 */
public class PlannerScreen extends GuiScreen
    implements PictureMenu.Host, BlocksPanel.Actions, RoomsPanel.Actions, Overlay.Actions, PlansPanel.Actions {

    private static final String[] SECTIONS = { "plan", "floors", "blocks", "details", "light", "tiles", "rooms",
        "materials", "plans", "about", "export" };
    private static final String[] SIDE_SECTIONS = { "plan", "floors", "blocks", "details", "light", "tiles", "rooms",
        "plans", "export" };
    private static final int BAND = 18, STRIPE = 3, STATS = 22;
    /** Whether the screen is the side panel over the world; kept while the game runs. */
    static boolean side;
    static boolean view3d; // the full screen's preview: the map of a layer, or the 3D view
    static String section = "plan";

    private final Session session;
    private final Random random = new Random();
    private final SettingsColumn column = new SettingsColumn(this), winColumn = new SettingsColumn(this);
    private final PictureMenu menu = new PictureMenu(this);
    // the form's controls by their setting, and the notes that fold into an "i"
    private final java.util.Map<String, JsonObject> controls = new java.util.HashMap<>();
    private final java.util.Map<String, String> notes = new java.util.HashMap<>();
    private final MapView map = new MapView();
    private final PlansPanel plans = new PlansPanel(this);
    /** Every setting a plan of this planner can hold (the core's keys()), to tell a plan from a newer planner. */
    private static java.util.Set<String> knownKeys;
    private final List<Task> tasks = new ArrayList<>();
    private final ArrayDeque<Runnable> changes = new ArrayDeque<>();
    private boolean changing;
    private JsonObject form, blocks, mats, rooms, light;
    private int formAsked, formShown, blocksShown, menusShown;
    private Built matsOf, roomsOf;
    private Overlay overlay; // the gradient maker or the palette generator, while open
    private String adaptNote;
    private BlockPicker picker;
    private Built shown, layerOf; // the last base built, kept on screen while the next one builds
    private int buildIn = -1, layer = -1, layerDrag = -1, pressX, pressY;
    private final ModelView model = new ModelView();
    private String window, status, find = "";
    private boolean statusBad, finding;
    private long statusAt;
    private final List<Button> buttons = new ArrayList<>();
    private List<String> tip = new ArrayList<>();
    private int[] findBox;

    private static final class Task {

        final Future<?> future;
        final Consumer<Object> then;
        final String busy;

        Task(Future<?> f, Consumer<Object> then, String busy) {
            this.future = f;
            this.then = then;
            this.busy = busy;
        }
    }

    private static final class Button {

        final int x, y, w, h;
        final String label;
        final boolean primary, enabled;
        final Runnable click;
        final String whyOff;

        Button(int x, int y, int w, int h, String label, boolean primary, boolean enabled, Runnable click,
            String whyOff) {
            this.x = x;
            this.y = y;
            this.w = w;
            this.h = h;
            this.label = label;
            this.primary = primary;
            this.enabled = enabled;
            this.click = click;
            this.whyOff = whyOff;
        }

        boolean over(int mx, int my) {
            return mx >= x && my >= y && mx < x + w && my < y + h;
        }
    }

    public PlannerScreen(Session session) {
        this.session = session;
    }

    @Override
    public void initGui() {
        Keyboard.enableRepeatEvents(true);
        ServerLink.query(); // what the server half offers now (permissions and game mode can change)
        if (knownKeys == null && session.engineProblem() == null) run(
            session.formEngine()
                .keys(),
            d -> {
                java.util.Set<String> k = new java.util.HashSet<>();
                for (JsonElement e : new JsonParser().parse((String) d)
                    .getAsJsonArray()) k.add(e.getAsString());
                knownKeys = k;
            },
            null);
        if (session.engineProblem() != null) fail(session.engineProblem());
        else if (session.settings() == null) run(
            session.engine()
                .defaults(),
            s -> {
                session.setSettings((String) s);
                askForm();
                build();
            },
            "baseplanner.starting");
        else {
            askForm();
            if (session.built() == null) build();
            else shown = session.built();
        }
    }

    @Override
    public void onGuiClosed() {
        Keyboard.enableRepeatEvents(false);
        map.close();
        model.close();
        menu.pictures.close();
    }

    @Override
    public boolean doesGuiPauseGame() {
        return false;
    }

    // ------------------------------------------------------------------------------------------------- actions

    @Override
    public void set(String key, JsonElement value) {
        queue(() -> {
            String before = session.settings();
            if (before == null) {
                changing = false;
                return;
            }
            run(
                session.formEngine()
                    .set(before, key, new Gson().toJson(value)),
                s -> {
                    changing = false;
                    if (s == null) {
                        askForm(); // a value it doesn't take: show the setting as it is
                        return;
                    }
                    session.setSettings((String) s);
                    askForm();
                    buildIn = ClientConfig.autoBuild ? ClientConfig.buildDelay : -1; // build once the player stops
                                                                                     // changing things (as the page
                                                                                     // waits 30 ms)
                },
                null);
        });
    }

    @Override
    public void lock(List<String> keys) {
        queue(() -> {
            JsonArray a = new JsonArray();
            for (String k : keys) a.add(new JsonPrimitive(k));
            run(
                session.formEngine()
                    .lock(session.settings(), a.toString()),
                s -> {
                    changing = false;
                    keepBuilt(() -> session.setSettings((String) s));
                    askForm();
                },
                null);
        });
    }

    @Override
    public void open(String win) {
        window = win;
        winColumn.toTop();
    }

    @Override
    public void shuffle() {
        set("seed", new JsonPrimitive(1 + random.nextInt(99999)));
    }

    // ------------------------------------------------------------------------------------------------- Plan, Details
    // and
    // Tiles

    @Override
    public void pickMenu(JsonObject op) {
        change(
            before -> session.formEngine()
                .pickMenu(before, op.toString()),
            !op.has("mode"));
    }

    @Override
    public void addOwn(String key, java.io.File file, int blocks) {
        queue(() -> {
            String before = session.settings();
            run(
                session.formEngine()
                    .addOwn(before, key, file, blocks),
                o -> {
                    changing = false;
                    JsonObject r = parse((String) o);
                    menu.ownNote = SettingsColumn.str(r, "note");
                    if (SettingsColumn.has(r, "settings")) {
                        session.pushUndo(before);
                        session.setSettings(SettingsColumn.str(r, "settings"));
                        buildIn = ClientConfig.autoBuild ? ClientConfig.buildDelay : -1;
                    }
                    askForm();
                },
                "baseplanner.menu.reading");
        });
    }

    @Override
    public void dropOwn(String id) {
        change(before -> {
            session.pushUndo(before);
            return session.formEngine()
                .dropOwn(before, id);
        });
    }

    @Override
    public java.io.File[] folders() {
        return WorldEditLink.installed() ? new java.io.File[] { session.schematicsDir(), WorldEditLink.folder() }
            : new java.io.File[] { session.schematicsDir() };
    }

    @Override
    public JsonObject control(String key) {
        return controls.get(key);
    }

    @Override
    public java.util.Map<String, String> notes() {
        return notes;
    }

    @Override
    public JsonObject plan() {
        return parse(session.settings());
    }

    @Override
    public void section(String key) {
        if (key.equals(section) && find.isEmpty()) return;
        section = key;
        find = "";
        finding = false;
        column.toTop();
    }

    /** The picture menus, for the autotest. */
    PictureMenu menu() {
        return menu;
    }

    private void learnForm() {
        controls.clear();
        notes.clear();
        List<JsonElement> all = new ArrayList<>();
        for (JsonElement p : form.getAsJsonArray("panels")) for (JsonElement g : SettingsColumn.arr(p, "groups"))
            for (JsonElement i : SettingsColumn.arr(g, "items")) all.add(i);
        for (java.util.Map.Entry<String, JsonElement> w : form.getAsJsonObject("windows")
            .entrySet()) for (JsonElement i : SettingsColumn.arr(w.getValue(), "items")) all.add(i);
        for (JsonElement e : all) {
            JsonObject i = e.getAsJsonObject();
            String key = SettingsColumn.str(i, "key"), text = SettingsColumn.str(i, "text");
            if (!key.isEmpty()) controls.putIfAbsent(key, i);
            if (SettingsColumn.is(i, "type", "hint") && SettingsColumn.bool(i, "fold")
                && !SettingsColumn.bool(i, "hidden")
                && SettingsColumn.has(i, "for")
                && !text.isEmpty()) notes.put(SettingsColumn.str(i, "for"), text);
        }
    }

    // ------------------------------------------------------------------------------------------------- Blocks

    @Override
    public int custom(SettingsColumn col, String key, JsonObject item, int X, int yy, int cw, int mx, int my) {
        int drawn = menu.draw(col, key, X, yy, cw, mx, my);
        if (drawn >= 0) return drawn;
        switch (key) {
            case "theme":
                return BlocksPanel.theme(col, item, blocks, adaptNote, this, X, yy, cw, mx, my);
            case "themeList":
                return BlocksPanel.themes(col, blocks, this, X, yy, cw, mx, my);
            case "parts":
                return BlocksPanel.parts(col, blocks, this, X, yy, cw, mx, my);
            case "materials":
                return BlocksPanel.materials(col, materials(), X, yy, cw, mx, my);
            case "roomAll":
                results();
                return RoomsPanel.all(col, rooms, parse(session.settings()), this, X, yy, cw, mx, my);
            case "roomList":
                results();
                return RoomsPanel.rooms(col, rooms, parse(session.settings()), this, X, yy, cw, mx, my);
            case "lightLevels":
                results();
                return RoomsPanel.light(col, light, X, yy, cw);
            case "aboutText":
            case "performance":
                return AboutPanel.custom(col, key, X, yy, cw, mx, my);
            default:
                return plans.custom(col, key, X, yy, cw, mx, my);
        }
    }

    // the materials of the base on screen (parsed once per build)
    private JsonObject materials() {
        if (shown != matsOf) {
            matsOf = shown;
            mats = shown == null ? null : parse(shown.materials);
        }
        return mats;
    }

    /** The Rooms list of the base on screen (for the autotest). */
    JsonObject roomList() {
        results();
        return rooms;
    }

    // the rooms and light levels of the base on screen (parsed once per build)
    private void results() {
        if (shown != roomsOf) {
            roomsOf = shown;
            rooms = shown == null ? null : parse(shown.rooms);
            light = shown == null ? null : parse(shown.light);
        }
    }

    // ------------------------------------------------------------------------------------------------- Rooms

    @Override
    public void room(JsonObject op) {
        change(
            before -> session.formEngine()
                .room(before, op.toString()));
    }

    @Override
    public JsonObject roomItem(String k) {
        results();
        return RoomsPanel.item(rooms, k);
    }

    @Override
    public void pickRoom(String k, String value) {
        results();
        RoomsPanel.choose(rooms, k, value, this);
    }

    @Override
    public void openRoomChoices(String k) {
        menu.open(PictureMenu.ROOMS, k);
    }

    @Override
    public PictureMenu pictureMenu() {
        return menu;
    }

    @Override
    public void pickRoomBlock(String title, JsonObject current, JsonObject op) {
        picker = new BlockPicker(pickerActions(), "room", title, current, null, null, ref -> {
            picker = null;
            op.add("ref", ref);
            room(op);
        });
    }

    // ------------------------------------------------------------------------------------------------- gradients and
    // palettes

    @Override
    public void openGradient(String part) {
        GradientWindow g = new GradientWindow(this, part);
        overlay = g;
        JsonObject op = new JsonObject();
        op.addProperty("open", part);
        change(g, op);
    }

    @Override
    public void openPalette() {
        JsonObject wall = null;
        if (blocks != null) for (JsonElement ge : SettingsColumn.arr(blocks, "groups"))
            for (JsonElement pe : SettingsColumn.arr(ge, "parts")) {
                JsonObject p = pe.getAsJsonObject();
                if ("wall".equals(SettingsColumn.str(p, "key")) && p.get("block") != null
                    && p.get("block")
                        .isJsonObject())
                    wall = p.getAsJsonObject("block");
            }
        PaletteWindow w = new PaletteWindow(this, wall);
        overlay = w;
        JsonObject op = new JsonObject();
        op.addProperty("open", true);
        change(w, op);
    }

    /** The gradient maker or palette generator, while open (for the autotest). */
    Overlay overlay() {
        return overlay;
    }

    @Override
    public void change(Overlay win, JsonObject op) {
        String s = session.settings();
        if (s == null) return;
        boolean grad = win instanceof GradientWindow;
        String st = win.state == null ? null : win.state.toString();
        int n = win.ask();
        run(
            grad ? session.formEngine()
                .gradient(s, st, op.toString())
                : session.formEngine()
                    .palette(s, st, op.toString()),
            o -> {
                if (o == null) {
                    if (overlay == win && win.view == null) overlay = null; // a part the core doesn't have
                    return;
                }
                win.show(parse((String) o), grad ? "gd" : "pg", n);
            },
            null);
    }

    @Override
    public void pick(Overlay win, String title, JsonObject current, JsonObject op, JsonObject on) {
        picker = new BlockPicker(pickerActions(), "colour", title, current, on != null ? "colour" : null, on, ref -> {
            picker = null;
            JsonElement as = op.remove("as");
            op.add(as != null ? as.getAsString() : "ref", ref);
            if (overlay == win) change(win, op);
        });
    }

    @Override
    public void apply(Overlay win) {
        if (win.state == null) return;
        String st = win.state.toString();
        overlay = null;
        change(
            before -> win instanceof GradientWindow ? session.formEngine()
                .applyGradient(before, st)
                : session.formEngine()
                    .applyPalette(before, st));
    }

    @Override
    public void remove(Overlay win) {
        overlay = null;
        if (win instanceof GradientWindow) change(
            before -> session.formEngine()
                .removeGradient(before, ((GradientWindow) win).part));
    }

    @Override
    public void close() {
        overlay = null;
    }

    @Override
    public void useTheme(String name) {
        change(
            before -> session.formEngine()
                .useTheme(before, name));
    }

    @Override
    public void adapt() {
        queue(() -> {
            String before = session.settings();
            run(
                session.formEngine()
                    .adapt(before),
                o -> {
                    changing = false;
                    String[] r = (String[]) o;
                    session.pushUndo(before);
                    session.setSettings(r[0]);
                    adaptNote = r[1];
                    askForm();
                    buildIn = ClientConfig.autoBuild ? ClientConfig.buildDelay : -1;
                },
                null);
        });
    }

    @Override
    public void pickPart(JsonObject part) {
        JsonElement b = part.get("block");
        picker = new BlockPicker(
            pickerActions(),
            SettingsColumn.str(part, "key"),
            I18n.format("baseplanner.pick.title", SettingsColumn.str(part, "label")),
            b != null && b.isJsonObject() ? b.getAsJsonObject() : null);
    }

    /** The block picker, while it is open (for the autotest). */
    BlockPicker picker() {
        return picker;
    }

    JsonObject blocks() {
        return blocks;
    }

    private BlockPicker.Actions pickerActions() {
        return new BlockPicker.Actions() {

            @Override
            public void ask(JsonObject opts, int n) {
                String s = session.settings();
                if (s == null) return;
                run(
                    session.formEngine()
                        .pick(s, opts.toString()),
                    o -> { if (picker != null) picker.show(parse((String) o), n); },
                    null);
            }

            @Override
            public void choose(String part, JsonObject ref) {
                picker = null;
                change(
                    before -> session.formEngine()
                        .setPart(before, part, ref.toString()));
            }

            @Override
            public void close() {
                picker = null;
            }
        };
    }

    // a change made by the core from the settings (a theme, a part's block): applied, then the form and the base
    private void change(java.util.function.Function<String, Future<String>> how) {
        change(how, false);
    }

    // ownSet: say so when one detail of a theme's set was changed, which makes the set chosen by hand
    private void change(java.util.function.Function<String, Future<String>> how, boolean ownSet) {
        queue(() -> {
            String before = session.settings();
            if (before == null) {
                changing = false;
                return;
            }
            run(how.apply(before), s -> {
                changing = false;
                if (s != null) {
                    if (ownSet && SettingsColumn.is(parse(before), "detailSet", "theme")
                        && SettingsColumn.is(parse((String) s), "detailSet", "own")) {
                        session.pushUndo(before);
                        say(I18n.format("baseplanner.menu.nowOwn"));
                    }
                    session.setSettings((String) s);
                    adaptNote = null;
                    buildIn = ClientConfig.autoBuild ? ClientConfig.buildDelay : -1;
                }
                askForm();
            }, null);
        });
    }

    /** Randomize with a given seed (the autotest uses a fixed one). */
    void randomize(int seed) {
        String before = session.settings();
        run(
            session.engine()
                .randomize(before, seed),
            o -> {
                Randomized r = (Randomized) o;
                if (r.settings == null) {
                    fail(I18n.format("baseplanner.noBase", r.tried, r.problems.isEmpty() ? "?" : r.problems.get(0)));
                    return;
                }
                session.pushUndo(before);
                session.setSettings(r.settings);
                say(I18n.format(r.tried == 1 ? "baseplanner.passed" : "baseplanner.passedTries", r.tried));
                askForm();
                build();
            },
            "baseplanner.randomizing");
    }

    // ------------------------------------------------------------------------------------------------- Plans

    @Override
    public Session session() {
        return session;
    }

    /** The status line (the last word from a change), for the autotest. */
    String status() {
        return status == null ? "" : status;
    }

    /** The Plans section, for the autotest. */
    PlansPanel plans() {
        return plans;
    }

    @Override
    public void openPlan(String json, String name, String said) {
        String before = session.settings();
        java.util.Set<String> unknown = new java.util.TreeSet<>();
        JsonObject o = parse(json);
        if (o == null) {
            fail(I18n.format("baseplanner.plans.notPlan"));
            return;
        }
        if (knownKeys != null) for (java.util.Map.Entry<String, JsonElement> e : o.entrySet())
            if (!knownKeys.contains(e.getKey())) unknown.add(e.getKey());
        run(
            session.formEngine()
                .adopt(json),
            a -> {
                if (a == null) {
                    fail(I18n.format("baseplanner.plans.notPlan"));
                    return;
                }
                session.pushUndo(before);
                session.setSettings((String) a);
                session.setPlanName(name);
                askForm();
                build();
                if (unknown.isEmpty()) say(said);
                else {
                    BasePlanner.LOG.info("A plan from a newer planner: settings {} are new to this one", unknown);
                    fail(
                        said + " "
                            + I18n.format("baseplanner.plans.newer", unknown.size(), String.join(", ", unknown)));
                }
            },
            "baseplanner.plans.opening");
    }

    @Override
    public void copyLink() {
        run(
            session.formEngine()
                .link(session.settings()),
            l -> {
                setClipboardString(ShareCode.link((String) l));
                say(I18n.format("baseplanner.plans.copied"));
            },
            "baseplanner.plans.copying");
    }

    // undo changes the settings, not the padlocks (as the page)
    void undo() {
        String back = session.popUndo();
        if (back == null) return;
        JsonObject b = parse(back), now = parse(session.settings());
        if (b != null && now != null && now.has("locks")) b.add("locks", now.get("locks"));
        session.setSettings(b == null ? back : b.toString());
        askForm();
        build();
    }

    void build() {
        buildIn = -1;
        run(
            session.engine()
                .generate(session.settings()),
            o -> {
                Built b = (Built) o;
                if (!b.settings.equals(session.settings())) return; // a newer change is on its way
                session.setBuilt(b);
                shown = b;
                if (Placement.mode != Placement.Mode.OFF) Placement.replan(session);
            },
            "baseplanner.building");
    }

    /** Saves the current base; returns the file, or null. */
    File save() {
        Built b = session.built();
        if (b == null) return null;
        try {
            JsonObject s = parse(session.settings());
            File f = SchematicFile.save(
                session.schematicsDir(),
                "base-" + SettingsColumn.str(s, "style") + "-" + SettingsColumn.str(s, "seed"),
                b.nbt);
            say(I18n.format("baseplanner.saved", "schematics/" + f.getName()));
            return f;
        } catch (Exception e) {
            BasePlanner.LOG.error("Could not save the schematic", e);
            fail(I18n.format("baseplanner.saveFailed", e.getMessage()));
            return null;
        }
    }

    /** Building waits for the Build button (a performance setting), and the settings changed since the last build. */
    boolean stale() {
        Built b = session.built();
        return !ClientConfig.autoBuild && session.settings() != null
            && (b == null || !b.settings.equals(session.settings()));
    }

    boolean isBusy() {
        return !tasks.isEmpty() || changing || !changes.isEmpty() || buildIn >= 0;
    }

    SettingsColumn column() {
        return column;
    }

    SettingsColumn windowColumn() {
        return winColumn;
    }

    /** The open window's name, or null. */
    String window() {
        return window;
    }

    /** Where the find box was drawn, as {x, y, w, h}. */
    int[] findBox() {
        return findBox;
    }

    /** The map of a layer, or the 3D view of the whole base (cut lower with the Layer slider). */
    void showView(boolean three) {
        if (three != view3d && map.layers() > 0)
            layer = three ? map.layers() - 1 : Math.min(map.layers() - 1, shown == null ? layer : shown.floorY + 1);
        view3d = three;
    }

    /** Presses the enabled button with this label, as last drawn (for the autotest); false if there is none. */
    boolean pressLabel(String label) {
        for (int i = buttons.size() - 1; i >= 0; i--) {
            Button b = buttons.get(i);
            if (b.enabled && b.label.equals(label)) {
                b.click.run();
                return true;
            }
        }
        return false;
    }

    /** The 3D view, for the autotest. */
    ModelView model() {
        return model;
    }

    /** The controls as last drawn, for the autotest. */
    JsonObject form() {
        return form;
    }

    private void place() {
        Placement.begin(session);
        mc.displayGuiScreen(null);
    }

    private void paste() {
        WorldEditLink.paste();
        mc.displayGuiScreen(null);
    }

    // ------------------------------------------------------------------------------------------------- engine calls

    private void queue(Runnable change) {
        changes.add(change);
    }

    private void askForm() {
        String s = session.settings();
        if (s == null || session.engineProblem() != null) return;
        int n = ++formAsked;
        run(
            session.formEngine()
                .form(s),
            o -> {
                if (n < formShown) return;
                formShown = n;
                form = parse((String) o);
                learnForm();
            },
            null);
        run(
            session.formEngine()
                .menus(s),
            o -> {
                if (n < menusShown) return;
                menusShown = n;
                menu.use(parse((String) o));
            },
            null);
        run(
            session.formEngine()
                .blocks(s),
            o -> {
                if (n < blocksShown) return;
                blocksShown = n;
                blocks = parse((String) o);
            },
            null);
    }

    private void keepBuilt(Runnable r) {
        Built b = session.built();
        r.run();
        if (b != null) session.setBuilt(b);
    }

    private <T> void run(Future<T> f, Consumer<Object> then, String busy) {
        tasks.add(new Task(f, then, busy));
    }

    @Override
    public void updateScreen() {
        for (int i = 0; i < tasks.size(); i++) {
            Task t = tasks.get(i);
            if (!t.future.isDone()) continue;
            tasks.remove(i--);
            try {
                t.then.accept(t.future.get());
            } catch (ExecutionException e) {
                Throwable c = e.getCause() != null ? e.getCause() : e;
                BasePlanner.LOG.error("The planner's engine failed", c);
                changing = false;
                fail(
                    I18n.format(
                        "baseplanner.engineFailed",
                        c.getClass()
                            .getSimpleName() + ": "
                            + c.getMessage()));
            } catch (Exception e) {
                changing = false;
                fail(String.valueOf(e));
            }
        }
        if (!changing && !changes.isEmpty()) {
            changing = true;
            changes.poll()
                .run();
        }
        if (ClientConfig.turnedOn) { // building was off, and is on again: build what waited
            ClientConfig.turnedOn = false;
            if (session.settings() != null && session.built() == null && buildIn < 0) buildIn = 1;
        }
        if (buildIn > 0 && --buildIn == 0 && !changing && changes.isEmpty()) build();
        else if (buildIn == 0) buildIn = 1;
        if (status != null && !statusBad && System.currentTimeMillis() - statusAt > 10_000) status = null;
    }

    private String busy() {
        for (Task t : tasks) if (t.busy != null) return I18n.format(t.busy);
        return null;
    }

    // ------------------------------------------------------------------------------------------------- drawing

    @Override
    public void drawScreen(int mx, int my, float partial) {
        buttons.clear();
        tip = new ArrayList<>();
        column.begin();
        winColumn.begin();
        menu.begin();
        NeiLink.frame(mx, my);
        map.use(shown);
        if (side) drawSide(mx, my);
        else drawFull(mx, my);
        if (window != null) drawWindow(mx, my);
        if (overlay != null) {
            GL11.glPushMatrix();
            GL11.glTranslatef(0, 0, 250);
            overlay.draw(width, height, mx, my);
            GL11.glPopMatrix();
            if (picker == null) {
                Draw.tooltip(overlay.tooltip(), mx, my, width, height);
                return;
            }
        }
        if (picker != null) {
            GL11.glPushMatrix();
            GL11.glTranslatef(0, 0, 300);
            picker.draw(width, height, mx, my);
            GL11.glPopMatrix();
            Draw.tooltip(picker.tooltip(), mx, my, width, height);
            return;
        }
        for (Button b : buttons) {
            if (b.label.isEmpty()) continue; // a click area only (the rail, tabs, padlocks, the find box)
            Draw.button(b.x, b.y, b.w, b.h, b.label, b.primary, b.over(mx, my), b.enabled);
            if (!b.enabled && b.whyOff != null && b.over(mx, my)) tip = Draw.wrap(b.whyOff, 220);
        }
        if (tip.isEmpty()) tip = window != null ? winColumn.tooltip() : column.tooltip();
        if (tip.isEmpty() && window == null) tip = menu.head.tooltip();
        if (tip.isEmpty() && window == null) tip = menu.body.tooltip();
        Draw.tooltip(tip, mx, my, width, height);
    }

    private void drawFull(int mx, int my) {
        FontRenderer f = fontRendererObj;
        Draw.rect(0, 0, width, height, Theme.BG);
        // the band: title, and the actions on the right
        Draw.rect(0, 0, width, BAND, Theme.BAND);
        int bx = width - 4;
        String[][] acts = { { "baseplanner.export", "pri" }, { "baseplanner.paste", "" }, { "baseplanner.place", "" },
            { "baseplanner.undo", "" }, { "baseplanner.randomize", "pri" } };
        for (String[] a : acts) {
            String l = I18n.format(a[0]);
            int w = f.getStringWidth(l) + 10;
            bx -= w;
            addAction(a[0], bx, 2, w, 14, l, !a[1].isEmpty());
            bx -= 3;
        }
        String title = Draw.fit(
            I18n.format("baseplanner.title")
                .toUpperCase(Locale.ROOT),
            Math.max(0, bx - 10));
        f.drawStringWithShadow(title, 5, Draw.halfText() ? 3 : 5, Theme.GLOW);
        if (Draw.halfText()) Draw.small(I18n.format("baseplanner.subtitle", Engine.coreVersion()), 5, 12, Theme.MUTE);
        Draw.hazard(0, BAND, width, STRIPE);
        int top = BAND + STRIPE, rail = rail(SECTIONS, top, mx, my);
        int col = Math.max(rail + 140, Math.min(Math.round(width * .43f), rail + 1 + 240));
        drawColumn(rail + 1, top, col - rail - 1, height - top, mx, my);
        if (menu.galleryOpen()) {
            // the gallery takes the map's place
            String said = busy() == null ? status : null; // under the choices, not over them
            int nh = said == null ? 0
                : Draw.wrap(said, width - col - 20)
                    .size() * 10 + 8;
            Draw.rect(col, height - STATS - nh, width - col, nh, Theme.PANEL);
            menu.gallery(col, top, width - col, height - top - STATS - nh, false, mx, my, this::menuButton);
            if (said != null) note(col, height - STATS, width - col);
            stats(col, height - STATS, width - col);
        } else drawPreview(col, top, width - col, height - top, mx, my);
    }

    private void menuButton(int x, int y, int w, int h, String label, Runnable click) {
        buttons.add(new Button(x, y, w, h, label, false, true, click, null));
    }

    // what is being done, or the last word from a change, over the bottom of the map
    private void note(int x, int bottom, int w) {
        String note = busy() != null ? busy() : status;
        if (note == null) return;
        List<String> parts = Draw.wrap(note, w - 20);
        int ny = bottom - 4 - parts.size() * 10;
        Draw.rect(x + 6, ny - 3, w - 12, parts.size() * 10 + 4, Theme.alpha(Theme.BAND, 220));
        for (int i = 0; i < parts.size(); i++) fontRendererObj.drawStringWithShadow(
            parts.get(i),
            x + 10,
            ny + i * 10,
            busy() != null ? Theme.GLOW : statusBad ? Theme.WARN : Theme.OK);
    }

    // the sections down the left: item icons with their labels under them, the website's rail
    private int rail(String[] keys, int top, int mx, int my) {
        int w = Draw.halfText() ? 30 : 64;
        Draw.rect(0, top, w, height - top, Theme.BAND);
        Draw.rect(w, top, 1, height - top, Theme.RULE);
        int step = Math.max(20, Math.min(26, (height - top - 4) / keys.length));
        for (int i = 0; i < keys.length; i++) {
            int y = top + 3 + i * step;
            boolean on = keys[i].equals(section), over = mx < w && my >= y - 2 && my < y - 2 + step && mx >= 0;
            if (on || over) Draw.rect(0, y - 2, w, step, Theme.PLATE);
            if (on) Draw.rect(0, y - 2, 2, step, Theme.GLOW);
            icon(keys[i], w / 2 - 8, y);
            String l = I18n.format("baseplanner.section." + keys[i]);
            Draw.small(
                l,
                w / 2 - Draw.smallWidth(l.toUpperCase(Locale.ROOT)) / 2,
                y + 17,
                on ? Theme.GLOW : Theme.MUTE);
            String k = keys[i];
            buttons.add(new Button(0, y - 2, w, step, "", false, true, () -> pick(k), null));
        }
        return w;
    }

    /** Shows a section, as its rail icon does (the autotest uses it). */
    void showSection(String k) {
        pick(k);
    }

    private void pick(String k) {
        section = k;
        find = "";
        menu.closeGallery();
        column.toTop();
    }

    private void icon(String key, int x, int y) {
        ItemStack s;
        switch (key) {
            case "plan":
                s = new ItemStack(Items.filled_map);
                break;
            case "floors":
                s = new ItemStack(Blocks.ladder);
                break;
            case "blocks":
                s = new ItemStack(Items.brick);
                break;
            case "details":
                s = new ItemStack(Items.flower_pot);
                break;
            case "light":
                s = new ItemStack(Blocks.torch);
                break;
            case "tiles":
                s = new ItemStack(Blocks.stone_slab);
                break;
            case "rooms":
                s = new ItemStack(Items.wooden_door);
                break;
            case "materials":
                s = new ItemStack(Items.iron_ingot);
                break;
            case "about":
                s = new ItemStack(Items.book);
                break;
            case "plans":
                s = new ItemStack(Items.writable_book);
                break;
            default:
                s = new ItemStack(Items.paper);
        }
        GL11.glPushMatrix();
        RenderHelper.enableGUIStandardItemLighting();
        GL11.glEnable(GL12.GL_RESCALE_NORMAL);
        itemRender.renderItemAndEffectIntoGUI(fontRendererObj, mc.getTextureManager(), s, x, y);
        RenderHelper.disableStandardItemLighting();
        GL11.glDisable(GL12.GL_RESCALE_NORMAL);
        GL11.glDisable(GL11.GL_LIGHTING);
        GL11.glPopMatrix();
    }

    // the settings column: the find box, the section's title and padlock, and its controls
    private void drawColumn(int x, int y, int w, int h, int mx, int my) {
        FontRenderer f = fontRendererObj;
        Draw.rect(x, y, w, h, Theme.PANEL);
        Draw.sunk(x + 4, y + 4, w - 8, 13);
        if (finding) Draw.rect(x + 4, y + 4, w - 8, 1, Theme.GLOW);
        if (find.isEmpty() && !finding)
            f.drawString(I18n.format("baseplanner.find"), x + 8, y + 7, Theme.argb("btn-hi"));
        else f.drawString(
            Draw.fit(find, w - 20) + (finding && System.currentTimeMillis() / 400 % 2 == 0 ? "_" : ""),
            x + 8,
            y + 7,
            Theme.INK);
        findBox = new int[] { x + 4, y + 4, w - 8, 13 };
        buttons.add(new Button(x + 4, y + 4, w - 8, 13, "", false, true, () -> finding = true, null));
        int top = y + 21;
        Draw.rect(x, top, w, 1, Theme.RULE);
        if (side && menu.galleryOpen() && find.isEmpty()) { // beside the world, the gallery takes the list's place
            menu.gallery(x, top + 1, w, y + h - top - 1, true, mx, my, this::menuButton);
            return;
        }
        JsonObject panel = panel(section);
        String title = !find.isEmpty() ? I18n.format("baseplanner.found")
            : I18n.format("baseplanner.section." + section);
        f.drawStringWithShadow(title.toUpperCase(Locale.ROOT), x + 5, top + 5, Theme.GLOW);
        if (panel != null && find.isEmpty()) {
            String state = SettingsColumn.str(panel, "locks");
            if (!state.isEmpty() && !"none".equals(state)) {
                Draw.padlock(x + w - 11, top + 5, state);
                List<String> keys = sectionLocks(panel);
                buttons.add(new Button(x + w - 13, top + 3, 9, 11, "", false, true, () -> lock(keys), null));
            }
        }
        top += 17;
        Draw.rect(x, top, w, 1, Theme.RULE);
        int bodyY = top + 1, bodyH = y + h - bodyY;
        if (!find.isEmpty()) {
            column.place(x, bodyY, w, bodyH);
            column.draw(found(), parse(session.settings()), mx, my);
        } else if ("export".equals(section)) drawExport(x, bodyY, w, mx, my);
        else if ("plans".equals(section)) {
            column.place(x, bodyY, w, bodyH);
            column.draw(PlansPanel.groups(), parse(session.settings()), mx, my);
        } else if ("about".equals(section)) {
            column.place(x, bodyY, w, bodyH);
            column.draw(AboutPanel.groups(), parse(session.settings()), mx, my);
        } else if (panel != null && menu.has(section)) {
            column.place(x, bodyY, w, bodyH);
            column.draw(PictureMenu.group(PictureMenu.TAB + section), plan(), mx, my);
        } else if (panel != null) {
            column.place(x, bodyY, w, bodyH);
            column.draw(SettingsColumn.arr(panel, "groups"), parse(session.settings()), mx, my);
        } else f.drawString(I18n.format("baseplanner.starting"), x + 5, bodyY + 4, Theme.MUTE);
    }

    private void drawExport(int x, int y, int w, int mx, int my) {
        FontRenderer f = fontRendererObj;
        int yy = y + 5;
        // the buttons first: in a small window the text under them is what runs off the bottom
        String[][] acts = { { "baseplanner.save", "pri" }, { "baseplanner.place", "" }, { "baseplanner.placeBack", "" },
            { "baseplanner.paste", "" }, { "baseplanner.buildNow", "" }, { "baseplanner.tiles", "" },
            { "baseplanner.buildUndo", "" } };
        for (String[] a : acts) {
            String label = "baseplanner.tiles".equals(a[0]) && ServerLink.placingTiles() ? "baseplanner.tiles.stop"
                : a[0];
            addAction(a[0], x + 5, yy, Math.min(w - 10, 140), 16, I18n.format(label), !a[1].isEmpty());
            yy += 18;
        }
        yy += 4;
        for (String l : placeLines()) for (String part : Draw.wrap(l, w - 10)) {
            f.drawString(part, x + 5, yy, Theme.INK);
            yy += 10;
        }
    }

    // the right side: the Map / In the world tabs, the layer slider, the map, and the numbers
    private void drawPreview(int x, int y, int w, int h, int mx, int my) {
        FontRenderer f = fontRendererObj;
        Draw.rect(x, y, w, h, Theme.BG);
        int tx = tabs(x + 4, y + 4, false);
        int layers = map.layers();
        if (shown != layerOf && layers > 0) {
            layerOf = shown; // a new base: start just above its main floor, as the page's Layers view
            layer = view3d ? layers - 1 : Math.min(layers - 1, shown.floorY + 1); // the 3D view: all of it
        }
        String lt = I18n.format("baseplanner.layer");
        f.drawString(lt, tx + 6, y + 5, Theme.INK);
        int sx = tx + 10 + f.getStringWidth(lt), sw = x + w - 4 - 26 - sx;
        if (layers > 0 && sw > 20) {
            if (layerDrag >= 0)
                layer = Math.max(0, Math.min(layers - 1, Math.round((mx - sx) / (float) sw * (layers - 1))));
            int k = Math.round((sw - 5) * layer / (float) Math.max(1, layers - 1));
            Draw.rect(sx, y + 8, sw, 2, Theme.RULE);
            Draw.rect(sx, y + 8, k + 2, 2, Theme.GLOW);
            Draw.rect(sx + k, y + 5, 5, 8, 0xFF000000);
            Draw.rect(sx + k + 1, y + 6, 3, 6, Theme.GLOW);
            Draw.sunk(x + w - 26, y + 3, 22, 12);
            String v = String.valueOf(layer - (shown == null ? 0 : shown.floorY));
            f.drawStringWithShadow(v, x + w - 7 - f.getStringWidth(v), y + 5, Theme.NUM);
            final int fsx = sx;
            buttons.add(new Button(sx - 2, y + 3, sw + 4, 12, "", false, true, () -> layerDrag = fsx, null));
        }
        int mapY = y + 19, mapH = h - 19 - STATS - 4;
        Draw.rect(x + 4, mapY, w - 8, mapH, 0xFF16302F);
        if (layers > 0 && view3d) {
            if (ClientConfig.maxBlocks3d > 0 && map.blocks() <= ClientConfig.maxBlocks3d) {
                model.draw(
                    map.cells(),
                    map.width(),
                    layers,
                    map.length(),
                    layer,
                    x + 6,
                    mapY + 2,
                    w - 12,
                    mapH - 4,
                    mx,
                    my);
                buttons.add(
                    new Button(x + 4, mapY, w - 8, mapH, "", false, true, () -> model.startDrag(pressX, pressY), null));
            } else {
                List<String> parts = Draw.wrap(
                    I18n.format("baseplanner.view3d.tooBig", String.format(Locale.ROOT, "%,d", map.blocks())),
                    w - 30);
                for (int i = 0; i < parts.size(); i++)
                    f.drawString(parts.get(i), x + 14, mapY + 10 + i * 10, Theme.MUTE);
            }
        } else if (layers > 0) {
            map.draw(layer, x + 6, mapY + 2, w - 12, mapH - 4);
            if (roomsOnMap()) for (int[] b : RoomsPanel.outlines(rooms, layer)) map.outline(b);
        }
        if (stale())
            addAction("baseplanner.rebuild", x + w - 70, mapY + 4, 62, 16, I18n.format("baseplanner.rebuild"), true);
        note(x, mapY + mapH, w);
        stats(x, y + h - STATS, w);
    }

    private static String[] tabLabels() {
        return new String[] { I18n.format("baseplanner.tab.map"), I18n.format("baseplanner.tab.3d"),
            I18n.format("baseplanner.tab.world") };
    }

    private int tabs(int x, int y, boolean world) {
        String[] labels = tabLabels();
        int total = tabsWidth();
        Draw.rect(x - 1, y - 1, total + 2, 12, 0xFF000000);
        int tx = x;
        for (int i = 0; i < labels.length; i++) {
            boolean on = world ? i == 2 : i == (view3d ? 1 : 0);
            int wl = Draw.smallWidth(labels[i].toUpperCase(Locale.ROOT)) + 12;
            Draw.rect(tx, y, wl, 10, on ? Theme.GLOW : Theme.argb("btn-face"));
            Draw.small(
                labels[i],
                tx + 6,
                y + (Draw.halfText() ? 3 : 1),
                on ? Theme.argb("pri-ink") : Theme.argb("btn-ink"));
            boolean toSide = i == 2, to3d = i == 1;
            buttons.add(new Button(tx, y, wl, 10, "", false, true, () -> {
                side = toSide;
                if (!toSide) showView(to3d);
                column.toTop();
                if (side && !java.util.Arrays.asList(SIDE_SECTIONS)
                    .contains(section)) section = "plan";
            }, null));
            tx += wl;
        }
        return tx;
    }

    private void stats(int x, int y, int w) {
        FontRenderer f = fontRendererObj;
        Draw.rect(x, y, w, STATS, Theme.BAND);
        Draw.rect(x, y, w, 1, Theme.RULE);
        if (shown == null) return;
        String[][] items = {
            { shown.width + "x" + shown.length,
                I18n.format("baseplanner.stat.chunks", (shown.width + 15) / 16, (shown.length + 15) / 16) },
            { String.valueOf(shown.height), I18n.format("baseplanner.stat.tall") },
            { String.format(Locale.ROOT, "%,d", map.blocks()), I18n.format("baseplanner.stat.blocks") },
            { String.valueOf(shown.problems.size()), I18n.format("baseplanner.stat.problems") },
            { String.valueOf(shown.notes.size()), I18n.format("baseplanner.stat.notes") } };
        int cw = w / items.length;
        for (int i = 0; i < items.length; i++) {
            int sx = x + i * cw + 5;
            if (i > 0) Draw.rect(x + i * cw, y + 2, 1, 18, Theme.RULE);
            boolean bad = i == 3 && !shown.problems.isEmpty() || i == 4 && !shown.notes.isEmpty();
            f.drawStringWithShadow(Draw.fit(items[i][0], cw - 8), sx, y + 3, bad ? Theme.WARN : Theme.OK);
            Draw.small(Draw.fit(items[i][1], (cw - 8) * (Draw.halfText() ? 2 : 1)), sx, y + 13, Theme.MUTE);
        }
        // the problems and the notes (the page's list under the figures) show under the mouse
        for (int k = 3; k <= 4; k++) {
            List<String> of = k == 3 ? shown.problems : shown.notes;
            if (of.isEmpty() || !Mouse.isCreated()) continue;
            int mx = Mouse.getX() * width / mc.displayWidth, my = height - Mouse.getY() * height / mc.displayHeight - 1;
            if (mx >= x + k * cw && my >= y && mx < x + (k + 1) * cw && my < y + STATS) tip = notesTip(of);
        }
    }

    private static List<String> notesTip(List<String> of) {
        List<String> lines = new ArrayList<>();
        for (String p : of) {
            if (!lines.isEmpty()) lines.add("");
            lines.addAll(Draw.wrap(p, 240));
        }
        return lines;
    }

    // the side panel over the world: the settings on the left, the game beside it
    private void drawSide(int mx, int my) {
        FontRenderer f = fontRendererObj;
        int w = Math.max(176, Math.min(230, width / 3));
        Draw.rect(0, 0, w, height, Theme.alpha(Theme.BG, 240));
        Draw.rect(w, 0, 1, height, Theme.GLOW);
        Draw.rect(0, 0, w, BAND, Theme.BAND);
        f.drawStringWithShadow(
            I18n.format("baseplanner.titleShort")
                .toUpperCase(Locale.ROOT),
            5,
            5,
            Theme.GLOW);
        tabs(w - 4 - tabsWidth(), 4, true);
        Draw.hazard(0, BAND, w, STRIPE);
        // the sections in a row of icons
        int step = (w - 8) / SIDE_SECTIONS.length, ty = BAND + STRIPE + 2;
        for (int i = 0; i < SIDE_SECTIONS.length; i++) {
            String k = SIDE_SECTIONS[i];
            int ix = 4 + i * step;
            boolean on = k.equals(section);
            if (on) {
                Draw.rect(ix, ty - 1, step, 19, Theme.PLATE);
                Draw.rect(ix, ty + 17, step, 2, Theme.GLOW);
            }
            icon(k, ix + step / 2 - 8, ty);
            buttons.add(new Button(ix, ty - 1, step, 20, "", false, true, () -> pick(k), null));
            if (ix <= mx && mx < ix + step && my >= ty - 1 && my < ty + 19)
                tip = lines(I18n.format("baseplanner.section." + k));
        }
        int top = ty + 21;
        Draw.rect(0, top, w, 1, Theme.RULE);
        int foot = 44;
        drawColumn(0, top + 1, w, height - top - 1 - foot, mx, my);
        // the numbers and the actions at the foot
        int fy = height - foot;
        Draw.rect(0, fy, w, foot, Theme.BAND);
        Draw.rect(0, fy, w, 1, Theme.RULE);
        String note = busy() != null ? busy() : status;
        if (note != null) f.drawString(
            Draw.fit(note, w - 10),
            5,
            fy + 5,
            busy() != null ? Theme.GLOW : statusBad ? Theme.WARN : Theme.OK);
        else if (shown != null) {
            f.drawStringWithShadow(shown.width + "x" + shown.length + "x" + shown.height, 5, fy + 4, Theme.OK);
            String p = shown.problems.isEmpty() ? I18n.format("baseplanner.stat.ok")
                : I18n.format("baseplanner.stat.problemsN", shown.problems.size());
            f.drawStringWithShadow(
                Draw.fit(p, w / 2 - 6),
                w / 2,
                fy + 4,
                shown.problems.isEmpty() ? Theme.OK : Theme.WARN);
            if (mx >= 0 && mx < w && my >= fy && my < fy + 16) {
                List<String> all = new ArrayList<>(shown.problems);
                all.addAll(shown.notes);
                if (!all.isEmpty()) tip = notesTip(all);
            }
        }
        int bx = 4;
        String[][] acts = { { "baseplanner.randomize", "pri" },
            { stale() ? "baseplanner.rebuild" : "baseplanner.place", "" }, { "baseplanner.undo", "" } };
        for (String[] a : acts) {
            String l = I18n.format(a[0]);
            int bw = f.getStringWidth(l) + 8;
            if (bx + bw > w - 4) break;
            addAction(a[0], bx, fy + 18, bw, 16, l, !a[1].isEmpty());
            bx += bw + 3;
        }
        // the world side: what the base in the world is doing
        String n = I18n
            .format(Placement.mode == Placement.Mode.OFF ? "baseplanner.side.notPlaced" : "baseplanner.side.placed");
        List<String> lines = Draw.wrap(n, 150);
        int nx = width - 162, ny = height - 10 - lines.size() * 10;
        Draw.rect(nx - 4, ny - 4, 162, lines.size() * 10 + 6, Theme.alpha(Theme.BAND, 220));
        for (int i = 0; i < lines.size(); i++) f.drawString(lines.get(i), nx, ny + i * 10, Theme.INK);
    }

    private int tabsWidth() {
        int total = 0;
        for (String l : tabLabels()) total += Draw.smallWidth(l.toUpperCase(Locale.ROOT)) + 12;
        return total;
    }

    // a window over the screen (Castle options, Per-floor plans...), as the page's
    private void drawWindow(int mx, int my) {
        JsonObject win = form == null ? null
            : form.getAsJsonObject("windows")
                .getAsJsonObject(window);
        if (win == null) {
            window = null;
            return;
        }
        GL11.glPushMatrix();
        GL11.glTranslatef(0, 0, 200);
        Draw.rect(0, 0, width, height, 0x8C000000);
        int w = Math.min(300, width - 40), h = height - 40, x = (width - w) / 2, y = 20;
        Draw.rect(x - 1, y - 1, w + 2, h + 2, 0xFF000000);
        Draw.rect(x, y, w, h, Theme.PANEL);
        Draw.rect(x, y, w, 16, Theme.BAND);
        Draw.rect(x, y + 16, w, 2, Theme.GLOW);
        fontRendererObj.drawStringWithShadow(SettingsColumn.str(win, "label"), x + 5, y + 4, Theme.GLOW);
        buttons.add(new Button(x + w - 16, y + 2, 13, 12, "x", false, true, () -> window = null, null));
        JsonArray groups = new JsonArray();
        JsonObject g = new JsonObject();
        g.addProperty("label", SettingsColumn.str(win, "label"));
        JsonArray items = new JsonArray();
        for (JsonElement i : SettingsColumn.arr(win, "items")) items.add(i);
        if ("themeWin".equals(window)) {
            JsonObject list = new JsonObject();
            list.addProperty("type", "custom");
            list.addProperty("key", "themeList");
            items.add(list);
        }
        g.add("items", items);
        groups.add(g);
        winColumn.place(x, y + 19, w, h - 19);
        winColumn.draw(groups, parse(session.settings()), mx, my);
        GL11.glPopMatrix();
    }

    private void addAction(String key, int x, int y, int w, int h, String label, boolean primary) {
        boolean engine = session.engineProblem() == null, ready = engine && session.settings() != null;
        String why = null;
        Runnable click;
        boolean enabled;
        switch (key) {
            case "baseplanner.randomize":
                enabled = ready && tasks.stream()
                    .noneMatch(t -> t.busy != null);
                click = () -> randomize(random.nextInt() & 0x7fffffff);
                break;
            case "baseplanner.undo":
                enabled = ready && session.canUndo();
                why = I18n.format("baseplanner.undo.none");
                click = this::undo;
                break;
            case "baseplanner.place":
                enabled = ready && mc != null && mc.theWorld != null && !stale();
                why = I18n.format(stale() ? "baseplanner.stale" : "baseplanner.place.needWorld");
                click = this::place;
                break;
            case "baseplanner.placeBack":
                enabled = ready && mc != null
                    && mc.theWorld != null
                    && !stale()
                    && Placement.lastPlace(session.settings()) != null;
                why = I18n.format(
                    mc == null || mc.theWorld == null ? "baseplanner.place.needWorld"
                        : stale() ? "baseplanner.stale" : "baseplanner.placeBack.none");
                click = () -> {
                    Placement.placeBack(session);
                    mc.displayGuiScreen(null);
                };
                break;
            case "baseplanner.paste":
                enabled = Placement.inWorldEdit();
                why = weLine();
                click = this::paste;
                break;
            case "baseplanner.buildNow":
                enabled = mc != null && mc.theWorld != null
                    && ServerLink.canBuild()
                    && !ServerLink.busy()
                    && Placement.buildable();
                why = buildWhy();
                click = () -> { if (Placement.build()) mc.displayGuiScreen(null); };
                break;
            case "baseplanner.tiles":
                enabled = mc != null && mc.theWorld != null
                    && (ServerLink.placingTiles()
                        || ServerLink.canPlaceTiles() && !ServerLink.busy() && Placement.buildable());
                why = I18n.format(
                    mc == null || mc.theWorld == null ? "baseplanner.place.needWorld"
                        : !ServerLink.known() ? "baseplanner.tiles.noServer"
                            : !ServerLink.canPlaceTiles() ? "baseplanner.tiles.notAllowed"
                                : ServerLink.busy() ? "baseplanner.build.busy" : "baseplanner.tiles.lockFirst");
                click = () -> {
                    if (ServerLink.placingTiles()) ServerLink.stopTiles();
                    else if (Placement.placeTiles()) mc.displayGuiScreen(null);
                };
                break;
            case "baseplanner.buildUndo":
                enabled = mc != null && mc.theWorld != null && ServerLink.canUndo();
                why = ServerLink.busy() ? I18n.format("baseplanner.build.busy")
                    : I18n.format("baseplanner.build.nothing");
                click = ServerLink::undo;
                break;
            case "baseplanner.rebuild":
                enabled = ready;
                click = this::build;
                break;
            case "baseplanner.export":
                enabled = true;
                click = () -> pick("export");
                break;
            default: // save
                enabled = engine && session.built() != null && !stale();
                why = I18n.format(stale() ? "baseplanner.stale" : "baseplanner.save.wait");
                click = this::save;
        }
        buttons.add(new Button(x, y, w, h, label, primary, enabled, click, why));
    }

    // where WorldEdit stands: in this game, on the server through the server half, or out of reach
    private String weLine() {
        if (mc == null || mc.theWorld == null) return I18n.format("baseplanner.we.noWorld");
        if (Placement.worldEditReachable())
            return I18n.format(Placement.inWorldEdit() ? "baseplanner.we.ready" : "baseplanner.we.lockFirst");
        if (mc.isSingleplayer()) return I18n.format("baseplanner.we.absent");
        return I18n.format(ServerLink.known() ? "baseplanner.we.notOnServer" : "baseplanner.we.server");
    }

    private String buildWhy() {
        if (mc == null || mc.theWorld == null) return I18n.format("baseplanner.place.needWorld");
        if (!ServerLink.known()) return I18n.format("baseplanner.build.noServer");
        if (!ServerLink.canBuild()) return I18n.format("baseplanner.build.notAllowed");
        if (ServerLink.busy()) return I18n.format("baseplanner.build.busy");
        return I18n.format("baseplanner.build.lockFirst");
    }

    private List<String> placeLines() {
        List<String> out = new ArrayList<>();
        JsonObject s = parse(session.settings());
        if (s != null) out.add(I18n.format("baseplanner.plot.front", front(s)));
        if (Placement.mode == Placement.Mode.OFF) out.add(I18n.format("baseplanner.place.how"));
        else {
            out.add(
                I18n.format(
                    Placement.mode == Placement.Mode.LOCKED ? "baseplanner.place.locked"
                        : "baseplanner.place.following",
                    Placement.front(),
                    Placement.x0,
                    Placement.y0,
                    Placement.z0));
            if (SchematicaLink.loaded() != null)
                out.add(I18n.format("baseplanner.place.inSchematica", Placement.fileName()));
            else if (Placement.fileName() != null)
                out.add(I18n.format("baseplanner.place.saved", Placement.fileName()));
        }
        out.add(weLine());
        if (mc.theWorld != null && ServerLink.status != null) out.add(ServerLink.status);
        if (mc.theWorld != null && ServerLink.tiles != null) out.addAll(ServerLink.tiles);
        if (shown != null) for (String wn : shown.notes) out.add(wn);
        return out;
    }

    // ------------------------------------------------------------------------------------------------- the form

    private JsonObject panel(String key) {
        if (form == null) return null;
        for (JsonElement p : form.getAsJsonArray("panels"))
            if (key.equals(SettingsColumn.str(p.getAsJsonObject(), "key"))) return p.getAsJsonObject();
        return null;
    }

    // a section padlock's settings: those in the panel and in the windows it opens (settings.js sectionLocks)
    private List<String> sectionLocks(JsonObject panel) {
        List<String> keys = new ArrayList<>();
        for (JsonElement g : SettingsColumn.arr(panel, "groups")) for (JsonElement i : SettingsColumn.arr(g, "items")) {
            String k = SettingsColumn.str(i.getAsJsonObject(), "lock");
            if (!k.isEmpty()) keys.add(k);
        }
        for (java.util.Map.Entry<String, JsonElement> w : form.getAsJsonObject("windows")
            .entrySet()) {
            if (!SettingsColumn.str(panel, "key")
                .equals(
                    SettingsColumn.str(
                        w.getValue()
                            .getAsJsonObject(),
                        "panel")))
                continue;
            for (JsonElement i : SettingsColumn.arr(w.getValue(), "items")) {
                String k = SettingsColumn.str(i.getAsJsonObject(), "lock");
                if (!k.isEmpty()) keys.add(k);
            }
        }
        return keys;
    }

    // the settings whose label or help has the words looked for, from every section and window, as the page's find
    private JsonArray found() {
        JsonArray out = new JsonArray();
        if (form == null) return out;
        String q = find.toLowerCase(Locale.ROOT);
        for (JsonElement pe : form.getAsJsonArray("panels")) {
            JsonObject p = pe.getAsJsonObject();
            JsonArray items = new JsonArray();
            for (JsonObject i : menu.found(SettingsColumn.str(p, "key"), q)) items.add(i);
            for (JsonElement g : SettingsColumn.arr(p, "groups")) {
                if (SettingsColumn.bool(g.getAsJsonObject(), "hidden")) continue;
                for (JsonElement i : SettingsColumn.arr(g, "items")) if (matches(i.getAsJsonObject(), q)) items.add(i);
            }
            for (java.util.Map.Entry<String, JsonElement> w : form.getAsJsonObject("windows")
                .entrySet())
                if (SettingsColumn.str(p, "key")
                    .equals(
                        SettingsColumn.str(
                            w.getValue()
                                .getAsJsonObject(),
                            "panel")))
                    for (JsonElement i : SettingsColumn.arr(w.getValue(), "items"))
                        if (matches(i.getAsJsonObject(), q)) items.add(i);
            if (items.size() == 0) continue;
            JsonObject g = new JsonObject();
            g.addProperty("label", SettingsColumn.str(p, "label"));
            g.add("items", items);
            out.add(g);
        }
        return out;
    }

    private boolean matches(JsonObject i, String q) {
        String type = SettingsColumn.str(i, "type");
        if (menu.galleryOf(SettingsColumn.str(i, "key")) != null) return false; // (a row of its menu, above)
        if (SettingsColumn.bool(i, "hidden") || "hint".equals(type) || "more".equals(type) || "custom".equals(type))
            return false;
        return (SettingsColumn.str(i, "label") + " " + SettingsColumn.str(i, "help")).toLowerCase(Locale.ROOT)
            .contains(q);
    }

    // ------------------------------------------------------------------------------------------------- input

    @Override
    protected void mouseClicked(int mx, int my, int button) {
        pressX = mx;
        pressY = my;
        // right-click a block: NEI's recipes for it (shift: its uses), as the keys do where they would type
        if (button == 1 && NeiLink.hovered() != null && NeiLink.open(isShiftKeyDown())) return;
        if (picker != null) {
            if (button == 0) picker.click(mx, my);
            return;
        }
        if (overlay != null) {
            if (button == 0) overlay.click(mx, my);
            return;
        }
        if (window != null) {
            for (int i = buttons.size() - 1; i >= 0; i--) {
                Button b = buttons.get(i);
                if (b.label.equals("x") && b.over(mx, my)) {
                    b.click.run();
                    return;
                }
            }
            if (!winColumn.click(mx, my, button) && !winColumn.inside(mx, my)) window = null;
            return;
        }
        // (an open dropdown takes the press wherever it is; else each of them hears it, to end what is typed there)
        SettingsColumn open = column.dropdown() != null ? column : menu.body.dropdown() != null ? menu.body : null;
        boolean used = false;
        for (SettingsColumn c : new SettingsColumn[] { column, menu.head, menu.body })
            if (open == null || c == open) used |= c.click(mx, my, button);
        if (used) {
            finding = false;
            return;
        }
        if (button != 0) return;
        boolean wasFinding = finding;
        finding = false;
        for (int i = buttons.size() - 1; i >= 0; i--) {
            Button b = buttons.get(i);
            if (b.over(mx, my) && b.enabled) {
                b.click.run();
                return;
            }
        }
        if (wasFinding && find.isEmpty()) finding = false;
        // a room on the map, with the Rooms section open
        int[] b = roomsOnMap() ? map.blockAt(mx, my) : null;
        if (b != null) RoomsPanel.pickAt(rooms, layer, b[0], b[1], isCtrlKeyDown() || isShiftKeyDown());
    }

    // whether the map shows the rooms picked in the Rooms section
    private boolean roomsOnMap() {
        return "rooms".equals(section) && !side && !view3d && rooms != null;
    }

    /** The map, for the autotest. */
    MapView map() {
        return map;
    }

    int layer() {
        return layer;
    }

    @Override
    protected void mouseClickMove(int mx, int my, int button, long time) {
        (window != null ? winColumn : column).dragTo(mx, my);
        if (window == null) menu.body.dragTo(mx, my);
    }

    @Override
    protected void mouseMovedOrUp(int mx, int my, int which) {
        if (which == 0 || which == 1) menu.body.release();
        if (which == 1) { // (erasing on a drawing's grid)
            column.release();
            winColumn.release();
        }
        if (which == 0) {
            column.release();
            winColumn.release();
            layerDrag = -1;
            model.release();
        }
    }

    @Override
    public void handleMouseInput() {
        super.handleMouseInput();
        int d = Mouse.getEventDWheel();
        if (d == 0) return;
        if (picker != null) {
            picker.wheel(d);
            return;
        }
        if (overlay != null) {
            overlay.wheel(d);
            return;
        }
        int mx = Mouse.getEventX() * width / mc.displayWidth,
            my = height - Mouse.getEventY() * height / mc.displayHeight - 1;
        if (window != null) winColumn.wheel(mx, my, d);
        else if (menu.head.inside(mx, my) && menu.pinned()) menu.body.wheel(menu.body.x + 1, menu.body.y + 1, d);
        else if (!column.wheel(mx, my, d) && !menu.body.wheel(mx, my, d)
            && !menu.galleryOpen()
            && !side
            && map.layers() > 0) layer = Math.max(0, Math.min(map.layers() - 1, layer + Integer.signum(d)));
    }

    @Override
    protected void keyTyped(char c, int code) {
        // NEI's Recipe and Usage keys over a block, unless the keys are typing into a box
        boolean typing = picker != null ? picker.typesLetters()
            : overlay != null ? overlay.typing()
                : column.typing() || winColumn.typing() || menu.body.typing() || finding;
        if (!typing && NeiLink.key(code)) return;
        if (picker != null) {
            picker.key(c, code);
            return;
        }
        if (overlay != null) {
            overlay.key(c, code);
            return;
        }
        if (window != null) {
            if (winColumn.key(c, code)) return;
            if (code == Keyboard.KEY_ESCAPE) {
                window = null;
                return;
            }
        }
        if (column.key(c, code) || menu.body.key(c, code)) return;
        if (finding) {
            if (code == Keyboard.KEY_ESCAPE || code == Keyboard.KEY_RETURN) finding = false;
            else if (code == Keyboard.KEY_BACK) {
                if (!find.isEmpty()) find = find.substring(0, find.length() - 1);
            } else if (c >= ' ' && find.length() < 40) find += c;
            column.toTop();
            return;
        }
        if (menu.galleryOpen()) {
            if (code == Keyboard.KEY_ESCAPE) menu.closeGallery();
            else if (code == Keyboard.KEY_LEFT) menu.step(-1);
            else if (code == Keyboard.KEY_RIGHT) menu.step(1);
            if (code == Keyboard.KEY_ESCAPE || code == Keyboard.KEY_LEFT || code == Keyboard.KEY_RIGHT) return;
        }
        if (code == ClientProxy.openKey()) {
            mc.displayGuiScreen(null);
            return;
        }
        super.keyTyped(c, code);
    }

    // ------------------------------------------------------------------------------------------------- helpers

    @Override
    public void say(String s) {
        status = s;
        statusBad = false;
        statusAt = System.currentTimeMillis();
    }

    @Override
    public void fail(String s) {
        status = s;
        statusBad = true;
        statusAt = System.currentTimeMillis();
    }

    private static List<String> lines(String s) {
        List<String> l = new ArrayList<>();
        l.add(s);
        return l;
    }

    static JsonObject parse(String json) {
        try {
            return json == null ? null
                : new JsonParser().parse(json)
                    .getAsJsonObject();
        } catch (RuntimeException e) {
            return null;
        }
    }

    private static String front(JsonObject o) {
        try {
            return com.druidicdata.baseplanner.engine.Facing.front(Integer.parseInt(SettingsColumn.str(o, "facing")));
        } catch (NumberFormatException e) {
            return "?";
        }
    }
}
