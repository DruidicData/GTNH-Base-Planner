package com.druidicdata.baseplanner.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.zip.GZIPInputStream;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

/**
 * The engine in the JVM builds exactly what the planner website builds: for each plan in parity.jsonl (made by the
 * planner's tools/parity from its page-schematics.jsonl), the same .schematic NBT, byte for byte, as the page's
 * download; and Randomize from a seed gives the same base as the planner's shared code in Node.
 */
class EngineParityTest {

    static Engine engine;
    static File natives;

    @BeforeAll
    static void start() throws Exception {
        System.out.println("engine test on Java " + System.getProperty("java.version"));
        natives = Files.createTempDirectory("baseplanner-test")
            .toFile();
        Natives.useFolder(natives);
        engine = new Engine();
        assertEquals(
            Engine.coreVersion(),
            engine.start()
                .get(2, TimeUnit.MINUTES));
    }

    @AfterAll
    static void stop() {
        engine.close();
    }

    static List<JsonObject> cases() throws Exception {
        List<JsonObject> out = new ArrayList<>();
        try (BufferedReader r = new BufferedReader(
            new InputStreamReader(
                EngineParityTest.class.getResourceAsStream("/parity.jsonl"),
                StandardCharsets.UTF_8))) {
            for (String l; (l = r.readLine()) != null;) if (!l.trim()
                .isEmpty())
                out.add(
                    new JsonParser().parse(l)
                        .getAsJsonObject());
        }
        return out;
    }

    static String sha(byte[] b) throws Exception {
        StringBuilder hex = new StringBuilder();
        for (byte x : MessageDigest.getInstance("SHA-256")
            .digest(b)) hex.append(String.format("%02x", x));
        return hex.toString();
    }

    @Test
    void generatesTheSameSchematicsAsThePage() throws Exception {
        List<String> differ = new ArrayList<>();
        int n = 0;
        for (JsonObject c : cases()) {
            if (!"generate".equals(
                c.get("kind")
                    .getAsString()))
                continue;
            Built b = engine.generate(
                c.get("settings")
                    .getAsString())
                .get(5, TimeUnit.MINUTES);
            if (!sha(b.nbt).equals(
                c.get("sha256")
                    .getAsString()))
                differ.add(String.valueOf(n));
            n++;
        }
        assertTrue(n >= 40, "parity plans: " + n);
        assertEquals(new ArrayList<String>(), differ, "plans that build differently from the page");
    }

    @Test
    void randomizesAsThePlanner() throws Exception {
        for (JsonObject c : cases()) {
            if (!"randomize".equals(
                c.get("kind")
                    .getAsString()))
                continue;
            Randomized r = engine.randomize(
                c.get("settings")
                    .getAsString(),
                c.get("seed")
                    .getAsInt())
                .get(5, TimeUnit.MINUTES);
            assertNotNull(r.settings, "a usable base from seed " + c.get("seed"));
            assertEquals(
                c.get("tried")
                    .getAsInt(),
                r.tried);
            assertEquals(
                c.get("sha256")
                    .getAsString(),
                sha(
                    engine.generate(r.settings)
                        .get(5, TimeUnit.MINUTES).nbt));
        }
    }

    @Test
    void aShareLinkIsShortAndOpensAsTheSamePlan() throws Exception {
        String plan = engine.defaults()
            .get(1, TimeUnit.MINUTES);
        for (int seed : new int[] { 11, 2026, 31337 }) {
            plan = engine.randomize(plan, seed)
                .get(5, TimeUnit.MINUTES).settings;
            String link = ShareCode.link(
                engine.link(plan)
                    .get(1, TimeUnit.MINUTES));
            assertEquals(true, link.length() < 1200, "a link of " + link.length() + " characters");
            assertEquals(
                new JsonParser().parse(plan),
                new JsonParser().parse(
                    engine.adopt(ShareCode.decode(link))
                        .get(1, TimeUnit.MINUTES)));
        }
    }

    @Test
    void savesAGzippedSchematicNextToOthers() throws Exception {
        Built b = engine.generate(
            engine.defaults()
                .get(1, TimeUnit.MINUTES))
            .get(2, TimeUnit.MINUTES);
        File dir = Files.createTempDirectory("baseplanner-schematics")
            .toFile();
        File one = SchematicFile.save(dir, "base cross 7", b.nbt), two = SchematicFile.save(dir, "base cross 7", b.nbt);
        assertEquals("base-cross-7.schematic", one.getName());
        assertEquals("base-cross-7-2.schematic", two.getName());
        byte[] back;
        try (GZIPInputStream in = new GZIPInputStream(Files.newInputStream(one.toPath()))) {
            java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[1 << 16];
            for (int k; (k = in.read(buf)) > 0;) o.write(buf, 0, k);
            back = o.toByteArray();
        }
        assertEquals(sha(b.nbt), sha(back));
        assertEquals(10, back[0], "an NBT compound");
    }

