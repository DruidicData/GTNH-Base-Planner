package com.druidicdata.baseplanner.server;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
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
    /** The other blocks its doors and the like are in, each once: x, y, z from this one. */
    final java.util.Set<List<Integer>> links = new java.util.LinkedHashSet<>();
    /** What each tile says of the structure it is in: null for none. */
    private final Part[] parts;

    /** A tile of a door, chair, bed or ladder: the tiles it names, as x, y, z of the block and of the tile's corner. */
    private static final class Part {

        boolean main;
        final List<int[]> names = new ArrayList<>();
    }

    private TileBlock(NBTTagCompound saved, Map<Purse.Cut, Integer> cost, int[][] boxes, Part[] parts) {
        this.saved = saved;
        this.cost = cost;
        this.boxes = boxes;
        this.parts = parts;
        for (Part p : parts) if (p != null)
            for (int[] n : p.names) if (n[0] != 0 || n[1] != 0 || n[2] != 0) links.add(Arrays.asList(n[0], n[1], n[2]));
    }

    private int at(int[] n) {
        for (int i = 0; i < boxes.length; i++)
            if (parts[i] != null && boxes[i][0] == n[3] && boxes[i][1] == n[4] && boxes[i][2] == n[5]) return i;
        return -1;
    }

    /**
     * Whether the structures in these blocks, by their places, are whole and have nothing but each other's tiles: a
     * main tile and those it names must name each other.
     */
    static boolean whole(Map<List<Integer>, TileBlock> all) {
        for (Map.Entry<List<Integer>, TileBlock> e : all.entrySet()) {
            TileBlock t = e.getValue();
            List<Integer> o = e.getKey();
            for (int i = 0; i < t.parts.length; i++) {
                Part p = t.parts[i];
                if (p == null) continue;
                boolean self = !p.main;
                for (int[] n : p.names) {
                    TileBlock to = all.get(Arrays.asList(o.get(0) + n[0], o.get(1) + n[1], o.get(2) + n[2]));
                    int j = to == null ? -1 : to.at(n);
                    if (j < 0) return false;
                    if (to == t && j == i) {
                        self = true;
                        continue;
                    }
                    Part q = to.parts[j];
                    if (q.main == p.main) return false;
                    if (!p.main) {
                        boolean named = false;
                        for (int[] m : q.names) named |= m[0] == -n[0] && m[1] == -n[1]
                            && m[2] == -n[2]
                            && m[3] == t.boxes[i][0]
                            && m[4] == t.boxes[i][1]
                            && m[5] == t.boxes[i][2];
                        if (!named) return false;
                    } else {
                        int[] m = q.names.get(0);
                        if (m[0] != -n[0] || m[1] != -n[1]
                            || m[2] != -n[2]
                            || m[3] != t.boxes[i][0]
                            || m[4] != t.boxes[i][1]
                            || m[5] != t.boxes[i][2]) return false;
                    }
                }
                if (!self) return false;
            }
        }
        return true;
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
        Part[] parts = new Part[n];
        for (int i = 0; i < n; i++) {
            NBTTagCompound c = tile(t.getCompoundTag("t" + i), cost, boxes, i);
            if (c == null) return null;
            if (t.getCompoundTag("t" + i)
                .getBoolean("isStructure") && (parts[i] = part(t.getCompoundTag("t" + i), c)) == null) return null;
            out.setTag("t" + i, c);
        }
        return new TileBlock(out, cost, boxes, parts);
    }

    private static final List<String> WORKS = Arrays.asList("door", "chair", "bed", "ladder");
    private static final int[] DROPS = { 324, 53, 355, 65 };

    // what a tile says of its structure, checked and taken over into c; null if it is not as the planner writes it
    private static Part part(NBTTagCompound t, NBTTagCompound c) {
        Part p = new Part();
        c.setBoolean("isStructure", true);
        p.main = t.getBoolean("main");
        if (!p.main) {
            int[] n = name(t, "", c);
            if (n == null) return null;
            p.names.add(n);
            return p;
        }
        int n = t.getInteger("count"), kind = WORKS.indexOf(t.getString("id"));
        if (kind < 0 || n < 1 || n > 8 * MOST) return null;
        c.setBoolean("main", true);
        c.setString("id", t.getString("id"));
        c.setInteger("count", n);
        for (int i = 0; i < n; i++) {
            int[] at = name(t, "i" + i, c);
            if (at == null) return null;
            p.names.add(at);
        }
        // until LittleTiles' own item is there (WorkingTiles): LittleTiles can't do without one
        new net.minecraft.item.ItemStack(Item.getItemById(DROPS[kind])).writeToNBT(stack(c));
        if (kind == 0) {
            int a = t.getInteger("axis"), d = t.getInteger("ndirection"), y = t.getInteger("avy") - WorkingTiles.MARK;
            int x = t.getInteger("avx"), z = t.getInteger("avz");
            if (a < 0 || a > 2 || d < 0 || d > 5 || Math.max(Math.abs(x), Math.max(Math.abs(y), Math.abs(z))) > 128)
                return null;
            c.setInteger("axis", a);
            c.setInteger("ndirection", d);
            c.setInteger("avx", x);
            c.setInteger("avy", y + WorkingTiles.MARK);
            c.setInteger("avz", z);
        }
        return p;
    }

    private static NBTTagCompound stack(NBTTagCompound c) {
        NBTTagCompound s = new NBTTagCompound();
        c.setTag("stack", s);
        return s;
    }

    private static int[] name(NBTTagCompound t, String pre, NBTTagCompound c) {
        int[] n = new int[6];
        for (int k = 0; k < 6; k++) {
            String key = pre + (k < 3 ? "coord" + AXES[k] : "pos" + AXES[k - 3].toLowerCase(java.util.Locale.ROOT));
            n[k] = t.getInteger(key);
            if (k < 3 ? Math.abs(n[k]) > 8 : n[k] < 0 || n[k] > 15) return null;
            c.setInteger(key, n[k]);
        }
        return n;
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
