package com.druidicdata.baseplanner.engine;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.zip.GZIPOutputStream;

/** Writes a built base as a .schematic file (gzipped NBT, as the page's download). */
public final class SchematicFile {

    private SchematicFile() {}

    /**
     * Saves to {@code dir/<name>.schematic}, never over an existing file: {@code <name>-2.schematic} and so on if
     * taken.
     */
    public static File save(File dir, String name, byte[] nbt) throws IOException {
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Cannot make " + dir);
        String safe = name.replaceAll("[^A-Za-z0-9._-]+", "-");
        File f = new File(dir, safe + ".schematic");
        for (int n = 2; f.exists(); n++) f = new File(dir, safe + "-" + n + ".schematic");
        gzip(f, nbt);
        return f;
    }

    /** Writes {@code dir/<name>.schematic}, replacing the file if it is there (a placement's own file). */
    public static File write(File dir, String name, byte[] nbt) throws IOException {
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Cannot make " + dir);
        File f = new File(dir, name.replaceAll("[^A-Za-z0-9._-]+", "-") + ".schematic");
        File tmp = new File(dir, f.getName() + ".tmp");
        gzip(tmp, nbt);
        if (f.exists() && !f.delete()) throw new IOException("Cannot replace " + f);
        if (!tmp.renameTo(f)) throw new IOException("Cannot write " + f);
        return f;
    }

    private static void gzip(File f, byte[] nbt) throws IOException {
        try (OutputStream out = new GZIPOutputStream(new FileOutputStream(f))) {
            out.write(nbt);
        }
    }
}
