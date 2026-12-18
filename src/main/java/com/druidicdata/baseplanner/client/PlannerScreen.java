package com.druidicdata.baseplanner.client;

import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Future;
import java.util.function.Consumer;

import net.minecraft.client.gui.GuiButton;
import net.minecraft.client.gui.GuiScreen;
import net.minecraft.client.resources.I18n;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.engine.Built;
import com.druidicdata.baseplanner.engine.Engine;
import com.druidicdata.baseplanner.engine.Randomized;
import com.druidicdata.baseplanner.engine.SchematicFile;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

/**
 * The planner screen, drawn in the website's colours. Randomize picks a new usable base exactly as the website's
 * Randomize button does, Build again rebuilds the current plan, Save .schematic writes it to the schematics folder
 * for Schematica, Place here puts it in the world (see {@link Placement}), and Paste with WorldEdit pastes a placed
 * base in single player. Builds run on the engine's own thread; this screen only polls them, so the game never
 * freezes.
 */
public class PlannerScreen extends GuiScreen {

    static final int RANDOMIZE = 0, BUILD = 1, SAVE = 2, DONE = 3, PLACE = 4, PASTE = 5;
    private static final int BAND = 22;
    private int rows = 1;

    private final Session session;
    private final Random random = new Random();
    private Future<?> pending;
    private Consumer<Object> then;
    private String busy, status;
    private boolean statusBad;

    public PlannerScreen(Session session) {
        this.session = session;
    }

    @Override
    public void initGui() {
        buttonList.clear();
        String[] labels = { "baseplanner.randomize", "baseplanner.build", "baseplanner.save", "baseplanner.place",
            "baseplanner.paste", "gui.done" };
        int[] ids = { RANDOMIZE, BUILD, SAVE, PLACE, PASTE, DONE };
        // one row of buttons when they fit, else two rows of three (a narrow window or a large GUI scale)
        int gap = 4, need = 0;
        for (String l : labels) need = Math.max(need, fontRendererObj.getStringWidth(I18n.format(l)) + 12);
        rows = 6 * need + 5 * gap <= width - 20 ? 1 : 2;
        int perRow = 6 / rows, w = Math.max(need, Math.min(104, (width - 20 - (perRow - 1) * gap) / perRow)),
            x = width / 2 - (perRow * w + (perRow - 1) * gap) / 2;
        for (int i = 0; i < ids.length; i++) buttonList.add(
            new ThemedButton(
                ids[i],
                x + i % perRow * (w + gap),
                height - 6 - 20 * rows - (rows - 1) * gap + i / perRow * (20 + gap),
                w,
                20,
                I18n.format(labels[i]),
                ids[i] == RANDOMIZE));
        if (session.engineProblem() != null) fail(session.engineProblem());
        else if (pending == null && session.settings() == null) start(
            session.engine()
                .defaults(),
            s -> {
                session.setSettings((String) s);
                build();
            },
            "baseplanner.starting");
        else if (pending == null && session.built() == null) build();
        updateButtons();
    }

    @Override
    public boolean doesGuiPauseGame() {
        return false;
    }

    @Override
    protected void actionPerformed(GuiButton b) {
        if (!b.enabled) return;
        if (b.id == RANDOMIZE) randomize(random.nextInt() & 0x7fffffff);
        else if (b.id == BUILD) build();
        else if (b.id == SAVE) save();
        else if (b.id == DONE) mc.displayGuiScreen(null);
        else if (b.id == PLACE) {
            Placement.begin(session);
            mc.displayGuiScreen(null);
        } else if (b.id == PASTE) {
            WorldEditLink.paste();
            mc.displayGuiScreen(null);
        }
    }

    /** Randomize with a given seed (the autotest uses a fixed one). */
    void randomize(int seed) {
        start(
            session.engine()
                .randomize(session.settings(), seed),
            o -> {
                Randomized r = (Randomized) o;
                if (r.settings == null) {
                    fail(I18n.format("baseplanner.noBase", r.tried, r.problems.isEmpty() ? "?" : r.problems.get(0)));
                    return;
                }
                session.setSettings(r.settings);
                say(I18n.format(r.tried == 1 ? "baseplanner.passed" : "baseplanner.passedTries", r.tried));
                build();
            },
            "baseplanner.randomizing");
    }

