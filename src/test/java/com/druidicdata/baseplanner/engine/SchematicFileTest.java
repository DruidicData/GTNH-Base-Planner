package com.druidicdata.baseplanner.engine;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class SchematicFileTest {

    @Test
    void replacesItsOwnFile(@TempDir Path dir) throws IOException {
        File a = SchematicFile.write(dir.toFile(), "base ring", new byte[] { 1, 2, 3 });
        File b = SchematicFile.write(dir.toFile(), "base ring", new byte[4000]);
        assertEquals("base-ring.schematic", b.getName());
        assertEquals(a, b);
        assertEquals(
            1,
            dir.toFile()
                .list().length);
    }

    /** A file that can't be replaced (here a folder with something in it): the next name, tidied away later. */
    @Test
    void takesAnotherNameWhileTheFileIsHeld(@TempDir Path dir) throws IOException {
        Path held = Files.createDirectory(dir.resolve("base.schematic"));
        Path inside = Files.createFile(held.resolve("x"));
        File f = SchematicFile.write(dir.toFile(), "base", new byte[] { 1 });
        assertEquals("base-moved2.schematic", f.getName());
        assertTrue(f.isFile());
        assertFalse(
            dir.resolve("base.schematic.tmp")
                .toFile()
                .exists());
        Files.delete(inside);
        assertEquals(
            "base.schematic",
            SchematicFile.write(dir.toFile(), "base", new byte[] { 1 })
                .getName());
        assertFalse(f.exists());
    }
}
