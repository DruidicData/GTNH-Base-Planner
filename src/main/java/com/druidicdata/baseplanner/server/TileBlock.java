package com.druidicdata.baseplanner.server;

import java.util.LinkedHashMap;
import java.util.Map;

import net.minecraft.block.Block;
import net.minecraft.block.material.Material;
import net.minecraft.init.Blocks;
import net.minecraft.item.Item;
import net.minecraft.nbt.NBTTagCompound;

/**
 * One LittleTiles block of a base a player sent, read tile by tile: only what the planner itself writes (boxes and
 * slanted boxes of plain blocks) is taken over, and what it costs is worked out from that, so a file made by hand
 * can't bring in anything that isn't paid for. LittleTiles is only reached through its names and saved data.
 */
final class TileBlock {

    static final String BLOCK = "littletiles:BlockLittleTiles", SAVED_ID = "LittleTilesTileEntity";
    /** The most tiles in one block space (the planner's own limit is 300). */
    private static final int MOST = 512;
    private static final String[] AXES = { "X", "Y", "Z" };

    /** The tile entity to put in the world, without its place. */
    final NBTTagCompound saved;
    /** What it is cut from: 1/4096 blocks of each. Slanted tiles count as their whole box, as LittleTiles does. */
    final Map<Purse.Cut, Integer> cost;
    /** The boxes, in sixteenths: x0, y0, z0, x1, y1, z1. */
    final int[][] boxes;

    private TileBlock(NBTTagCompound saved, Map<Purse.Cut, Integer> cost, int[][] boxes) {
        this.saved = saved;
        this.cost = cost;
        this.boxes = boxes;
    }

    /** The block, or null if there is anything in it the planner would not have written. */
    static TileBlock read(NBTTagCompound t) {
        int n = t.getInteger("tilesCount");
        if (!SAVED_ID.equals(t.getString("id")) || n < 1 || n > MOST) return null;
        NBTTagCompound out = new NBTTagCompound();
        out.setString("id", SAVED_ID);
        out.setInteger("tilesCount", n);
        Map<Purse.Cut, Integer> cost = new LinkedHashMap<>();
        int[][] boxes = new int[n][];
        for (int i = 0; i < n; i++) {
            NBTTagCompound c = tile(t.getCompoundTag("t" + i), cost, boxes, i);
            if (c == null) return null;
            out.setTag("t" + i, c);
        }
        return new TileBlock(out, cost, boxes);
    }

    private static NBTTagCompound tile(NBTTagCompound t, Map<Purse.Cut, Integer> cost, int[][] boxes, int i) {
        String id = t.getString("tID"), name = t.getString("block");
        boolean dyed = "BlockTileColored".equals(id);
        int meta = t.getInteger("meta");
        if (!dyed && !"BlockTileBlock".equals(id) || meta < 0 || meta > 15) return null;
        if (!Block.blockRegistry.containsKey(name)) return null;
        Block block = (Block) Block.blockRegistry.getObject(name);
        // water has no item to take; LittleTiles gives nothing back for it either
        boolean water = block == Blocks.water;
        Item item = Item.getItemFromBlock(block);
        if (!water && (item == null || !cuttable(block))) return null;
        int[] b = new int[6];
        for (int k = 0; k < 3; k++) {
            b[k] = t.getInteger("bBox0min" + AXES[k]);
            b[k + 3] = t.getInteger("bBox0max" + AXES[k]);
            if (b[k] < 0 || b[k + 3] > 16 || b[k] >= b[k + 3]) return null;
        }
        NBTTagCompound c = new NBTTagCompound();
        c.setString("tID", id);
        c.setInteger("bSize", 1);
        for (int k = 0; k < 3; k++) {
            c.setInteger("bBox0min" + AXES[k], b[k]);
            c.setInteger("bBox0max" + AXES[k], b[k + 3]);
            c.setInteger("cVec" + AXES[k].toLowerCase(java.util.Locale.ROOT), b[k]);
        }
        if (t.hasKey("cutoutType")) { // a slanted box: its corners must lie in the box that is paid for
            if (t.getInteger("cutoutType") != 12) return null;
            c.setByte("cutoutType", (byte) 12);
            c.setByte("cutoutOrientation", (byte) 0);
            for (int k = 0; k < 3; k++) {
                int size = b[k + 3] - b[k];
                c.setInteger("cutoutSize" + AXES[k], size);
                c.setInteger("cutoutPos" + AXES[k], 0);
                for (int j = 0; j < 8; j++) {
                    int v = t.getInteger("cutoutCorner" + j + AXES[k]);
                    if (v < 0 || v > size) return null;
                    c.setInteger("cutoutCorner" + j + AXES[k], v);
                }
            }
        }
        c.setString("block", name);
        c.setInteger("meta", meta);
        if (dyed) c.setInteger("color", t.getInteger("color"));
        boxes[i] = b;
        if (!water)
            cost.merge(new Purse.Cut(name, item, meta), (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]), Integer::sum);
        return c;
    }

    // as LittleTiles' own rule for what it cuts (no chests or machines), and the glass the planner uses besides
    private static boolean cuttable(Block b) {
        if (b == Blocks.air) return false;
        if (b.getMaterial() == Material.glass) return true;
        return !b.hasTileEntity(0) && (b.isNormalCube() || b.isOpaqueCube() || b.renderAsNormalBlock());
    }
}
