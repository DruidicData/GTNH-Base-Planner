package com.druidicdata.baseplanner.client;

import java.util.ArrayList;
import java.util.List;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.gui.Gui;
import net.minecraft.client.gui.ScaledResolution;
import net.minecraft.client.renderer.Tessellator;

import org.lwjgl.opengl.GL11;

/**
 * The website's look in Minecraft's GUI: sunken wells, hazard stripes, padlocks, check boxes, sliders and the
 * small capitals of its headings, in GUI units. Small capitals are drawn at half size where the GUI scale is 2 or
 * more (each font pixel stays at least one screen pixel) and full size at scale 1.
 */
public final class Draw {

    private Draw() {}

    static FontRenderer font() {
        return Minecraft.getMinecraft().fontRenderer;
    }

    static void rect(int x, int y, int w, int h, int c) {
        if (w > 0 && h > 0) Gui.drawRect(x, y, x + w, y + h, c);
    }

    /** Many filled rectangles at once, at fractions of a pixel: quads(), quad() for each, quadsEnd(). */
    static void quads() {
        GL11.glDisable(GL11.GL_TEXTURE_2D);
        Tessellator.instance.startDrawingQuads();
    }

    static void quad(double x0, double y0, double x1, double y1, int c) {
        Tessellator t = Tessellator.instance;
        t.setColorOpaque_I(c & 0xFFFFFF);
        t.addVertex(x0, y1, 0);
        t.addVertex(x1, y1, 0);
        t.addVertex(x1, y0, 0);
        t.addVertex(x0, y0, 0);
    }

    static void quadsEnd() {
        Tessellator.instance.draw();
        GL11.glEnable(GL11.GL_TEXTURE_2D);
        GL11.glColor4f(1, 1, 1, 1);
    }

    /** A sunken well, as the page's inputs: dark top-left edge, light bottom-right. */
    /** Many straight lines at once, at fractions of a pixel: lines(), line() for each, linesEnd(). */
    static void lines() {
        GL11.glDisable(GL11.GL_TEXTURE_2D);
        GL11.glDisable(GL11.GL_CULL_FACE); // (a line's corners may go round either way)
        Tessellator.instance.startDrawingQuads();
    }

    /** A line wide pixels across, with square ends, so that an outline's corners are filled. */
    static void line(double x0, double y0, double x1, double y1, double wide, int c) {
        double dx = x1 - x0, dy = y1 - y0, l = Math.sqrt(dx * dx + dy * dy);
        if (l < 1e-6) return;
        double ux = dx / l * wide / 2, uy = dy / l * wide / 2;
        Tessellator t = Tessellator.instance;
        t.setColorOpaque_I(c & 0xFFFFFF);
        t.addVertex(x0 - ux - uy, y0 - uy + ux, 0);
        t.addVertex(x1 + ux - uy, y1 + uy + ux, 0);
        t.addVertex(x1 + ux + uy, y1 + uy - ux, 0);
        t.addVertex(x0 - ux + uy, y0 - uy - ux, 0);
    }

    static void linesEnd() {
        quadsEnd();
        GL11.glEnable(GL11.GL_CULL_FACE);
    }

    static void sunk(int x, int y, int w, int h) {
        rect(x, y, w, h, Theme.LO);
        rect(x + 1, y + 1, w - 1, h - 1, Theme.HI);
        rect(x + 1, y + 1, w - 2, h - 2, Theme.WELL);
    }

    /** A raised plate with a black edge, as the page's buttons. */
    static void plate(int x, int y, int w, int h, boolean primary, boolean hover) {
        String k = primary ? "pri" : "btn";
        rect(x, y, w, h, Theme.argb("btn-edge"));
        rect(x + 1, y + 1, w - 2, h - 2, Theme.argb(hover ? k + "-hover" : k + "-face"));
        rect(x + 1, y + 1, w - 2, 1, Theme.argb(k + "-hi"));
        rect(x + 1, y + 1, 1, h - 2, Theme.argb(k + "-hi"));
        rect(x + 1, y + h - 2, w - 2, 1, Theme.argb(k + "-lo"));
        rect(x + w - 2, y + 1, 1, h - 2, Theme.argb(k + "-lo"));
    }

    /** A button: a plate with its label centred; returns nothing, the caller keeps the hit box. */
    static void button(int x, int y, int w, int h, String label, boolean primary, boolean hover, boolean enabled) {
        plate(x, y, w, h, primary, hover && enabled);
        FontRenderer f = font();
        int ink = Theme.argb(primary ? "pri-ink" : "btn-ink");
        if (primary) f.drawString(label, x + (w - f.getStringWidth(label)) / 2, y + (h - 8) / 2 + 1, ink);
        else f.drawStringWithShadow(label, x + (w - f.getStringWidth(label)) / 2, y + (h - 8) / 2 + 1, ink);
        if (!enabled) rect(x, y, w, h, Theme.alpha(Theme.BG, 140));
    }

    /** The page's yellow and black hazard stripes. */
    static void hazard(int x, int y, int w, int h) {
        rect(x, y, w, h, Theme.BAND);
        for (int r = 0; r < h; r++) {
            int shift = h - 1 - r;
            for (int i = -6; i < w + 6; i += 6) {
                int a = Math.max(0, i + shift), b = Math.min(w, i + shift + 3);
                if (b > a) rect(x + a, y + r, b - a, 1, Theme.GLOW);
            }
        }
    }

