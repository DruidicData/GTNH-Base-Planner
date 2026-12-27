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
 * the graphics card, and all are let go when the planner closes. The choices and the list use a half size copy; the
 * picture in full is kept only for the few places that show one large.
 */
final class Pictures {

    private static final int KEPT = 220, KEPT_LARGE = 8, SMALL = 90, A_FRAME = 8;

    private static final class Picture {

        volatile BufferedImage image, small;
        volatile boolean failed;
        DynamicTexture texture, smallTexture;
    }

    // (in the order they were last used)
    private final LinkedHashMap<String, Picture> have = new LinkedHashMap<>(64, .75f, true),
        large = new LinkedHashMap<>(16, .75f, true);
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

    private static BufferedImage sized(BufferedImage i, int w, int h) {
        BufferedImage s = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = s.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        g.drawImage(i, 0, 0, w, h, null);
        g.dispose();
        return s;
    }

    private static BufferedImage half(BufferedImage i) {
        return sized(i, i.getWidth() / 2, i.getHeight() / 2);
    }

    private static void read(String name, Picture p, boolean full) {
        try (InputStream in = Pictures.class.getResourceAsStream(path(name))) {
            BufferedImage i = in == null ? null : ImageIO.read(in);
            if (i == null) throw new java.io.IOException("not in the jar");
            if (!full) {
                i = half(i);
                // (halved again first, so no line of it is skipped)
                p.small = sized(half(i), SMALL, SMALL * i.getHeight() / i.getWidth());
            }
            p.image = i;
        } catch (Exception e) {
            p.failed = true;
            BasePlanner.LOG.warn("No example picture {}: {}", name, e.toString());
        }
    }

    private Picture get(String name, boolean full) {
        LinkedHashMap<String, Picture> in = full ? large : have;
        Picture p = in.get(name);
        if (p == null) {
            Picture n = p = new Picture();
            in.put(name, n);
            READER.submit(() -> read(name, n, full));
            trim(in, full ? KEPT_LARGE : KEPT);
        }
        return p;
    }

    /**
     * Draws a picture filling the box (its middle, where the shapes differ), px wide on the screen itself; the well it
     * will be in while it isn't read yet. False until it is drawn.
     */
    boolean draw(String name, int x, int y, int w, int h, int px) {
        Draw.rect(x, y, w, h, Theme.WELL);
        return draw(get(name, false), x, y, w, h, px <= SMALL * 5 / 4);
    }

    /** The same from the picture in full, for the few shown large; the half size copy until that is read. */
    boolean drawLarge(String name, int x, int y, int w, int h) {
        Draw.rect(x, y, w, h, Theme.WELL);
        return draw(get(name, true), x, y, w, h, false) || draw(get(name, false), x, y, w, h, false);
    }

    private boolean draw(Picture p, int x, int y, int w, int h, boolean little) {
        if (p.image == null || p.failed) return false;
        DynamicTexture t = little ? p.smallTexture : p.texture;
        if (t == null) {
            if (sent++ >= A_FRAME) return false;
            t = new DynamicTexture(little ? p.small : p.image);
            if (little) p.smallTexture = t;
            else p.texture = t;
            GL11.glBindTexture(GL11.GL_TEXTURE_2D, t.getGlTextureId());
            GL11.glTexParameteri(GL11.GL_TEXTURE_2D, GL11.GL_TEXTURE_MIN_FILTER, GL11.GL_LINEAR);
            GL11.glTexParameteri(GL11.GL_TEXTURE_2D, GL11.GL_TEXTURE_MAG_FILTER, GL11.GL_LINEAR);
            GL11.glTexParameteri(GL11.GL_TEXTURE_2D, GL11.GL_TEXTURE_WRAP_S, GL12.GL_CLAMP_TO_EDGE);
            GL11.glTexParameteri(GL11.GL_TEXTURE_2D, GL11.GL_TEXTURE_WRAP_T, GL12.GL_CLAMP_TO_EDGE);
        }
        double iw = p.image.getWidth(), ih = p.image.getHeight(), scale = Math.max(w / iw, h / ih),
            u = (1 - w / scale / iw) / 2, v = (1 - h / scale / ih) / 2;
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
        for (Picture p : have.values()) if (p.image == null && !p.failed) return false;
        for (Picture p : large.values()) if (p.image == null && !p.failed) return false;
        return true;
    }

    /** The pictures that could not be read. */
    int failed() {
        int n = 0;
        for (Picture p : have.values()) if (p.failed) n++;
        for (Picture p : large.values()) if (p.failed) n++;
        return n;
    }

    private static void trim(LinkedHashMap<String, Picture> in, int kept) {
        Iterator<Map.Entry<String, Picture>> i = in.entrySet()
            .iterator();
        while (in.size() > kept && i.hasNext()) {
            free(
                i.next()
                    .getValue());
            i.remove();
        }
    }

    private static void free(Picture p) {
        if (p.texture != null) p.texture.deleteGlTexture();
        if (p.smallTexture != null) p.smallTexture.deleteGlTexture();
        p.texture = p.smallTexture = null;
    }

    void close() {
        for (Picture p : have.values()) free(p);
        for (Picture p : large.values()) free(p);
        have.clear();
        large.clear();
    }
}
