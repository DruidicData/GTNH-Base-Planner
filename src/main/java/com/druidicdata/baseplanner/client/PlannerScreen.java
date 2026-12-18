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
 * The planner screen (phase 2: the bare one). Randomize picks a new usable base exactly as the website's Randomize
 * button does, Build again rebuilds the current plan, and Save .schematic writes it to the schematics folder for
 * Schematica. Builds run on the engine's own thread; this screen only polls them, so the game never freezes.
 */
public class PlannerScreen extends GuiScreen {

    static final int RANDOMIZE = 0, BUILD = 1, SAVE = 2, DONE = 3;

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
        int w = 98, gap = 4, x = width / 2 - (4 * w + 3 * gap) / 2, y = height - 28;
        buttonList.add(new GuiButton(RANDOMIZE, x, y, w, 20, I18n.format("baseplanner.randomize")));
        buttonList.add(new GuiButton(BUILD, x + (w + gap), y, w, 20, I18n.format("baseplanner.build")));
        buttonList.add(new GuiButton(SAVE, x + 2 * (w + gap), y, w, 20, I18n.format("baseplanner.save")));
        buttonList.add(new GuiButton(DONE, x + 3 * (w + gap), y, w, 20, I18n.format("gui.done")));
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
        drawDefaultBackground();
        int cx = width / 2, y = 12;
        drawCenteredString(fontRendererObj, I18n.format("baseplanner.title"), cx, y, 0xFFFFFF);
        drawCenteredString(
            fontRendererObj,
            I18n.format("baseplanner.coreVersion", Engine.coreVersion()),
            cx,
            y + 11,
            0x808080);
        y += 32;
        int left = Math.max(10, cx - 180), wrap = Math.min(360, width - 20);
        List<String> lines = new ArrayList<>();
        JsonObject s = settings();
        if (s != null) {
            String theme = str(s, "preset").isEmpty() ? str(s, "paletteFrom") : str(s, "preset");
            lines.add(I18n.format("baseplanner.plan", str(s, "style"), str(s, "seed"), theme));
            lines.add(
                I18n.format("baseplanner.plot", str(s, "width"), str(s, "length"), str(s, "floors"), str(s, "facing")));
        }
        Built b = session.built();
        if (b != null) {
            lines.add(I18n.format("baseplanner.size", b.width, b.height, b.length, b.millis));
            for (String w : b.warnings) lines.add("\u00a7e" + w);
            for (String p : b.problems) lines.add("\u00a7c" + p);
        }
        for (String l : lines) for (String part : fontRendererObj.listFormattedStringToWidth(l, wrap)) {
            fontRendererObj.drawStringWithShadow(part, left, y, 0xE0E0E0);
            y += 10;
        }
        String note = busy != null ? I18n.format(busy) : status;
        if (note != null) {
            y = height - 44
                - 10 * (fontRendererObj.listFormattedStringToWidth(note, wrap)
                    .size() - 1);
            for (String part : fontRendererObj.listFormattedStringToWidth(note, wrap)) {
                drawCenteredString(
                    fontRendererObj,
                    part,
                    cx,
                    y,
                    busy != null ? 0xFFFF80 : statusBad ? 0xFF6060 : 0x80FF80);
                y += 10;
            }
        }
        super.drawScreen(mouseX, mouseY, partialTicks);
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
            GuiButton b = (GuiButton) o;
            if (b.id == RANDOMIZE || b.id == BUILD) b.enabled = engine && idle && session.settings() != null;
            if (b.id == SAVE) b.enabled = engine && idle && session.built() != null;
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

    private static String str(JsonObject o, String key) {
        JsonElement e = o == null ? null : o.get(key);
        return e == null || e.isJsonNull() ? "" : e.isJsonPrimitive() ? e.getAsString() : e.toString();
    }
}
