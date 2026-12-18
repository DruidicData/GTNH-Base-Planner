package com.druidicdata.baseplanner.engine;

import java.util.Collections;
import java.util.List;

/** A base the core built: the schematic's NBT (before gzip), its size, and the planner's warnings and problems. */
public final class Built {

    public final String settings;
    public final byte[] nbt;
    public final int width, height, length;
    /** The layer of the main floor (layers below it are the basement), and the quarter turns clockwise applied. */
    public final int floorY, facing;
    public final List<String> warnings, problems;
    /** The materials list as JSON: {total, stacks, rows: [{label, id, meta, item, count, stacks, tierName, above}]}. */
    public final String materials;
    public final long millis;

    Built(String settings, byte[] nbt, int width, int height, int length, int floorY, int facing, List<String> warnings,
        List<String> problems, String materials, long millis) {
        this.settings = settings;
        this.nbt = nbt;
        this.width = width;
        this.height = height;
        this.length = length;
        this.floorY = floorY;
        this.facing = facing;
        this.warnings = Collections.unmodifiableList(warnings);
        this.problems = Collections.unmodifiableList(problems);
        this.materials = materials;
        this.millis = millis;
    }
}
