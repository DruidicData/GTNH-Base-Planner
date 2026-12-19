package com.druidicdata.baseplanner.client;

import net.minecraft.client.renderer.GLAllocation;
import net.minecraft.client.renderer.Tessellator;

import org.lwjgl.opengl.GL11;

/**
 * The 3D preview in the planner's screen: the base as cubes in the colours of the planner's block catalogue, as the
 * website's 3D view, cut away above the layer slider's layer so the floors can be seen inside. Only faces that touch
 * air are drawn, compiled once per base and layer into a display list. Drag to turn it; it turns slowly on its own
 * unless the performance settings say not to.
 */
final class ModelView {

    private int list = -1, faces;
    private int[] madeOf; // the cells the list was compiled from
    private int madeLayer = -1;
    private float yaw = 35, pitch = 30;
    private long lastFrame, lastDrag;
    private int dragX = Integer.MIN_VALUE, dragY;

    /** The faces drawn (for the autotest). */
    int faces() {
        return faces;
    }

    float yaw() {
        return yaw;
    }

    void startDrag(int mx, int my) {
        dragX = mx;
        dragY = my;
    }

    void release() {
        dragX = Integer.MIN_VALUE;
    }

    boolean dragging() {
        return dragX != Integer.MIN_VALUE;
    }

    /** Turns the view as the autotest's drag would. */
    void turn(float dyaw, float dpitch) {
        yaw = (yaw + dyaw) % 360;
        pitch = Math.max(5, Math.min(89, pitch + dpitch));
        lastDrag = System.currentTimeMillis();
    }

    /**
     * Draws the base, cut at the layer, into the box. {@code cells} is the map's block colours (0 for air), index
     * {@code x + w * (z + l * y)}.
     */
    void draw(int[] cells, int w, int h, int l, int layer, int x, int y, int bw, int bh, int mx, int my) {
        if (cells == null) return;
        long now = System.currentTimeMillis();
        if (dragging()) {
            turn((mx - dragX) * 0.8f, (my - dragY) * 0.6f);
            dragX = mx;
            dragY = my;
        } else if (ClientConfig.spin && lastFrame != 0 && now - lastDrag > 3000)
            yaw = (yaw + Math.min(100, now - lastFrame) * 0.012f) % 360;
        lastFrame = now;
        layer = Math.max(0, Math.min(h - 1, layer));
        if (cells != madeOf || layer != madeLayer) compile(cells, w, h, l, layer);
        // as large as the box allows, whichever way it is turned
        int top = layer + 1;
        double r = Math.sqrt(w * w + l * l + (double) top * top) / 2;
        float s = (float) (Math.min(bw, bh) / 2 * 0.95 / Math.max(1, r));
        Draw.clip(x, y, bw, bh);
        GL11.glClear(GL11.GL_DEPTH_BUFFER_BIT);
        GL11.glPushMatrix();
        GL11.glTranslatef(x + bw / 2f, y + bh / 2f, 0);
        GL11.glScalef(s, -s, s); // the GUI's y runs down
        GL11.glRotatef(pitch, 1, 0, 0);
        GL11.glRotatef(yaw, 0, 1, 0);
        GL11.glTranslatef(-w / 2f, -top / 2f, -l / 2f);
        GL11.glDisable(GL11.GL_TEXTURE_2D);
        GL11.glDisable(GL11.GL_LIGHTING);
        GL11.glDisable(GL11.GL_CULL_FACE);
        GL11.glDisable(GL11.GL_BLEND);
        GL11.glEnable(GL11.GL_DEPTH_TEST);
        GL11.glDepthFunc(GL11.GL_LEQUAL);
        GL11.glShadeModel(GL11.GL_FLAT);
        GL11.glCallList(list);
        GL11.glPopMatrix();
        GL11.glClear(GL11.GL_DEPTH_BUFFER_BIT); // what the screen draws next goes over the model
        GL11.glEnable(GL11.GL_TEXTURE_2D);
        GL11.glColor4f(1, 1, 1, 1);
        Draw.unclip();
    }

    // the faces that touch air (or the cut), each shaded by the way it faces, as the website's 3D view lights them
    private void compile(int[] cells, int w, int h, int l, int layer) {
        if (list < 0) list = GLAllocation.generateDisplayLists(1);
        madeOf = cells;
        madeLayer = layer;
        faces = 0;
        GL11.glNewList(list, GL11.GL_COMPILE);
        Tessellator t = Tessellator.instance;
        t.startDrawingQuads();
        for (int y = 0; y <= layer; y++) for (int z = 0; z < l; z++) for (int x = 0; x < w; x++) {
            int c = cells[x + w * (z + l * y)];
            if (c == 0) continue;
            if (y == layer || cells[x + w * (z + l * (y + 1))] == 0) {
                t.setColorOpaque_I(c);
                t.addVertex(x, y + 1, z);
                t.addVertex(x, y + 1, z + 1);
                t.addVertex(x + 1, y + 1, z + 1);
                t.addVertex(x + 1, y + 1, z);
                faces++;
            }
            if (y == 0 || cells[x + w * (z + l * (y - 1))] == 0) {
                t.setColorOpaque_I(shade(c, 0.45f));
                t.addVertex(x, y, z);
                t.addVertex(x + 1, y, z);
                t.addVertex(x + 1, y, z + 1);
                t.addVertex(x, y, z + 1);
                faces++;
            }
            if (z == 0 || cells[x + w * (z - 1 + l * y)] == 0) {
                t.setColorOpaque_I(shade(c, 0.8f));
                t.addVertex(x, y, z);
                t.addVertex(x, y + 1, z);
                t.addVertex(x + 1, y + 1, z);
                t.addVertex(x + 1, y, z);
                faces++;
            }
            if (z == l - 1 || cells[x + w * (z + 1 + l * y)] == 0) {
                t.setColorOpaque_I(shade(c, 0.8f));
                t.addVertex(x, y, z + 1);
                t.addVertex(x + 1, y, z + 1);
                t.addVertex(x + 1, y + 1, z + 1);
                t.addVertex(x, y + 1, z + 1);
                faces++;
            }
            if (x == 0 || cells[x - 1 + w * (z + l * y)] == 0) {
                t.setColorOpaque_I(shade(c, 0.62f));
                t.addVertex(x, y, z);
                t.addVertex(x, y, z + 1);
                t.addVertex(x, y + 1, z + 1);
                t.addVertex(x, y + 1, z);
                faces++;
            }
            if (x == w - 1 || cells[x + 1 + w * (z + l * y)] == 0) {
                t.setColorOpaque_I(shade(c, 0.62f));
                t.addVertex(x + 1, y, z);
                t.addVertex(x + 1, y + 1, z);
                t.addVertex(x + 1, y + 1, z + 1);
                t.addVertex(x + 1, y, z + 1);
                faces++;
            }
        }
        t.draw();
        GL11.glEndList();
    }

    void close() {
        if (list >= 0) GLAllocation.deleteDisplayLists(list);
        list = -1;
        madeOf = null;
        madeLayer = -1;
    }

    private static int shade(int c, float f) {
        return (int) ((c >> 16 & 255) * f) << 16 | (int) ((c >> 8 & 255) * f) << 8 | (int) ((c & 255) * f);
    }
}
