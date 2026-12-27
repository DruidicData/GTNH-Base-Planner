package com.druidicdata.baseplanner.client;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.imageio.ImageIO;

import net.minecraft.client.renderer.Tessellator;
import net.minecraft.client.renderer.texture.DynamicTexture;

import org.lwjgl.opengl.GL11;
import org.lwjgl.opengl.GL12;

import com.druidicdata.baseplanner.BasePlanner;

/**
 * The example pictures of the galleries (assets/baseplanner/pictures, made by tools/pictures). Each is read on a
 * thread of its own the first time it is wanted, so a gallery opens at once and fills in; the last ones used stay in
 * the graphics card, and all are let go when the planner closes.
 */
final class Pictures {

    private static final int KEPT = 220, SMALL = 90, A_FRAME = 8;

    private static final class Picture {

        volatile BufferedImage full, small;
        volatile boolean failed;
        DynamicTexture fullTexture, smallTexture;
        int w, h;
    }

    // (in the order they were last used)
    private final LinkedHashMap<String, Picture> have = new LinkedHashMap<>(64, .75f, true);
    private int sent;
    private static final ExecutorService READER = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "Base Planner pictures");
        t.setDaemon(true);
        return t;
    });

    /** A frame begins: a few pictures at most go to the graphics card in each. */
    void frame() {
        sent = 0;
    }

    /** Whether the jar has a picture (for the tests). */
    static boolean exists(String name) {
        return Pictures.class.getResource(path(name)) != null;
    }

    private static String path(String name) {
        return "/assets/baseplanner/pictures/" + name + (name.indexOf('/') < 0 ? ".png" : ".jpg");
    }

    private static void read(String name, Picture p) {
        try (InputStream in = Pictures.class.getResourceAsStream(path(name))) {
            BufferedImage i = in == null ? null : ImageIO.read(in);
            if (i == null) throw new java.io.IOException("not in the jar");
            p.w = i.getWidth();
            p.h = i.getHeight();
            BufferedImage s = new BufferedImage(SMALL, SMALL * p.h / p.w, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = s.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            // (halved first, so no line of it is skipped)
            BufferedImage half = new BufferedImage(p.w / 2, p.h / 2, BufferedImage.TYPE_INT_RGB);
            Graphics2D gh = half.createGraphics();
            gh.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            gh.drawImage(i, 0, 0, half.getWidth(), half.getHeight(), null);
            gh.dispose();
            g.drawImage(half, 0, 0, s.getWidth(), s.getHeight(), null);
            g.dispose();
            p.small = s;
            p.full = i;
        } catch (Exception e) {
            p.failed = true;
            BasePlanner.LOG.warn("No example picture {}: {}", name, e.toString());
        }
    }

    /**
     * Draws a picture filling the box (its middle, where the shapes differ), px wide on the screen itself; the well it
     * will be in while it isn't read yet. False until it is drawn.
     */
    boolean draw(String name, int x, int y, int w, int h, int px) {
        Draw.rect(x, y, w, h, Theme.WELL);
        Picture p = have.get(name);
        if (p == null) {
            Picture n = p = new Picture();
            have.put(name, n);
            READER.submit(() -> read(name, n));
            trim();
        }
        if (p.full == null || p.failed) return false;
        boolean little = px <= SMALL * 5 / 4;
        DynamicTexture t = little ? p.smallTexture : p.fullTexture;
        if (t == null) {
            if (sent++ >= A_FRAME) return false;
            t = new DynamicTexture(little ? p.small : p.full);
            if (little) p.smallTexture = t;
            else p.fullTexture = t;
            GL11.glBindTexture(GL11.GL_TEXTURE_2D, t.getGlTextureId());
            GL11.glTexParameteri(GL11.GL_TEXTURE_2D, GL11.GL_TEXTURE_MIN_FILTER, GL11.GL_LINEAR);
            GL11.glTexParameteri(GL11.GL_TEXTURE_2D, GL11.GL_TEXTURE_MAG_FILTER, GL11.GL_LINEAR);
            GL11.glTexParameteri(GL11.GL_TEXTURE_2D, GL11.GL_TEXTURE_WRAP_S, GL12.GL_CLAMP_TO_EDGE);
            GL11.glTexParameteri(GL11.GL_TEXTURE_2D, GL11.GL_TEXTURE_WRAP_T, GL12.GL_CLAMP_TO_EDGE);
        }
        double scale = Math.max(w / (double) p.w, h / (double) p.h), u = (1 - w / scale / p.w) / 2,
            v = (1 - h / scale / p.h) / 2;
        GL11.glEnable(GL11.GL_TEXTURE_2D);
        GL11.glDisable(GL11.GL_BLEND);
        GL11.glColor4f(1, 1, 1, 1);
        GL11.glBindTexture(GL11.GL_TEXTURE_2D, t.getGlTextureId());
        Tessellator q = Tessellator.instance;
        q.startDrawingQuads();
        q.addVertexWithUV(x, y + h, 0, u, 1 - v);
        q.addVertexWithUV(x + w, y + h, 0, 1 - u, 1 - v);
        q.addVertexWithUV(x + w, y, 0, 1 - u, v);
        q.addVertexWithUV(x, y, 0, u, v);
        q.draw();
        net.minecraft.client.Minecraft.getMinecraft()
            .getTextureManager()
            .bindTexture(net.minecraft.client.gui.Gui.icons);
        return true;
    }

    /** Whether everything asked for so far has been read (for the autotest's pictures of the screen). */
    boolean ready() {
        for (Picture p : have.values()) if (p.full == null && !p.failed) return false;
        return true;
    }

    /** The pictures that could not be read. */
    int failed() {
        int n = 0;
        for (Picture p : have.values()) if (p.failed) n++;
        return n;
    }

    private void trim() {
        Iterator<Map.Entry<String, Picture>> i = have.entrySet()
            .iterator();
        while (have.size() > KEPT && i.hasNext()) {
            free(
                i.next()
                    .getValue());
            i.remove();
        }
    }

    private static void free(Picture p) {
        if (p.fullTexture != null) p.fullTexture.deleteGlTexture();
        if (p.smallTexture != null) p.smallTexture.deleteGlTexture();
        p.fullTexture = p.smallTexture = null;
    }

    void close() {
        for (Picture p : have.values()) free(p);
        have.clear();
    }
}
