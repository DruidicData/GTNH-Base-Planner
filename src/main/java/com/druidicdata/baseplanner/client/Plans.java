package com.druidicdata.baseplanner.client;

import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import com.druidicdata.baseplanner.BasePlanner;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

/**
 * Saved plans: the website's project files (its "Save project" JSON), one per plan in {@code baseplanner/plans/} in
 * the game folder. A project saved from the website and dropped in that folder shows in the list, and a plan saved
 * here opens on the website with its "Load project". The plan's name is its file name.
 */
final class Plans {

    /** A saved plan: its name, file, when it was saved, and a line about it (style, size, floors). */
    static final class Entry {

        final String name, about;
        final File file;
        final long modified;

        Entry(String name, File file, long modified, String about) {
            this.name = name;
            this.file = file;
            this.modified = modified;
            this.about = about;
        }
    }

    private final File dir;
    private final Map<String, Entry> seen = new HashMap<>(); // by file path, while unchanged

    Plans(File root) {
        dir = new File(root, "plans");
    }

    File folder() {
        return dir;
    }

    /** A name as a file name takes it: letters (any script), digits, spaces, and - _ ( ) . ; at most 60. */
    static String clean(String name) {
        String n = name == null ? ""
            : name.replaceAll("[^\\p{L}\\p{N} _().-]+", "_")
                .replaceAll("\\s+", " ")
                .trim();
        while (n.startsWith(".")) n = n.substring(1);
        if (n.length() > 60) n = n.substring(0, 60)
            .trim();
        return n;
    }

    private File file(String name) {
        return new File(dir, clean(name) + ".json");
    }

    boolean exists(String name) {
        return !clean(name).isEmpty() && file(name).isFile();
    }

    /** The saved plans, newest first. */
    List<Entry> list() {
        List<Entry> out = new ArrayList<>();
        File[] fs = dir.listFiles();
        if (fs == null) return out;
        for (File f : fs) {
            if (!f.isFile() || !f.getName()
                .toLowerCase(Locale.ROOT)
                .endsWith(".json")) continue;
            Entry e = seen.get(f.getPath());
            if (e == null || e.modified != f.lastModified()) {
                e = new Entry(
                    f.getName()
                        .substring(
                            0,
                            f.getName()
                                .length() - 5),
                    f,
                    f.lastModified(),
                    about(f));
                seen.put(f.getPath(), e);
            }
            out.add(e);
        }
        out.sort((a, b) -> Long.compare(b.modified, a.modified));
        return out;
    }

    // the plan's style, footprint and floors, or why it can't be read
    private static String about(File f) {
        try {
            JsonObject o = new JsonParser().parse(read(f))
                .getAsJsonObject();
            String style = SettingsColumn.str(o, "style");
            StringBuilder s = new StringBuilder(style.isEmpty() ? "?" : style);
            if (o.has("width") && o.has("length")) s.append(", ")
                .append(SettingsColumn.num(o, "width"))
                .append(" x ")
                .append(SettingsColumn.num(o, "length"));
            if (o.has("floors")) s.append(", ")
                .append(SettingsColumn.num(o, "floors"))
                .append(SettingsColumn.num(o, "floors") == 1 ? " floor" : " floors");
            return s.toString();
        } catch (Exception e) {
            return null; // not a plan
        }
    }

    static String read(File f) throws IOException {
        return new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8);
    }

    /** The plan saved under a name. */
    String read(String name) throws IOException {
        return read(file(name));
    }

    /** Saves a plan under a name, as the website's project file (replacing one of that name). */
    void save(String name, String settingsJson) throws IOException {
        if (clean(name).isEmpty()) throw new IOException("no name");
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Cannot make " + dir);
        // as the page's Save project writes it: JSON.stringify(S, null, 1)
        String pretty = new GsonBuilder().setPrettyPrinting()
            .serializeNulls() // the page keeps them ("preset": null is a plan of its own blocks)
            .disableHtmlEscaping()
            .create()
            .toJson(new JsonParser().parse(settingsJson));
        StringBuilder one = new StringBuilder(pretty.length());
        for (String line : pretty.split("\n", -1)) { // Gson indents by two spaces, the page by one
            int k = 0;
            while (k < line.length() && line.charAt(k) == ' ') k++;
            if (one.length() > 0) one.append('\n');
            for (int i = 0; i < k / 2; i++) one.append(' ');
            one.append(line, k, line.length());
        }
        pretty = one.toString();
        File f = file(name), tmp = new File(dir, f.getName() + ".tmp");
        Files.write(tmp.toPath(), pretty.getBytes(StandardCharsets.UTF_8));
        if (f.exists() && !f.delete()) throw new IOException("Cannot replace " + f);
        if (!tmp.renameTo(f)) throw new IOException("Cannot write " + f);
    }

    void rename(String from, String to) throws IOException {
        if (clean(to).isEmpty()) throw new IOException("no name");
        if (exists(to)) throw new IOException("taken");
        if (!file(from).renameTo(file(to))) throw new IOException("Cannot rename " + from);
    }

    /** A copy under the first free name "name (2)", "name (3)"...; returns that name. */
    String duplicate(String name) throws IOException {
        String base = clean(name).replaceAll(" \\(\\d+\\)$", "");
        String n = base;
        for (int i = 2; exists(n); i++) n = clean(base + " (" + i + ")");
        save(n, read(name));
        return n;
    }

    void delete(String name) throws IOException {
        File f = file(name);
        if (f.isFile() && !f.delete()) throw new IOException("Cannot delete " + f);
        BasePlanner.LOG.info("Deleted the plan {}", f);
    }
}
