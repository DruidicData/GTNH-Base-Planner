package com.druidicdata.baseplanner.server;

import java.util.HashMap;
import java.util.Map;

import net.minecraft.entity.player.EntityPlayer;
import net.minecraft.item.Item;
import net.minecraft.item.ItemStack;
import net.minecraft.nbt.NBTTagCompound;

/**
 * Pays for LittleTiles from a player's inventory, in 1/4096 blocks: from LittleTiles' own partial tiles first, then
 * from its bags, then by breaking whole blocks, whose rest goes back as partial tiles. So what is taken, what is placed
 * and what is given
 * back always add up.
 */
final class Purse {

    /** The parts LittleTiles cuts a block into. */
    static final int WHOLE = 4096;
    private static final String PARTIAL = "littletiles:partialTiles", BAG = "littletiles:littleBag";

    /** A block tiles are cut from. */
    static final class Cut {

        final String name;
        final Item item;
        final int meta;

        Cut(String name, Item item, int meta) {
            this.name = name;
            this.item = item;
            this.meta = meta;
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Cut && ((Cut) o).item == item && ((Cut) o).meta == meta;
        }

        @Override
        public int hashCode() {
            return System.identityHashCode(item) * 31 + meta;
        }
    }

    private Purse() {}

    static Item partial() {
        return (Item) Item.itemRegistry.getObject(PARTIAL);
    }

    /** The amounts in a LittleTiles bag: a tag for each block, {block, meta, count}; null if it isn't one. */
    private static NBTTagCompound bag(ItemStack s) {
        return s != null && s.stackSize == 1
            && s.stackTagCompound != null
            && s.stackTagCompound.hasKey("tiles", 10)
            && s.getItem() == Item.itemRegistry.getObject(BAG) ? s.stackTagCompound.getCompoundTag("tiles") : null;
    }

    // a block's own tag in a bag, or null
    private static String inBag(NBTTagCompound bag, Cut c) {
        for (Object k : bag.func_150296_c()) {
            NBTTagCompound t = bag.getCompoundTag((String) k);
            if (t.getInteger("meta") == c.meta && c.name.equals(t.getString("block")) && t.getInteger("count") > 0)
                return (String) k;
        }
        return null;
    }

    /** What a stack holds of a block (the whole stack's), 0 if it is something else. */
    private static long worth(ItemStack s, Cut c) {
        if (s == null || s.stackSize <= 0) return 0;
        NBTTagCompound bag = bag(s);
        if (bag != null) {
            String k = inBag(bag, c);
            return k == null ? 0
                : bag.getCompoundTag(k)
                    .getInteger("count");
        }
        if (s.getItem() == c.item)
            return s.getItemDamage() == c.meta && (s.stackTagCompound == null || s.stackTagCompound.hasNoTags())
                ? (long) s.stackSize * WHOLE
                : 0;
        if (s.getItem() != partial() || s.stackSize != 1 || s.stackTagCompound == null) return 0;
        int n = s.stackTagCompound.getInteger("count");
        return n > 0 && n < WHOLE
            && c.meta == s.stackTagCompound.getInteger("meta")
            && c.name.equals(s.stackTagCompound.getString("block")) ? n : 0;
    }

    /** All the player has of a block. */
    static long has(EntityPlayer p, Cut c) {
        long n = 0;
        for (ItemStack s : p.inventory.mainInventory) n += worth(s, c);
        return n;
    }

    /**
     * Takes a cost (or, if not really, sees whether it could), all of it or (false: too little, or no free slot for
     * what is left of a block) nothing.
     */
    static boolean take(EntityPlayer p, Map<Cut, Integer> cost, boolean really) {
        ItemStack[] real = p.inventory.mainInventory, inv = new ItemStack[real.length];
        for (int i = 0; i < inv.length; i++) inv[i] = real[i] == null ? null : real[i].copy();
        for (Map.Entry<Cut, Integer> e : cost.entrySet()) if (!take(inv, e.getKey(), e.getValue())) return false;
        if (!really) return true;
        // (a stack that has not changed stays the one it was: it may be in use)
        for (int i = 0; i < inv.length; i++) if (!ItemStack.areItemStacksEqual(inv[i], real[i])) real[i] = inv[i];
        p.inventory.markDirty();
        return true;
    }

