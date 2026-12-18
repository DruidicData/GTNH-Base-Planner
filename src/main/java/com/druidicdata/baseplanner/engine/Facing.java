package com.druidicdata.baseplanner.engine;

/**
 * Facing for placing a base: the planner turns a build a number of quarter turns clockwise (seen from above; its
 * turn.js), and the unturned plan's front is its south side. The front goes towards the player, so the player's look
 * direction picks the turn, and the front-centre of the turned plan is the cell placed on the block looked at.
 */
public final class Facing {

    private Facing() {}

    /**
     * The quarter turns for a player looking in Minecraft's direction {@code look} (0 south, 1 west, 2 north, 3 east):
     * looking north, the front (south) is towards the player, no turn; looking east, a quarter turn puts it west.
     */
    public static int fromLook(int look) {
        return (look + 2) & 3;
    }

    /** The side the front faces after {@code q} quarter turns. */
    public static String front(int q) {
        return new String[] { "south", "west", "north", "east" }[q & 3];
    }

    /**
     * The front-centre cell, {x, z}, of a plan turned {@code q} quarter turns, given its turned size W × L: where the
     * unturned plan's south-centre cell (W0 / 2, L0 - 1) ends up.
     */
    public static int[] anchor(int W, int L, int q) {
        switch (q & 3) {
            case 1:
                return new int[] { 0, L / 2 };
            case 2:
                return new int[] { W - 1 - W / 2, 0 };
            case 3:
                return new int[] { W - 1, L - 1 - L / 2 };
            default:
                return new int[] { W / 2, L - 1 };
        }
    }
}
