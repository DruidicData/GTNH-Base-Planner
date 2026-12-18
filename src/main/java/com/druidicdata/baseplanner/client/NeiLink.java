package com.druidicdata.baseplanner.client;

import java.lang.reflect.Method;

import net.minecraft.item.ItemStack;

import org.lwjgl.input.Keyboard;

import com.druidicdata.baseplanner.BasePlanner;

import cpw.mods.fml.common.Loader;

/**
 * NotEnoughItems, when it is installed (a soft dependency, reached by reflection so the mod needs nothing of it to
 * load): with the mouse over a block anywhere in the planner, NEI's Recipe key (R) shows how to make it and its
 * Usage key (U) what it's used in, as over an item in an inventory; Esc or Back in NEI comes back to the planner.
 * The screens tell this class which block is under the mouse as they draw.
 */
final class NeiLink {

    private static Boolean loaded;
    private static int mx, my;
    private static int[] pretend; // the autotest's mouse, which can't move the real one
    private static String id;
    private static int meta;

    private NeiLink() {}

    static boolean loaded() {
        if (loaded == null) loaded = Loader.isModLoaded("NotEnoughItems");
        return loaded;
    }

    /** At the start of each frame: where the mouse is, and no block under it yet. */
    static void frame(int mouseX, int mouseY) {
        mx = pretend != null ? pretend[0] : mouseX;
        my = pretend != null ? pretend[1] : mouseY;
        id = null;
    }

    /** A block drawn in this box: if the mouse is over it, it's the block R and U act on. */
    static void offer(String blockId, int blockMeta, int x, int y, int w, int h) {
        if (blockId == null || blockId.isEmpty() || mx < x || my < y || mx >= x + w || my >= y + h) return;
        id = blockId;
        meta = blockMeta;
    }

    /** For the autotest: the mouse is at x, y for this class (null: the real mouse again). */
    static void pretend(int[] xy) {
        pretend = xy;
    }

    /** The block under the mouse now, as {id, meta}, or null (for the autotest). */
    static String hovered() {
        return id == null ? null : id + ":" + meta;
    }

    /** Adds the line saying how to see recipes and uses to a tooltip (nothing without NEI); gives the tooltip. */
    static java.util.List<String> hint(java.util.List<String> tip) {
        if (!loaded()) return tip;
        tip = new java.util.ArrayList<>(tip); // a list from Draw.wrap may not take more lines
        tip.addAll(
            Draw.wrap(
                "\u00a78" + net.minecraft.client.resources.I18n.format(
                    "baseplanner.nei.keys",
                    Keyboard.getKeyName(key("gui.recipe")),
                    Keyboard.getKeyName(key("gui.usage"))),
                220));
        return tip;
    }

    /** A key pressed: NEI's Recipe or Usage key with a block under the mouse opens NEI for it; true when it did. */
    static boolean key(int code) {
        if (id == null || !loaded()) return false;
        if (code == key("gui.recipe")) return open(false);
        if (code == key("gui.usage")) return open(true);
        return false;
    }

    /** NEI's recipes (usage false) or uses (usage true) of the block under the mouse; false when there are none. */
    static boolean open(boolean usage) {
        // NEI's recipe screens need a player (outside a world, as at the main menu, they can't come back)
        if (id == null || !loaded() || net.minecraft.client.Minecraft.getMinecraft().thePlayer == null) return false;
        ItemStack s = BlockIcon.stack(id, meta);
        if (s == null) return false;
        try {
            Class<?> c = Class
                .forName(usage ? "codechicken.nei.recipe.GuiUsageRecipe" : "codechicken.nei.recipe.GuiCraftingRecipe");
            Method m = c.getMethod("openRecipeGui", String.class, Object[].class);
            return Boolean.TRUE.equals(m.invoke(null, "item", new Object[] { s.copy() }));
        } catch (ReflectiveOperationException | RuntimeException | LinkageError e) {
            BasePlanner.LOG.warn("Could not open NEI's {} for {}:{}", usage ? "uses" : "recipes", id, meta, e);
            return false;
        }
    }

    // NEI's own key for an action (the player may have changed it), or R and U
    private static int key(String name) {
        try {
            Object k = Class.forName("codechicken.nei.NEIClientConfig")
                .getMethod("getKeyBinding", String.class)
                .invoke(null, name);
            if (k instanceof Integer && (Integer) k > 0) return (Integer) k;
        } catch (ReflectiveOperationException | RuntimeException | LinkageError e) {
            // an NEI without it: its defaults
        }
        return "gui.usage".equals(name) ? Keyboard.KEY_U : Keyboard.KEY_R;
    }
}
