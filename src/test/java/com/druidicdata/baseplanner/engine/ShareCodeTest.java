package com.druidicdata.baseplanner.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

/**
 * Share codes go both ways between the website and the game: codes the website's codec.js made (share-codes.jsonl,
 * written by tools/share-codes.mjs) read back to the same plan here, and codes made here read back to the same plan.
 */
class ShareCodeTest {

    private static List<JsonObject> fixtures() throws Exception {
        List<JsonObject> out = new ArrayList<>();
        try (BufferedReader r = new BufferedReader(
            new InputStreamReader(
                ShareCodeTest.class.getResourceAsStream("/share-codes.jsonl"),
                StandardCharsets.UTF_8))) {
            for (String line; (line = r.readLine()) != null;) if (!line.trim()
                .isEmpty())
                out.add(
                    new JsonParser().parse(line)
                        .getAsJsonObject());
        }
        return out;
    }

    @Test
    void readsTheWebsitesCodesAndLinks() throws Exception {
        List<JsonObject> plans = fixtures();
        assertTrue(plans.size() >= 9);
        for (JsonObject p : plans) {
            String settings = p.get("settings")
                .getAsString(),
                code = p.get("code")
                    .getAsString();
            assertEquals(settings, ShareCode.decode(code));
            assertEquals(settings, ShareCode.decode("  " + ShareCode.SITE + "#p=" + code + "\n"));
        }
    }

    @Test
    void writesCodesThatReadBack() throws Exception {
        for (JsonObject p : fixtures()) {
            String settings = p.get("settings")
                .getAsString();
            String code = ShareCode.encode(settings);
            assertTrue(code.matches("[\\w-]+"), "base64url without padding");
            assertEquals(settings, ShareCode.decode(code));
            assertEquals(settings, ShareCode.decode(ShareCode.link(settings)));
        }
    }

    @Test
    void refusesWhatIsNotACode() {
        assertNull(ShareCode.codeIn("hello world"));
        assertNull(ShareCode.codeIn(null));
        assertEquals("abc-_1", ShareCode.codeIn("https://example.com/x#p=abc-_1"));
        assertThrows(IllegalArgumentException.class, () -> ShareCode.decode("not a code!"));
        assertThrows(IllegalArgumentException.class, () -> ShareCode.decode("AAAA"));
        String code = ShareCode.encode("{\"style\":\"grid\"}");
        assertThrows(IllegalArgumentException.class, () -> ShareCode.decode(code.substring(0, code.length() / 2)));
    }
}
