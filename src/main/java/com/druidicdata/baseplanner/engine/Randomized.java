package com.druidicdata.baseplanner.engine;

import java.util.Collections;
import java.util.List;

/** What Randomize gave: new settings (null when no try passed the checks), the tries, and the last problems. */
public final class Randomized {

    public final String settings;
    public final int tried;
    public final List<String> problems;

    Randomized(String settings, int tried, List<String> problems) {
        this.settings = settings;
        this.tried = tried;
        this.problems = Collections.unmodifiableList(problems);
    }
}