    /** A padlock, 5 × 7: closed and yellow when locked, open and grey when not, half yellow when some are. */
    static void padlock(int x, int y, String state) {
        boolean all = "all".equals(state), some = "some".equals(state);
        int c = all ? Theme.GLOW : some ? Theme.alpha(Theme.GLOW, 170) : Theme.argb("btn-hi");
        rect(x + 1, y, 3, 1, c);
        rect(x, y + 1, 1, 2, c);
        rect(x + 4, y + 1, 1, all || some ? 2 : 1, c);
        rect(x, y + 3, 5, 4, c);
        rect(x + 2, y + 4, 1, 2, all ? Theme.BAND : Theme.PANEL);
    }

    /** The little "i" beside a label with a note. */
    static void info(int x, int y) {
        rect(x, y, 7, 7, Theme.MUTE);
        rect(x + 1, y + 1, 5, 5, Theme.PANEL);
        rect(x + 3, y + 2, 1, 1, Theme.INK);
        rect(x + 3, y + 4, 1, 2, Theme.INK);
    }

    static void caret(int x, int y, int c) {
        rect(x, y, 5, 1, c);
        rect(x + 1, y + 1, 3, 1, c);
        rect(x + 2, y + 2, 1, 1, c);
    }

    static void checkBox(int x, int y, boolean on) {
        sunk(x, y, 9, 9);
        if (!on) return;
        rect(x + 1, y + 1, 7, 7, Theme.GLOW);
        int c = Theme.argb("pri-ink");
        rect(x + 2, y + 4, 1, 2, c);
        rect(x + 3, y + 5, 1, 2, c);
        rect(x + 4, y + 4, 1, 2, c);
        rect(x + 5, y + 3, 1, 2, c);
        rect(x + 6, y + 2, 1, 2, c);
    }

    static boolean halfText() {
        Minecraft mc = Minecraft.getMinecraft();
        return new ScaledResolution(mc, mc.displayWidth, mc.displayHeight).getScaleFactor() >= 2;
    }

    /** The width of small capitals. */
    static int smallWidth(String s) {
        int w = font().getStringWidth(s);
        return halfText() ? (w + 1) / 2 : w;
    }

    /** The height small capitals take, with their line gap. */
    static int smallHeight() {
        return halfText() ? 5 : 9;
    }

    /** Small capitals, as the page's headings, captions and rail labels. */
    static int small(String s, int x, int y, int colour) {
        String t = s.toUpperCase();
        if (!halfText()) {
            font().drawString(t, x, y, colour);
            return font().getStringWidth(t);
        }
        GL11.glPushMatrix();
        GL11.glTranslatef(x, y, 0);
        GL11.glScalef(0.5f, 0.5f, 1);
        font().drawString(t, 0, 0, colour);
        GL11.glPopMatrix();
        return (font().getStringWidth(t) + 1) / 2;
    }

    /** The text, cut to fit the width with "..." when it is too long. */
    static String fit(String s, int w) {
        FontRenderer f = font();
        if (f.getStringWidth(s) <= w) return s;
        while (!s.isEmpty() && f.getStringWidth(s + "...") > w) s = s.substring(0, s.length() - 1);
        return s + "...";
    }

    /** Small capitals cut to fit the width with "..." when too long. */
    static String fitSmall(String s, int w) {
        if (smallWidth(s.toUpperCase(java.util.Locale.ROOT)) <= w) return s;
        while (!s.isEmpty() && smallWidth((s + "...").toUpperCase(java.util.Locale.ROOT)) > w)
            s = s.substring(0, s.length() - 1);
        return s + "...";
    }

    @SuppressWarnings("unchecked")
    static List<String> wrap(String s, int w) {
        if (s == null || s.isEmpty()) return new ArrayList<>();
        return font().listFormattedStringToWidth(s, Math.max(20, w));
    }

    /** Hovering text in the page's colours: a dark band with a yellow edge. */
    static void tooltip(List<String> lines, int mx, int my, int screenW, int screenH) {
        if (lines.isEmpty()) return;
        FontRenderer f = font();
        int w = 0;
        for (String l : lines) w = Math.max(w, f.getStringWidth(l));
        int h = lines.size() * 10 + 5, x = mx + 10, y = my + 4;
        if (x + w + 9 > screenW) x = Math.max(2, mx - w - 14);
        if (y + h + 2 > screenH) y = Math.max(2, screenH - h - 2);
        GL11.glPushMatrix();
        GL11.glTranslatef(0, 0, 400);
        rect(x - 1, y - 1, w + 10, h + 2, Theme.GLOW);
        rect(x, y, w + 8, h, Theme.BAND);
        for (int i = 0; i < lines.size(); i++) f.drawString(lines.get(i), x + 4, y + 3 + i * 10, Theme.INK);
        GL11.glPopMatrix();
    }

    /** Clips drawing to a rectangle in GUI units (pairs with {@link #unclip()}). */
    static void clip(int x, int y, int w, int h) {
        Minecraft mc = Minecraft.getMinecraft();
        int s = new ScaledResolution(mc, mc.displayWidth, mc.displayHeight).getScaleFactor();
        GL11.glEnable(GL11.GL_SCISSOR_TEST);
        GL11.glScissor(x * s, mc.displayHeight - (y + h) * s, Math.max(0, w * s), Math.max(0, h * s));
    }

    static void unclip() {
        GL11.glDisable(GL11.GL_SCISSOR_TEST);
    }
}
