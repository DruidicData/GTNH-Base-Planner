package com.druidicdata.baseplanner.engine;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.PushbackInputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.GZIPInputStream;

import com.caoccao.javet.interop.V8Host;
import com.caoccao.javet.interop.V8Runtime;
import com.caoccao.javet.values.V8Value;
import com.caoccao.javet.values.reference.V8ValueArray;
import com.caoccao.javet.values.reference.V8ValueObject;
import com.caoccao.javet.values.reference.V8ValueTypedArray;

/**
 * The planner core (the website's own generator, bundled as planner-core.js) running in V8 through Javet, on one
 * worker thread of its own, so the game never waits on a build. Every call returns a Future; poll it from the
 * game's thread. Nothing here touches Minecraft, so tests run it on its own.
 */
public final class Engine implements AutoCloseable {

    private static final String CORE = "/assets/baseplanner/core/";

    private final ExecutorService worker = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "BasePlanner engine");
        t.setDaemon(true);
        return t;
    });
    private V8Runtime runtime;
    private V8ValueObject core;
    private String version;

    /** The planner version of the bundled core, as core.json gives it (readable without starting the engine). */
    public static String coreVersion() {
        try {
            return field(text("core.json"), "plannerVersion");
        } catch (IOException e) {
            return "?";
        }
    }

    /** Starts the engine and loads the core and the block catalogue; the other calls do this first anyway. */
    public Future<String> start() {
        return run(() -> version);
    }

    /** The settings a new plan starts from, as JSON. */
    public Future<String> defaults() {
        return run(() -> core.invokeString("defaults"));
    }

    /** Every setting a plan of this planner can hold, as a JSON array (others: a plan from a newer planner). */
    public Future<String> keys() {
        return run(() -> core.invokeString("keys"));
    }

    /** A plan (share code JSON, saved plan, or partial settings) completed as the page completes it. */
    public Future<String> adopt(String settingsJson) {
        return run(() -> core.invokeString("adopt", settingsJson));
    }

    /**
     * The plan as a share link holds it: only what differs from the defaults, so the link stays short ({@link #adopt}
     * makes it whole again). The whole plan with an older core.
     */
    public Future<String> link(String settingsJson) {
        return run(() -> core.has("link") ? core.invokeString("link", settingsJson) : settingsJson);
    }

    /**
     * The settings controls for this plan, ready to draw (the planner's settings.js form()): panels of groups of
     * controls, each with its label, choices, range, help, whether it shows, its padlock and its value; as JSON.
     */
    public Future<String> form(String settingsJson) {
        return run(() -> core.invokeString("form", settingsJson));
    }

    /**
     * The picture menus of Plan, Details and Tiles for this plan (the planner's menuform.js): each one's parts, and
     * every setting in use with its value, its choices and the picture of each; as JSON. Null with an older core.
     */
    public Future<String> menus(String settingsJson) {
        return run(() -> core.has("menus") ? core.invokeString("menus", settingsJson) : null);
    }

    /** A choice made in them ({key, value}), or the fine detail's mode ({mode}), as JSON. Null if refused. */
    public Future<String> pickMenu(String settingsJson, String opJson) {
        return run(() -> orNull(core.invoke("pickMenu", settingsJson, opJson)));
    }

    /** The largest file read as a piece of your own, once unzipped. */
    private static final int OWN_LIMIT = 8 << 20;

    /**
     * A schematic or 3D model as a piece of the plan's own, chosen for that setting (the planner's readschematic.js):
     * {settings: the plan or null, note: what to say} as JSON. A model is made so many blocks long.
     */
    public Future<String> addOwn(String settingsJson, String key, File file, int blocks) {
        return run(() -> {
            byte[] b = read(file);
            if (b == null) return "{\"settings\":null,\"note\":\"That file is too large to be a piece of your own.\"}";
            String name = file.getName(), mtl = "";
            if (name.toLowerCase(Locale.ROOT)
                .endsWith(".obj")) {
                File m = new File(file.getParentFile(), name.substring(0, name.length() - 4) + ".mtl");
                byte[] text = m.isFile() ? read(m) : null;
                if (text != null) mtl = new String(text, StandardCharsets.UTF_8);
            }
            return core.invokeString(
                "addOwn",
                settingsJson,
                key,
                name,
                Base64.getEncoder()
                    .encodeToString(b),
                blocks,
                mtl);
        });
    }

    /** One of the plan's own pieces taken out. */
    public Future<String> dropOwn(String settingsJson, String id) {
        return run(() -> core.invokeString("dropOwn", settingsJson, id));
    }

    // a file, unzipped if it is zipped; null when it is over the limit
    private static byte[] read(File file) throws IOException {
        try (PushbackInputStream in = new PushbackInputStream(new BufferedInputStream(new FileInputStream(file)), 2)) {
            int a = in.read(), b = in.read();
            if (b >= 0) in.unread(b);
            if (a >= 0) in.unread(a);
            InputStream from = a == 0x1f && b == 0x8b ? new GZIPInputStream(in) : in;
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[1 << 16];
            for (int n; (n = from.read(buf)) > 0;) {
                out.write(buf, 0, n);
                if (out.size() > OWN_LIMIT) return null;
            }
            return out.toByteArray();
        }
    }

    /** One setting changed as the page's control changes it; null when the value isn't one it takes. */
    public Future<String> set(String settingsJson, String key, String valueJson) {
        return run(() -> {
            try (V8Value v = core.invoke("set", settingsJson, key, valueJson)) {
                return v.isNullOrUndefined() ? null : v.toString();
            }
        });
    }

    /** Padlocks toggled: all of keys locked, or unlocked when they all are already. */
    public Future<String> lock(String settingsJson, String keysJson) {
        return run(() -> core.invokeString("lock", settingsJson, keysJson));
    }

    /**
     * The Blocks section for this plan, ready to draw (the planner's parts.js blocksForm()): the theme in use and its
     * strip of blocks, every theme with the stage its blocks need, Adapt to my tier when it applies, and the parts
     * that matter for the plan in groups with their blocks; as JSON.
     */
    public Future<String> blocks(String settingsJson) {
        return run(() -> core.invokeString("blocks", settingsJson));
    }

    /** A theme chosen: every part gets its block. Null for a theme the core doesn't have. */
    public Future<String> useTheme(String settingsJson, String name) {
        return run(() -> orNull(core.invoke("useTheme", settingsJson, name)));
    }

    /** One part's block chosen ({id, meta, glow} as JSON); the plan no longer follows a theme. Null if refused. */
    public Future<String> setPart(String settingsJson, String key, String refJson) {
        return run(() -> orNull(core.invoke("setPart", settingsJson, key, refJson)));
    }

    /** Adapt to my tier: {settings, the note the page shows}. */
    public Future<String[]> adapt(String settingsJson) {
        return run(() -> {
            try (V8ValueObject r = core.invoke("adapt", settingsJson)) {
                return new String[] { r.getString("settings"), r.getString("note") };
            }
        });
    }

    /**
     * The block picker's list (parts.js pickForm()): optsJson is {mode: "name"|"colour", q, group, hex, on, limit};
     * gives the rows with their stage and tags, the count line, the groups and the filters, as JSON.
     */
    public Future<String> pick(String settingsJson, String optsJson) {
        return run(() -> core.invokeString("pick", settingsJson, optsJson));
    }

    /**
     * A change in the Rooms section (rooms.js): opJson is {do: "rename"|"block"|"floor"|"recolor"|"reset", f, name,
     * orig, value, which: "accent"|"bar", ref, rot}. Null if refused.
     */
    public Future<String> room(String settingsJson, String opJson) {
        return run(() -> orNull(core.invoke("room", settingsJson, opJson)));
    }

    /**
     * The gradient maker (gradients.js): {open: part} starts one; after that each change ({n}, {stop, ref}, {remove},
     * {middle}, {pin, ref}, {filter, on}, {dir}, {blend}) sends back the gd of the last answer. Gives {gd, view} as
     * JSON, or null for a part the core doesn't have.
     */
    public Future<String> gradient(String settingsJson, String gdJson, String opJson) {
        return run(() -> orNull(core.invoke("gradient", settingsJson, gdJson, opJson)));
    }

    public Future<String> applyGradient(String settingsJson, String gdJson) {
        return run(() -> orNull(core.invoke("applyGradient", settingsJson, gdJson)));
    }

    public Future<String> removeGradient(String settingsJson, String key) {
        return run(() -> core.invokeString("removeGradient", settingsJson, key));
    }

    /**
     * The palette generator, the same way: {open: true}, then {hex}, {scheme}, {contrast}, {shuffle}, {from: ref},
     * {pin: part, ref}, {part}, {gradient}, {filter, on}. Gives {pg, view} as JSON.
     */
    public Future<String> palette(String settingsJson, String pgJson, String opJson) {
        return run(() -> core.invokeString("palette", settingsJson, pgJson, opJson));
    }

    public Future<String> applyPalette(String settingsJson, String pgJson) {
        return run(() -> core.invokeString("applyPalette", settingsJson, pgJson));
    }

    private static String orNull(V8Value v) throws Exception {
        try (V8Value x = v) {
            return x.isNullOrUndefined() ? null : x.toString();
        }
    }

    /** What the page's Randomize button does from these settings, with this seed for its random numbers. */
    public Future<Randomized> randomize(String settingsJson, int seed) {
        return run(() -> {
            try (V8ValueObject r = core.invoke("randomize", settingsJson, seed)) {
                return new Randomized(r.getString("settings"), r.getInteger("tried"), strings(r, "problems"));
            }
        });
    }

    /** The base for these settings, turned to their facing, as the page's .schematic download builds it. */
    public Future<Built> generate(String settingsJson) {
        return run(() -> {
            long t0 = System.nanoTime();
            try (V8ValueObject r = core.invoke("generate", settingsJson)) {
                byte[] nbt;
                try (V8ValueTypedArray a = r.get("nbt")) {
                    nbt = a.toBytes();
                }
                return new Built(
                    settingsJson,
                    nbt,
                    r.getInteger("width"),
                    r.getInteger("height"),
                    r.getInteger("length"),
                    r.getInteger("floorY"),
                    r.getInteger("facing"),
                    strings(r, "warnings"),
                    strings(r, "problems"),
                    r.getString("materials"),
                    strings(r, "notes"),
                    r.getString("rooms"),
                    r.getString("light"),
                    (System.nanoTime() - t0) / 1_000_000);
            }
        });
    }

    @Override
    public void close() {
        worker.submit(() -> {
            try {
                if (core != null) core.close();
                if (runtime != null) runtime.close();
            } catch (Exception e) {
                // closing anyway
            }
            core = null;
            runtime = null;
        });
        worker.shutdown();
    }

    // every call runs on the worker, after the core is loaded there
    private <T> Future<T> run(Callable<T> task) {
        return worker.submit(() -> {
            if (runtime == null) load();
            return task.call();
        });
    }

    private void load() throws Exception {
        String manifest = text("core.json");
        String src = checked("planner-core.js", manifest), blocks = checked("blocks.json", manifest);
        runtime = V8Host.getV8Instance()
            .createV8Runtime();
        runtime.getExecutor(src)
            .setResourceName("planner-core.js")
            .executeVoid();
        core = runtime.getGlobalObject()
            .get("PlannerCore");
        core.invokeInteger("init", blocks);
        version = core.getString("version");
    }

    private static List<String> strings(V8ValueObject o, String key) throws Exception {
        List<String> out = new ArrayList<>();
        try (V8Value v = o.get(key)) {
            if (v instanceof V8ValueArray) {
                V8ValueArray a = (V8ValueArray) v;
                for (int i = 0; i < a.getLength(); i++) out.add(a.getString(i));
            }
        }
        return out;
    }

    // a core file, checked against its SHA-256 in core.json, so a damaged jar fails here and not in a build
    private static String checked(String name, String manifest) throws Exception {
        byte[] bytes = bytes(name);
        StringBuilder hex = new StringBuilder();
        for (byte b : MessageDigest.getInstance("SHA-256")
            .digest(bytes)) hex.append(String.format("%02x", b));
        Matcher m = Pattern.compile("\"" + Pattern.quote(name) + "\"\\s*:\\s*\"([0-9a-f]{64})\"")
            .matcher(manifest);
        if (!m.find() || !m.group(1)
            .equals(hex.toString())) throw new IOException(name + " does not match core.json");
        return new String(bytes, StandardCharsets.UTF_8);
    }

    private static String field(String json, String key) {
        Matcher m = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*\"([^\"]*)\"")
            .matcher(json);
        return m.find() ? m.group(1) : "?";
    }

    private static String text(String name) throws IOException {
        return new String(bytes(name), StandardCharsets.UTF_8);
    }

    private static byte[] bytes(String name) throws IOException {
        try (InputStream in = Engine.class.getResourceAsStream(CORE + name)) {
            if (in == null) throw new IOException("The mod jar has no " + CORE + name);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[1 << 16];
            for (int n; (n = in.read(buf)) > 0;) out.write(buf, 0, n);
            return out.toByteArray();
        }
    }
}