    void build() {
        Engine engine = session.engine();
        start(engine.generate(session.settings()), o -> session.setBuilt((Built) o), "baseplanner.building");
    }

    /** Saves the current base; returns the file, or null. */
    File save() {
        Built b = session.built();
        if (b == null) return null;
        try {
            JsonObject s = settings();
            File f = SchematicFile
                .save(session.schematicsDir(), "base-" + str(s, "style") + "-" + str(s, "seed"), b.nbt);
            say(I18n.format("baseplanner.saved", "schematics/" + f.getName()));
            return f;
        } catch (Exception e) {
            BasePlanner.LOG.error("Could not save the schematic", e);
            fail(I18n.format("baseplanner.saveFailed", e.getMessage()));
            return null;
        }
    }

    boolean isBusy() {
        return pending != null;
    }

    @Override
    public void updateScreen() {
        if (pending != null && pending.isDone()) {
            Future<?> f = pending;
            Consumer<Object> next = then;
            pending = null;
            then = null;
            busy = null;
            try {
                next.accept(f.get());
            } catch (ExecutionException e) {
                Throwable c = e.getCause() != null ? e.getCause() : e;
                BasePlanner.LOG.error("The planner's engine failed", c);
                fail(
                    I18n.format(
                        "baseplanner.engineFailed",
                        c.getClass()
                            .getSimpleName() + ": "
                            + c.getMessage()));
            } catch (Exception e) {
                fail(String.valueOf(e));
            }
        }
        updateButtons();
    }

    @Override
    public void drawScreen(int mouseX, int mouseY, float partialTicks) {
        // the page: background, the dark band with its yellow rule, a panel
        drawRect(0, 0, width, height, Theme.BG);
        drawRect(0, 0, width, BAND, Theme.BAND);
        drawRect(0, BAND, width, BAND + 2, Theme.GLOW);
        fontRendererObj.drawString(I18n.format("baseplanner.title"), 8, 7, Theme.INK);
        String v = I18n.format("baseplanner.coreVersion", Engine.coreVersion());
        fontRendererObj.drawString(v, width - 8 - fontRendererObj.getStringWidth(v), 7, Theme.MUTE);
        int foot = 12 + 20 * rows + (rows - 1) * 4; // the band the buttons sit on
        drawRect(0, height - foot, width, height, Theme.BAND);
        drawRect(0, height - foot - 1, width, height - foot, Theme.RULE);
        int left = Math.max(10, width / 2 - 200), right = Math.min(width - 10, width / 2 + 200),
            wrap = right - left - 12;
        int top = BAND + 10, bottom = height - foot - 28;
        drawRect(left - 1, top - 1, right + 1, bottom + 1, Theme.RULE);
        drawRect(left, top, right, bottom, Theme.PANEL);
        int y = top + 6;
        JsonObject s = settings();
        y = heading(I18n.format("baseplanner.section.plan"), left + 6, y);
        if (s != null) {
            String theme = str(s, "preset").isEmpty() ? str(s, "paletteFrom") : str(s, "preset");
            y = text(
                I18n.format("baseplanner.plan", str(s, "style"), str(s, "seed"), theme),
                left + 6,
                y,
                wrap,
                Theme.INK);
            y = text(
                I18n.format("baseplanner.plot", str(s, "width"), str(s, "length"), str(s, "floors"), front(s)),
                left + 6,
                y,
                wrap,
                Theme.INK);
        }
        Built b = session.built();
        if (b != null) {
            y = text(
                I18n.format("baseplanner.size", b.width, b.height, b.length, b.millis),
                left + 6,
                y,
                wrap,
                Theme.MUTE);
            for (String w : b.warnings) y = text(w, left + 6, y, wrap, Theme.NUM);
            for (String p : b.problems) y = text(p, left + 6, y, wrap, Theme.WARN);
        }
        y += 4;
        y = heading(I18n.format("baseplanner.section.place"), left + 6, y);
        for (String l : placeLines()) y = text(l, left + 6, y, wrap, Theme.INK);
        String note = busy != null ? I18n.format(busy) : status;
        if (note != null) {
            List<?> parts = fontRendererObj.listFormattedStringToWidth(note, width - 20);
            int ny = bottom + 4 + (parts.size() == 1 ? 6 : 0);
            for (int i = 0; i < Math.min(2, parts.size()); i++) drawCenteredString(
                fontRendererObj,
                (String) parts.get(i),
                width / 2,
                ny + 10 * i,
                busy != null ? Theme.GLOW : statusBad ? Theme.WARN : Theme.OK);
        }
        super.drawScreen(mouseX, mouseY, partialTicks);
        for (Object o : buttonList) {
            ThemedButton t = (ThemedButton) o;
            if (!t.enabled && t.whyOff != null && t.func_146115_a()) drawHoveringText(
                fontRendererObj.listFormattedStringToWidth(t.whyOff, 220),
                mouseX,
                mouseY,
                fontRendererObj);
        }
    }