    private static boolean take(ItemStack[] inv, Cut c, int need) {
        int rest = 0; // over from the last partial tiles or block broken
        for (int pass = 0; pass < 3; pass++) for (int i = 0; i < inv.length && need > 0; i++) {
            long w = worth(inv[i], c);
            if (w == 0 || (inv[i].getItem() == c.item ? 2 : bag(inv[i]) != null ? 1 : 0) != pass) continue;
            if (pass == 1) { // (exactly what is needed)
                NBTTagCompound bag = bag(inv[i]);
                String k = inBag(bag, c);
                int n = (int) Math.min(w, need);
                if (n == w) bag.removeTag(k);
                else bag.getCompoundTag(k)
                    .setInteger("count", (int) w - n);
                need -= n;
            } else if (pass == 0) {
                inv[i] = null;
                need -= (int) w;
            } else {
                int n = Math.min(inv[i].stackSize, (need + WHOLE - 1) / WHOLE);
                if ((inv[i].stackSize -= n) == 0) inv[i] = null;
                need -= n * WHOLE;
            }
            if (need < 0) rest = -need;
        }
        if (need > 0) return false;
        if (rest == 0) return true;
        // (only the 36 slots everyone sees: other mods add some, GTNH's Backhand the offhand)
        for (int i = 0; i < Math.min(36, inv.length); i++) if (inv[i] == null) {
            inv[i] = part(c, rest);
            return true;
        }
        return false;
    }

    private static ItemStack part(Cut c, int count) {
        ItemStack s = new ItemStack(partial());
        s.stackTagCompound = new NBTTagCompound();
        s.stackTagCompound.setString("block", c.name);
        s.stackTagCompound.setInteger("meta", c.meta);
        s.stackTagCompound.setInteger("count", count);
        return s;
    }

    /** Gives an amount back, as whole blocks and one partial; what does not fit drops at the player's feet. */
    static void give(EntityPlayer p, Map<Cut, Long> amounts) {
        for (Map.Entry<Cut, Long> e : amounts.entrySet()) {
            Cut c = e.getKey();
            long n = e.getValue();
            ItemStack[] inv = p.inventory.mainInventory;
            for (int i = 0; i < inv.length; i++)
                if (inv[i] != null && inv[i].getItem() != c.item && bag(inv[i]) == null) {
                    long w = worth(inv[i], c); // partial tiles it already has: into one with these
                    if (w == 0) continue;
                    n += w;
                    inv[i] = null;
                }
            for (long blocks = n / WHOLE; blocks > 0;) {
                ItemStack s = new ItemStack(c.item, 1, c.meta);
                s.stackSize = (int) Math.min(blocks, s.getMaxStackSize());
                blocks -= s.stackSize;
                hand(p, s);
            }
            if (n % WHOLE > 0) hand(p, part(c, (int) (n % WHOLE)));
        }
        p.inventory.markDirty();
    }

    private static void hand(EntityPlayer p, ItemStack s) {
        // (in creative the inventory says it took a stack it had no room for)
        if (p.capabilities.isCreativeMode && p.inventory.getFirstEmptyStack() < 0
            || !p.inventory.addItemStackToInventory(s)
            || s.stackSize > 0) if (s.stackSize > 0) p.dropPlayerItemWithRandomChoice(s, false);
    }

    /** Adds one cost to amounts to give back. */
    static void add(Map<Cut, Long> to, Map<Cut, Integer> cost) {
        for (Map.Entry<Cut, Integer> e : cost.entrySet()) to.merge(e.getKey(), (long) e.getValue(), Long::sum);
    }

    static Map<Cut, Long> amounts() {
        return new HashMap<>();
    }
}