    @Test
    void adoptsAPartialPlan() throws Exception {
        JsonObject s = new JsonParser().parse(
            engine.adopt("{\"style\":\"castle\"}")
                .get(1, TimeUnit.MINUTES))
            .getAsJsonObject();
        assertEquals(
            "castle",
            s.get("style")
                .getAsString());
        assertTrue(
            s.getAsJsonObject("palette")
                .has("wall"));
    }

    @Test
    void givesTheSettingsControlsAndChangesThemAsThePage() throws Exception {
        String plan = engine.adopt("{\"floors\":2}")
            .get(1, TimeUnit.MINUTES);
        JsonObject form = new JsonParser().parse(
            engine.form(plan)
                .get(1, TimeUnit.MINUTES))
            .getAsJsonObject();
        // (9 with the Fine detail tab)
        assertTrue(
            form.getAsJsonArray("panels")
                .size() >= 8);
        JsonObject shape = form.getAsJsonArray("panels")
            .get(0)
            .getAsJsonObject()
            .getAsJsonArray("groups")
            .get(0)
            .getAsJsonObject();
        assertEquals(
            "Shape",
            shape.get("label")
                .getAsString());
        String more = engine.set(plan, "atrium", "9")
            .get(1, TimeUnit.MINUTES);
        assertEquals(
            2,
            new JsonParser().parse(more)
                .getAsJsonObject()
                .get("atrium")
                .getAsInt(),
            "kept to the floors");
        assertEquals(
            null,
            engine.set(plan, "rooms", "\"many\"")
                .get(1, TimeUnit.MINUTES));
        String locked = engine.lock(plan, "[\"width\"]")
            .get(1, TimeUnit.MINUTES);
        assertTrue(
            new JsonParser().parse(locked)
                .getAsJsonObject()
                .getAsJsonArray("locks")
                .toString()
                .contains("width"));
    }

    @Test
    void givesTheBlocksSectionAndChangesItAsThePage() throws Exception {
        String plan = engine.adopt("{}")
            .get(1, TimeUnit.MINUTES);
        JsonObject blocks = new JsonParser().parse(
            engine.blocks(plan)
                .get(1, TimeUnit.MINUTES))
            .getAsJsonObject();
        assertEquals(
            8,
            blocks.getAsJsonArray("strip")
                .size(),
            "a theme's strip of eight parts");
        String theme = blocks.getAsJsonArray("themes")
            .get(1)
            .getAsJsonObject()
            .get("name")
            .getAsString();
        String themed = engine.useTheme(plan, theme)
            .get(1, TimeUnit.MINUTES);
        assertEquals(
            theme,
            new JsonParser().parse(themed)
                .getAsJsonObject()
                .get("preset")
                .getAsString());
        assertEquals(
            null,
            engine.useTheme(plan, "no such theme")
                .get(1, TimeUnit.MINUTES));
        String parted = engine.setPart(themed, "wall", "{\"id\":\"minecraft:stone\",\"meta\":0,\"glow\":false}")
            .get(1, TimeUnit.MINUTES);
        JsonObject p = new JsonParser().parse(parted)
            .getAsJsonObject();
        assertEquals(
            "minecraft:stone",
            p.getAsJsonObject("palette")
                .getAsJsonObject("wall")
                .get("id")
                .getAsString());
        assertTrue(
            p.get("preset")
                .isJsonNull(),
            "a part changed by hand leaves the theme");
        JsonObject picked = new JsonParser().parse(
            engine.pick(plan, "{\"q\":\"black concrete\",\"limit\":5}")
                .get(1, TimeUnit.MINUTES))
            .getAsJsonObject();
        assertTrue(
            picked.getAsJsonArray("rows")
                .size() > 0);
        String[] adapted = engine.adapt(plan.replace("\"progress\":null", "\"progress\":\"Steam\""))
            .get(1, TimeUnit.MINUTES);
        assertTrue(adapted[1].endsWith("Undo goes back."), adapted[1]);
        Built b = engine.generate(plan)
            .get(1, TimeUnit.MINUTES);
        assertTrue(
            new JsonParser().parse(b.materials)
                .getAsJsonObject()
                .get("total")
                .getAsInt() > 0,
            "the materials list");
    }

    private static JsonObject obj(String json) {
        return new JsonParser().parse(json)
            .getAsJsonObject();
    }