    private List<String> placeLines() {
        List<String> out = new ArrayList<>();
        if (Placement.mode == Placement.Mode.OFF) {
            out.add(I18n.format("baseplanner.place.how"));
        } else {
            out.add(
                I18n.format(
                    Placement.mode == Placement.Mode.LOCKED ? "baseplanner.place.locked"
                        : "baseplanner.place.following",
                    Placement.front(),
                    Placement.x0,
                    Placement.y0,
                    Placement.z0));
            String loaded = SchematicaLink.loaded();
            out.add(
                loaded != null ? I18n.format("baseplanner.place.inSchematica", Placement.fileName())
                    : Placement.fileName() != null ? I18n.format("baseplanner.place.saved", Placement.fileName()) : "");
        }
        out.add(
            !WorldEditLink.installed() ? I18n.format("baseplanner.we.absent")
                : mc.theWorld == null ? I18n.format("baseplanner.we.noWorld")
                    : !WorldEditLink.usable() ? I18n.format("baseplanner.we.server")
                        : Placement.inWorldEdit() ? I18n.format("baseplanner.we.ready")
                            : I18n.format("baseplanner.we.lockFirst"));
        return out;
    }

    private int heading(String t, int x, int y) {
        drawRect(x, y + 9, x + fontRendererObj.getStringWidth(t), y + 10, Theme.GLOW);
        fontRendererObj.drawString(t, x, y, Theme.GLOW);
        return y + 14;
    }

    private int text(String t, int x, int y, int wrap, int colour) {
        for (Object part : fontRendererObj.listFormattedStringToWidth(t, wrap)) {
            fontRendererObj.drawString((String) part, x, y, colour);
            y += 10;
        }
        return y;
    }

    @SuppressWarnings("unchecked")
    private <T> void start(Future<T> f, Consumer<Object> next, String what) {
        pending = f;
        then = next;
        busy = what;
        updateButtons();
    }

    private void say(String s) {
        status = s;
        statusBad = false;
    }

    private void fail(String s) {
        status = s;
        statusBad = true;
    }

    private void updateButtons() {
        boolean engine = session.engineProblem() == null, idle = pending == null;
        for (Object o : buttonList) {
            ThemedButton b = (ThemedButton) o;
            if (b.id == RANDOMIZE || b.id == BUILD) b.enabled = engine && idle && session.settings() != null;
            if (b.id == SAVE) b.enabled = engine && idle && session.built() != null;
            if (b.id == PLACE) {
                b.enabled = engine && idle && session.settings() != null && mc != null && mc.theWorld != null;
                b.whyOff = I18n.format("baseplanner.place.needWorld");
            }
            if (b.id == PASTE) {
                b.enabled = Placement.inWorldEdit();
                b.whyOff = !WorldEditLink.installed() ? I18n.format("baseplanner.we.absent")
                    : mc == null || mc.theWorld == null ? I18n.format("baseplanner.we.noWorld")
                        : !WorldEditLink.usable() ? I18n.format("baseplanner.we.server")
                            : I18n.format("baseplanner.we.lockFirst");
            }
        }
    }

    private JsonObject settings() {
        try {
            return session.settings() == null ? null
                : new JsonParser().parse(session.settings())
                    .getAsJsonObject();
        } catch (RuntimeException e) {
            return null;
        }
    }

    private static String front(JsonObject o) {
        try {
            return com.druidicdata.baseplanner.engine.Facing.front(Integer.parseInt(str(o, "facing")));
        } catch (NumberFormatException e) {
            return "?";
        }
    }

    private static String str(JsonObject o, String key) {
        JsonElement e = o == null ? null : o.get(key);
        return e == null || e.isJsonNull() ? "" : e.isJsonPrimitive() ? e.getAsString() : e.toString();
    }
}
