package com.druidicdata.baseplanner.client;

import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.Map.Entry;

import com.druidicdata.baseplanner.BasePlanner;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

/**
 * The website's colours, so the mod's screens look like the planner page. They come from {@code theme.json} beside
 * the core, which the planner's {@code tools/core-bundle} copies out of the page's CSS (the dark values of its colour
 * variables and its button styles); the values below are only a fallback for a core without one.
 */
public final class Theme {

    private static final Map<String, Integer> COLOURS = new HashMap<>();

    static {
        String[][] fallback = { { "bg", "1d2027" }, { "ink", "dde1e8" }, { "mute", "8f97a7" }, { "rule", "363b46" },
            { "panel", "23272f" }, { "band", "16181d" }, { "glow", "f2c200" }, { "warn", "ff6a5e" }, { "ok", "7dff8a" },
            { "num", "ffd84a" }, { "plate", "2a2e37" }, { "well", "14161b" }, { "hi", "3d4250" }, { "lo", "0e1014" },
            { "btn-face", "3a3f4a" }, { "btn-ink", "e3e6ec" }, { "btn-edge", "000000" }, { "btn-hi", "5a606d" },
            { "btn-lo", "23262d" }, { "btn-hover", "454b58" }, { "pri-face", "f2c200" }, { "pri-ink", "141414" },
            { "pri-hi", "fff2a6" }, { "pri-lo", "a88600" }, { "pri-hover", "ffd21f" } };
        for (String[] f : fallback) COLOURS.put(f[0], Integer.parseInt(f[1], 16));
        try (InputStream in = Theme.class.getResourceAsStream("/assets/baseplanner/core/theme.json")) {
            if (in != null) {
                JsonObject o = new JsonParser().parse(new InputStreamReader(in, StandardCharsets.UTF_8))
                    .getAsJsonObject();
                for (Entry<String, JsonElement> e : o.entrySet()) {
                    String v = e.getValue()
                        .getAsString();
                    if (v.matches("#[0-9a-fA-F]{6}")) COLOURS.put(e.getKey(), Integer.parseInt(v.substring(1), 16));
                }
            }
        } catch (Exception e) {
            BasePlanner.LOG.warn("Could not read the theme; using the built-in colours", e);
        }
    }

    public static final int BG = argb("bg"), INK = argb("ink"), MUTE = argb("mute"), RULE = argb("rule"),
        PANEL = argb("panel"), BAND = argb("band"), GLOW = argb("glow"), WARN = argb("warn"), OK = argb("ok"),
        NUM = argb("num"), PLATE = argb("plate"), WELL = argb("well"), HI = argb("hi"), LO = argb("lo");

    private Theme() {}

    /** The colour as 0xAARRGGBB, opaque. */
    public static int argb(String name) {
        Integer c = COLOURS.get(name);
        return 0xFF000000 | (c == null ? 0xFF00FF : c);
    }

    /** The colour with an alpha of 0 to 255. */
    public static int alpha(int argb, int a) {
        return (a & 0xFF) << 24 | argb & 0xFFFFFF;
    }
}