    @Test
    void runsTheGradientMakerPaletteGeneratorAndRoomsAsThePage() throws Exception {
        String plan = engine.adopt("{}")
            .get(1, TimeUnit.MINUTES);
        JsonObject g = obj(
            engine.gradient(plan, null, "{\"open\":\"wall\"}")
                .get(1, TimeUnit.MINUTES));
        assertEquals(
            6,
            g.getAsJsonObject("view")
                .getAsJsonArray("steps")
                .size(),
            "a new gradient has 6 steps");
        g = obj(
            engine.gradient(
                plan,
                g.get("gd")
                    .toString(),
                "{\"n\":9}")
                .get(1, TimeUnit.MINUTES));
        assertEquals(
            9,
            g.getAsJsonObject("view")
                .getAsJsonArray("steps")
                .size());
        assertEquals(
            16,
            g.getAsJsonObject("view")
                .getAsJsonObject("preview")
                .getAsJsonArray("cells")
                .size());
        JsonObject applied = obj(
            engine.applyGradient(
                plan,
                g.get("gd")
                    .toString())
                .get(1, TimeUnit.MINUTES));
        assertEquals(
            9,
            applied.getAsJsonObject("gradients")
                .getAsJsonObject("wall")
                .getAsJsonArray("steps")
                .size());
        JsonObject removed = obj(
            engine.removeGradient(applied.toString(), "wall")
                .get(1, TimeUnit.MINUTES));
        assertTrue(
            !removed.getAsJsonObject("gradients")
                .has("wall"),
            "Remove takes the gradient away");
        assertEquals(
            null,
            engine.gradient(plan, null, "{\"open\":\"nope\"}")
                .get(1, TimeUnit.MINUTES));

        JsonObject pg = obj(
            engine.palette(plan, null, "{\"open\":true}")
                .get(1, TimeUnit.MINUTES));
        pg = obj(
            engine.palette(
                plan,
                pg.get("pg")
                    .toString(),
                "{\"hex\":\"c03030\"}")
                .get(1, TimeUnit.MINUTES));
        assertEquals(
            "c03030",
            pg.getAsJsonObject("view")
                .get("hex")
                .getAsString());
        JsonObject painted = obj(
            engine.applyPalette(
                plan,
                pg.get("pg")
                    .toString())
                .get(1, TimeUnit.MINUTES));
        assertTrue(
            painted.get("preset")
                .isJsonNull(),
            "a palette leaves the theme");

        Built b = engine.generate(plan)
            .get(1, TimeUnit.MINUTES);
        JsonObject rooms = obj(b.rooms);
        JsonObject room = rooms.getAsJsonArray("groups")
            .get(0)
            .getAsJsonObject()
            .getAsJsonArray("rooms")
            .get(0)
            .getAsJsonObject();
        JsonObject op = new JsonObject();
        op.addProperty("do", "rename");
        op.addProperty(
            "f",
            room.get("f")
                .getAsInt());
        op.addProperty(
            "name",
            room.get("name")
                .getAsString());
        op.addProperty(
            "orig",
            room.get("orig")
                .getAsString());
        op.addProperty("value", "Smeltery");
        JsonObject renamed = obj(
            engine.room(plan, op.toString())
                .get(1, TimeUnit.MINUTES));
        assertTrue(
            renamed.getAsJsonObject("roomNames")
                .toString()
                .contains("Smeltery"));
        assertTrue(
            obj(b.light).get("note")
                .getAsString()
                .startsWith("Floor light: lowest"));
        assertNotNull(b.notes);
    }

    /** Every picture the menus of Plan, Details and Tiles name is in the jar, and a choice made in them is kept. */
    @Test
    void everyChoiceHasItsPicture() throws Exception {
        int seen = 0;
        for (String plan : new String[] { "{}", "{\"style\":\"castle\",\"floors\":3}",
            "{\"style\":\"pyramid\",\"fineDetail\":\"tiles\",\"detailSet\":\"own\",\"monument\":\"theme\"}",
            "{\"fineDetail\":\"tiles\",\"detailSet\":\"theme\",\"preset\":\"Castle\"}",
            "{\"style\":\"tower\",\"fineDetail\":\"tiles\",\"detailSet\":\"own\",\"water\":true}",
            "{\"style\":\"town\",\"fineDetail\":\"tiles\",\"detailSet\":\"own\",\"water\":true}" }) {
            String s = engine.adopt(plan)
                .get();
            JsonObject menus = new JsonParser().parse(
                engine.menus(s)
                    .get())
                .getAsJsonObject();
            for (String t : new String[] { "plan", "details", "tiles" }) {
                JsonObject m = menus.getAsJsonObject(t);
                if (m.has("art")) assertNotNull(
                    picture(
                        m.get("art")
                            .getAsString() + ".png"),
                    t);
                for (java.util.Map.Entry<String, com.google.gson.JsonElement> e : m.getAsJsonObject("items")
                    .entrySet())
                    for (com.google.gson.JsonElement c : e.getValue()
                        .getAsJsonObject()
                        .getAsJsonArray("choices")) {
                            String name = c.getAsJsonArray()
                                .get(3)
                                .getAsString();
                            if (name.isEmpty()) continue; // (your own drawing, or picked from the seed)
                            assertNotNull(picture(name + ".jpg"), name);
                            seen++;
                        }
            }
        }
        assertTrue(seen > 500, "only " + seen);
        String s = engine.adopt("{}")
            .get();
        assertTrue(
            engine.pickMenu(s, "{\"key\":\"style\",\"value\":\"castle\"}")
                .get()
                .contains("\"style\":\"castle\""));
        assertEquals(
            null,
            engine.pickMenu(s, "{\"key\":\"nothing\",\"value\":\"x\"}")
                .get());
    }

    private static java.net.URL picture(String file) {
        return EngineParityTest.class.getResource("/assets/baseplanner/pictures/" + file);
    }
}
