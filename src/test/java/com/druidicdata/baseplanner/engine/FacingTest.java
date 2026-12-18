package com.druidicdata.baseplanner.engine;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

/** Placement's facing rules against the planner's own turn rule (docs/js/turn.js turnPoint). */
class FacingTest {

    // turn.js: one clockwise quarter turn takes (x, z) in a W × L plan to (L - 1 - z, x) in the L × W plan
    private static int[] turnPoint(int x, int z, int W, int L, int q) {
        for (int i = 0; i < (q & 3); i++) {
            int nx = L - 1 - z, nz = x;
            x = nx;
            z = nz;
            int t = W;
            W = L;
            L = t;
        }
        return new int[] { x, z };
    }

    @Test
    void anchorIsTheTurnedFrontCentre() {
        for (int W0 = 1; W0 <= 9; W0++) for (int L0 = 1; L0 <= 9; L0++) for (int q = 0; q < 4; q++) {
            int W = q % 2 == 0 ? W0 : L0, L = q % 2 == 0 ? L0 : W0;
            assertArrayEquals(turnPoint(W0 / 2, L0 - 1, W0, L0, q), Facing.anchor(W, L, q), W0 + "x" + L0 + " q" + q);
        }
    }

    @Test
    void theFrontFacesThePlayer() {
        // looking south (0) the front must face north, west (1) east, north (2) south, east (3) west
        String[] opposite = { "north", "east", "south", "west" };
        for (int look = 0; look < 4; look++) assertEquals(opposite[look], Facing.front(Facing.fromLook(look)));
    }
}
