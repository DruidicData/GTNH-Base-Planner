package com.druidicdata.baseplanner.client;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.engine.Built;
import com.druidicdata.baseplanner.engine.Engine;
import com.druidicdata.baseplanner.engine.Natives;

/**
 * The player's planner: the engine (started on first use), the current plan's settings, kept in
 * {@code baseplanner/plan.json} in the game folder so it survives a restart, and the last base built from them.
 */
public final class Session {

    public final File root;
    private Engine engine, formEngine;
    private final java.util.ArrayDeque<String> undo = new java.util.ArrayDeque<>();
    private String settings;
    private Built built;
    private String engineProblem;
    /** The saved plans, and the name the current plan was last opened or saved under ("" if none). */
    final Plans plans;
    private String planName = "";

    Session(File gameDir) {
        root = new File(gameDir, "baseplanner");
        engineProblem = Natives.unsupported();
        if (engineProblem == null) {
            try {
                Natives.useFolder(root);
            } catch (RuntimeException e) {
                engineProblem = "Cannot set up the planner's engine: " + e.getMessage();
            }
        }
        plans = new Plans(root);
        try {
            File n = new File(root, "plan-name.txt");
            if (n.isFile()) planName = Plans.clean(Plans.read(n));
        } catch (IOException e) {
            BasePlanner.LOG.warn("Could not read the plan's name", e);
        }
        File f = planFile();
        if (f.isFile()) {
            try {
                settings = new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8);
            } catch (IOException e) {
                BasePlanner.LOG.warn("Could not read {}", f, e);
            }
        }
    }

    /** Why the engine can't run on this computer, or null. */
    public String engineProblem() {
        return engineProblem;
    }

    public synchronized Engine engine() {
        if (engine == null) engine = new Engine();
        return engine;
    }

    /**
     * A second engine for the settings screen (forms, one setting changed, padlocks), so a control never waits
     * behind a build on the first.
     */
    public synchronized Engine formEngine() {
        if (formEngine == null) formEngine = new Engine();
        return formEngine;
    }

    /** Keeps a plan to go back to (the page keeps 20). */
    void pushUndo(String plan) {
        if (plan == null) return;
        undo.push(plan);
        while (undo.size() > 20) undo.removeLast();
    }

    /** The plan to go back to, or null. */
    String popUndo() {
        return undo.poll();
    }

    boolean canUndo() {
        return !undo.isEmpty();
    }

    public String settings() {
        return settings;
    }

    public Built built() {
        return built;
    }

    void setBuilt(Built b) {
        built = b;
    }

    void setSettings(String json) {
        settings = json;
        built = null;
        try {
            if (!root.isDirectory()) root.mkdirs();
            Files.write(planFile().toPath(), json.getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            BasePlanner.LOG.warn("Could not save the plan", e);
        }
    }

    String planName() {
        return planName;
    }

    void setPlanName(String name) {
        planName = Plans.clean(name);
        try {
            if (!root.isDirectory()) root.mkdirs();
            Files.write(new File(root, "plan-name.txt").toPath(), planName.getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            BasePlanner.LOG.warn("Could not save the plan's name", e);
        }
    }

    /** Where saved schematics go: the schematics folder Schematica reads from. */
    public File schematicsDir() {
        return new File(root.getParentFile(), "schematics");
    }

    private File planFile() {
        return new File(root, "plan.json");
    }
}
