package com.druidicdata.baseplanner.client;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.gui.GuiButton;

/** A button drawn as the website draws its buttons: a bevelled steel face with a black edge, or yellow when primary. */
public class ThemedButton extends GuiButton {

    final boolean primary;
    /** A line shown under the mouse when the button is disabled, saying why; or null. */
    String whyOff;

    public ThemedButton(int id, int x, int y, int w, int h, String label, boolean primary) {
        super(id, x, y, w, h, label);
        this.primary = primary;
    }

    @Override
    public void drawButton(Minecraft mc, int mx, int my) {
        if (!visible) return;
        field_146123_n = mx >= xPosition && my >= yPosition && mx < xPosition + width && my < yPosition + height;
        String k = primary ? "pri" : "btn";
        int face = Theme.argb(field_146123_n && enabled ? k + "-hover" : k + "-face"), hi = Theme.argb(k + "-hi"),
            lo = Theme.argb(k + "-lo"), edge = Theme.argb("btn-edge"), ink = Theme.argb(k + "-ink");
        int x0 = xPosition, y0 = yPosition, x1 = x0 + width, y1 = y0 + height;
        drawRect(x0, y0, x1, y1, edge);
        drawRect(x0 + 1, y0 + 1, x1 - 1, y1 - 1, face);
        // the bevel: light top and left, dark bottom and right (the page's inset box-shadow)
        drawRect(x0 + 1, y0 + 1, x1 - 1, y0 + 2, hi);
        drawRect(x0 + 1, y0 + 1, x0 + 2, y1 - 1, hi);
        drawRect(x0 + 1, y1 - 2, x1 - 1, y1 - 1, lo);
        drawRect(x1 - 2, y0 + 1, x1 - 1, y1 - 1, lo);
        if (!enabled) drawRect(x0, y0, x1, y1, Theme.alpha(Theme.BG, 140)); // the page's opacity .45
        FontRenderer f = mc.fontRenderer;
        f.drawString(displayString, x0 + (width - f.getStringWidth(displayString)) / 2, y0 + (height - 8) / 2, ink);
    }
}
