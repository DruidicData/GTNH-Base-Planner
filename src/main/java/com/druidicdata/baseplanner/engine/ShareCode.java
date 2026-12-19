package com.druidicdata.baseplanner.engine;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.DataFormatException;
import java.util.zip.Deflater;
import java.util.zip.Inflater;

/**
 * Share codes and share links, as the planner website's codec.js writes and reads them: a share code is the
 * base64url (no padding) of the raw DEFLATE (no zlib or gzip header) of the plan's settings as UTF-8 JSON, and a
 * share link is the planner's address + "#p=" + the code. So plans move both ways between the website and the game.
 */
public final class ShareCode {

    /** The planner website, for share links. */
    public static final String SITE = "https://druidicdata.github.io/Base-Generator/";
    /** The most JSON a code may unpack to (a plan is a few KB). */
    private static final int MOST = 4 << 20;
    private static final Pattern LINK = Pattern.compile("#p=([\\w-]+)"), BARE = Pattern.compile("^[\\w-]+$");

    private ShareCode() {}

    /** The share code of a plan's settings. */
    public static String encode(String settingsJson) {
        byte[] in = settingsJson.getBytes(StandardCharsets.UTF_8);
        Deflater d = new Deflater(Deflater.BEST_COMPRESSION, true);
        try {
            d.setInput(in);
            d.finish();
            ByteArrayOutputStream out = new ByteArrayOutputStream(in.length / 3 + 64);
            byte[] buf = new byte[8192];
            while (!d.finished()) out.write(buf, 0, d.deflate(buf));
            return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(out.toByteArray());
        } finally {
            d.end();
        }
    }

    /** The share link of a plan's settings: it opens the plan on the website. */
    public static String link(String settingsJson) {
        return SITE + "#p=" + encode(settingsJson);
    }

    /** The code in a share link, or the text itself if it is a bare code; null if it is neither. */
    public static String codeIn(String text) {
        if (text == null) return null;
        String t = text.trim();
        Matcher m = LINK.matcher(t);
        if (m.find()) return m.group(1);
        return BARE.matcher(t)
            .matches() ? t : null;
    }

    /**
     * The settings JSON in a share link or code. Throws IllegalArgumentException if the text is not one (the
     * caller still checks that the JSON is a plan).
     */
    public static String decode(String text) {
        String code = codeIn(text);
        if (code == null) throw new IllegalArgumentException("not a share link or code");
        byte[] in;
        try {
            in = Base64.getUrlDecoder()
                .decode(code);
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("not a share code");
        }
        Inflater inf = new Inflater(true);
        try {
            // raw DEFLATE needs one byte past the end of the data to finish (Inflater's documented "dummy" byte)
            byte[] padded = new byte[in.length + 1];
            System.arraycopy(in, 0, padded, 0, in.length);
            inf.setInput(padded);
            ByteArrayOutputStream out = new ByteArrayOutputStream(in.length * 4 + 64);
            byte[] buf = new byte[8192];
            while (!inf.finished()) {
                int n = inf.inflate(buf);
                if (n == 0 && (inf.needsInput() || inf.needsDictionary()))
                    throw new IllegalArgumentException("a share code cut short");
                out.write(buf, 0, n);
                if (out.size() > MOST) throw new IllegalArgumentException("too large for a plan");
            }
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        } catch (DataFormatException e) {
            throw new IllegalArgumentException("not a share code");
        } finally {
            inf.end();
        }
    }
}
