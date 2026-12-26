package com.druidicdata.baseplanner.engine;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.zip.GZIPOutputStream;

/** Writes a built base as a .schematic file (gzipped NBT, as the page's download). */
public final class SchematicFile {

    private static final int SPARE = 5; // names to try, the first included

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

    /**
     * Writes {@code dir/<name>.schematic}, replacing the file if it is there (a placement's own file). While another
     * program still reads that one (WorldEdit, when a large base is moved again at once), Windows keeps it: then the
     * base
     * goes into {@code <name>-moved2.schematic} and so on, and the file written is the one returned. Those are tidied
     * away
     * by a later call.
     */
    public static File write(File dir, String name, byte[] nbt) throws IOException {
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Cannot make " + dir);
        String safe = name.replaceAll("[^A-Za-z0-9._-]+", "-");
        File tmp = new File(dir, safe + ".schematic.tmp");
        gzip(tmp, nbt);
        File done = null;
        for (int n = 1; n <= SPARE; n++) {
            File f = new File(dir, safe + (n == 1 ? "" : "-moved" + n) + ".schematic");
            boolean clear = !f.exists() || f.delete();
            if (done == null && clear && tmp.renameTo(f)) done = f;
        }
        if (done != null) return done;
        tmp.delete();
        throw new IOException("Cannot replace " + new File(dir, safe + ".schematic"));
    }

    private static void gzip(File f, byte[] nbt) throws IOException {
        try (OutputStream out = new GZIPOutputStream(new FileOutputStream(f))) {
            out.write(nbt);
        }
    }
}
