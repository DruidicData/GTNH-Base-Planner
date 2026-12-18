package com.druidicdata.baseplanner.client;

import java.util.HashMap;
import java.util.Map;

import net.minecraft.block.Block;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.RenderHelper;
import net.minecraft.client.renderer.entity.RenderItem;
import net.minecraft.item.Item;
import net.minecraft.item.ItemStack;

import org.lwjgl.opengl.GL11;
import org.lwjgl.opengl.GL12;

import com.druidicdata.baseplanner.BasePlanner;

/**
 * A block drawn as the game's own item for it (looked up by the catalogue's id and meta), so the Blocks section and
 * the block picker show what the player will hold. A block with no item, or one whose item fails to draw, shows as a
 * swatch of the catalogue's colour instead. Glowing blocks get a small light mark in the corner.
 */
final class BlockIcon {

    private static final RenderItem ITEMS = new RenderItem();
    private static final Map<String, ItemStack> STACKS = new HashMap<>();

    private BlockIcon() {}

    /** The item for a block, or null when the game has none (not installed, or a block with no item). */
    static ItemStack stack(String id, int meta) {
        String k = id + ":" + meta;
        if (STACKS.containsKey(k)) return STACKS.get(k);
        ItemStack s = null;
        try {
            Item item = (Item) Item.itemRegistry.getObject(id);
            if (item == null) {
                Object b = Block.blockRegistry.getObject(id);
                if (b instanceof Block) item = Item.getItemFromBlock((Block) b);
            }
            if (item != null) s = new ItemStack(item, 1, meta);
        } catch (RuntimeException e) {
            BasePlanner.LOG.debug("No item for {}", k, e);
        }
        STACKS.put(k, s);
        return s;
    }

    /** Draws the block at x, y, size pixels (16 is an item's own size); color is the catalogue's hex, as a fallback. */
    static void draw(String id, int meta, String color, boolean glow, int x, int y, int size) {
        ItemStack s = id == null ? null : stack(id, meta);
        boolean drawn = false;
        if (s != null) {
            Minecraft mc = Minecraft.getMinecraft();
            GL11.glPushMatrix();
            GL11.glTranslatef(x, y, 0);
            if (size != 16) GL11.glScalef(size / 16f, size / 16f, 1);
            RenderHelper.enableGUIStandardItemLighting();
            GL11.glEnable(GL12.GL_RESCALE_NORMAL);
            try {
                ITEMS.renderItemAndEffectIntoGUI(mc.fontRenderer, mc.getTextureManager(), s, 0, 0);
                drawn = true;
            } catch (RuntimeException e) {
                STACKS.put(id + ":" + meta, null); // draw it as a swatch from now on
                BasePlanner.LOG.debug("Could not draw {}:{}", id, meta, e);
            }
            RenderHelper.disableStandardItemLighting();
            GL11.glDisable(GL12.GL_RESCALE_NORMAL);
            GL11.glDisable(GL11.GL_LIGHTING);
            GL11.glEnable(GL11.GL_ALPHA_TEST);
            GL11.glEnable(GL11.GL_BLEND);
            GL11.glPopMatrix();
        }
        if (!drawn) {
            Draw.rect(x, y, size, size, 0xFF000000);
            Draw.rect(x + 1, y + 1, size - 2, size - 2, 0xFF000000 | hex(color));
        }
        if (glow) {
            GL11.glPushMatrix();
            GL11.glTranslatef(0, 0, 200); // over the item
            Draw.rect(x + size - 4, y, 4, 4, 0xFF000000);
            Draw.rect(x + size - 3, y + 1, 2, 2, 0xFFFFE87A);
            GL11.glPopMatrix();
        }
    }

    static int hex(String color) {
        try {
            return color == null || color.isEmpty() ? 0x555555 : Integer.parseInt(color, 16) & 0xFFFFFF;
        } catch (NumberFormatException e) {
            return 0x555555;
        }
    }
}
