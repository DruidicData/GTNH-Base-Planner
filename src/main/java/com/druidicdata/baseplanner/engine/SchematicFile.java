package com.druidicdata.baseplanner.engine;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.zip.GZIPOutputStream;

/** Writes a built base as a .schematic file (gzipped NBT, as the page's download), never over an existing file. */
public final class SchematicFile {

    private SchematicFile() {}

    /** Saves to {@code dir/<name>.schematic}, or {@code <name>-2.schematic} and so on if that is taken. */
    public static File save(File dir, String name, byte[] nbt) throws IOException {
        if (!dir.isDirectory() && !dir.mkdirs()) throw new IOException("Cannot make " + dir);
        String safe = name.replaceAll("[^A-Za-z0-9._-]+", "-");
        File f = new File(dir, safe + ".schematic");
        for (int n = 2; f.exists(); n++) f = new File(dir, safe + "-" + n + ".schematic");
        try (OutputStream out = new GZIPOutputStream(new FileOutputStream(f))) {
            out.write(nbt);
        }
        return f;
    }
}
