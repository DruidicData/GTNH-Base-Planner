package com.druidicdata.baseplanner.client;

import java.io.ByteArrayInputStream;
import java.io.DataInputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.Tessellator;
import net.minecraft.client.renderer.texture.DynamicTexture;
import net.minecraft.nbt.CompressedStreamTools;
import net.minecraft.nbt.NBTTagCompound;

import org.lwjgl.opengl.GL11;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.engine.Built;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

/**
 * The map preview: one layer of the base seen from above, as the website's Layers view, in the colours of the
 * planner's block catalogue (blocks.json). Where a cell of the layer is empty, the highest block below it shows
 * through, darker. Read from the schematic the core built, so it is exactly what would be pasted.
 */
final class MapView {

    private static Map<String, Integer> colours;

    private Built source;
    private int w, h, l, solid;
    private int[] cells; // the block colour of each cell, 0 for air, index x + w * (z + l * y)
    private DynamicTexture texture;
    private int shownLayer = -1;
    private float mx, my, cell; // where the map was last drawn, and a block's size on the screen

    /** Reads a new base; cheap to call every frame (only a new base is read). */
    void use(Built b) {
        if (b == source) return;
        source = b;
        shownLayer = -1;
        cells = null;
        if (b == null) return;
        try {
            NBTTagCompound t = CompressedStreamTools.read(new DataInputStream(new ByteArrayInputStream(b.nbt)));
            w = t.getShort("Width");
            h = t.getShort("Height");
            l = t.getShort("Length");
            byte[] blocks = t.getByteArray("Blocks"), data = t.getByteArray("Data");
            NBTTagCompound map = t.getCompoundTag("SchematicaMapping");
            String[] names = new String[256];
            for (Object k : map.func_150296_c()) names[map.getShort((String) k) & 255] = (String) k;
            cells = new int[w * h * l];
            solid = 0;
            for (int i = 0; i < cells.length; i++) {
                int id = blocks[i] & 255;
                if (id == 0) continue;
                solid++;
                // (paint on the floor is not a block to see the base by: the floor under it shows)
                if (names[id] != null && names[id].startsWith("modernmarkings:")) continue;
                cells[i] = colour(names[id], data[i] & 15);
            }
            // ArchitectureCraft shapes and glowing blocks: the block they are cut from, kept in their tile entity
            net.minecraft.nbt.NBTTagList tes = t.getTagList("TileEntities", 10);
            for (int i = 0; i < tes.tagCount(); i++) {
                NBTTagCompound te = tes.getCompoundTagAt(i);
                int at = te.getInteger("x") + w * (te.getInteger("z") + l * te.getInteger("y"));
                if (at < 0 || at >= cells.length) continue;
                if (te.hasKey("BaseName")) cells[at] = colour(te.getString("BaseName"), te.getInteger("BaseData"));
                // LittleTiles: the wall block its first tile is cut from
                else if (te.hasKey("t0")) {
                    NBTTagCompound tile = te.getCompoundTag("t0");
                    cells[at] = colour(tile.getString("block"), tile.getInteger("meta"));
                }
                // microblocks: the block their first part is cut from, saved as its name, then _ and the meta if any
                else if ("savedMultipart".equals(te.getString("id"))) {
                    String m = te.getTagList("parts", 10)
                        .getCompoundTagAt(0)
                        .getString("material");
                    int u = m.lastIndexOf('_');
                    boolean meta = u > 0 && m.substring(u + 1)
                        .matches("\\d+");
                    cells[at] = colour(meta ? m.substring(0, u) : m, meta ? Integer.parseInt(m.substring(u + 1)) : 0);
                }
            }
        } catch (Exception e) {
            BasePlanner.LOG.warn("Could not read the base for the map", e);
            cells = null;
        }
        if (texture != null) texture.deleteGlTexture();
        texture = cells == null ? null : new DynamicTexture(w, l);
    }

    /** The block colour of each cell (0 for air), index x + w * (z + l * y); null without a base. */
    int[] cells() {
        return cells;
    }

    int layers() {
        return cells == null ? 0 : h;
    }

    int width() {
        return w;
    }

    int length() {
        return l;
    }

    /** The blocks in the base (not air). */
    int blocks() {
        return solid;
    }

    /** Draws the layer into the box, as large as fits, centred; with chunk lines every 16 blocks. */
    void draw(int layer, int x, int y, int bw, int bh) {
        if (cells == null || texture == null) return;
        layer = Math.max(0, Math.min(h - 1, layer));
        if (layer != shownLayer) {
            int[] px = texture.getTextureData();
            for (int z = 0; z < l; z++) for (int xx = 0; xx < w; xx++) {
                int c = 0;
                for (int yy = layer; yy >= 0; yy--) {
                    int v = cells[xx + w * (z + l * yy)];
                    if (v == 0) continue;
                    c = yy == layer ? v : darker(v, layer - yy == 1 ? 0.55f : 0.4f);
                    break;
                }
                px[xx + w * z] = c == 0 ? 0 : 0xFF000000 | c;
            }
            texture.updateDynamicTexture();
            shownLayer = layer;
        }
        cell = Math.min(bw / (float) w, bh / (float) l);
        if (cell >= 1) cell = (float) Math.floor(cell * 2) / 2;
        float mw = w * cell, ml = l * cell;
        mx = x + (bw - mw) / 2;
        my = y + (bh - ml) / 2;
        GL11.glEnable(GL11.GL_BLEND);
        GL11.glColor4f(1, 1, 1, 1);
        GL11.glBindTexture(GL11.GL_TEXTURE_2D, texture.getGlTextureId());
        GL11.glTexParameteri(GL11.GL_TEXTURE_2D, GL11.GL_TEXTURE_MIN_FILTER, GL11.GL_NEAREST);
        GL11.glTexParameteri(GL11.GL_TEXTURE_2D, GL11.GL_TEXTURE_MAG_FILTER, GL11.GL_NEAREST);
        Tessellator t = Tessellator.instance;
        t.startDrawingQuads();
        t.addVertexWithUV(mx, my + ml, 0, 0, 1);
        t.addVertexWithUV(mx + mw, my + ml, 0, 1, 1);
        t.addVertexWithUV(mx + mw, my, 0, 1, 0);
        t.addVertexWithUV(mx, my, 0, 0, 0);
        t.draw();
        // chunk lines, as the page draws them: every 16 blocks from the base's corner
        GL11.glDisable(GL11.GL_TEXTURE_2D);
        GL11.glColor4f(0.95f, 0.76f, 0f, 0.35f);
        GL11.glLineWidth(1);
        GL11.glBegin(GL11.GL_LINES);
        for (int k = 16; k < w; k += 16) {
            GL11.glVertex2f(mx + k * cell, my);
            GL11.glVertex2f(mx + k * cell, my + ml);
        }
        for (int k = 16; k < l; k += 16) {
            GL11.glVertex2f(mx, my + k * cell);
            GL11.glVertex2f(mx + mw, my + k * cell);
        }
        GL11.glEnd();
        GL11.glEnable(GL11.GL_TEXTURE_2D);
        GL11.glColor4f(1, 1, 1, 1);
        Minecraft.getMinecraft()
            .getTextureManager()
            .bindTexture(net.minecraft.client.gui.Gui.icons);
    }

    /** Outlines a box of blocks {x0, z0, x1, z1} on the map as last drawn. */
    void outline(int[] b) {
        double x0 = mx + b[0] * cell, y0 = my + b[1] * cell, x1 = mx + b[2] * cell, y1 = my + b[3] * cell;
        Draw.quads();
        for (int k = 0; k < 2; k++) {
            double o = k == 0 ? 1.5 : 1, t = k == 0 ? 2 : 1;
            int c = k == 0 ? 0xFF000000 : Theme.GLOW;
            Draw.quad(x0 - o, y0 - o, x1 + o, y0 - o + t, c);
            Draw.quad(x0 - o, y1 + o - t, x1 + o, y1 + o, c);
            Draw.quad(x0 - o, y0 - o + t, x0 - o + t, y1 + o - t, c);
            Draw.quad(x1 + o - t, y0 - o + t, x1 + o, y1 + o - t, c);
        }
        Draw.quadsEnd();
    }

    /** The block {x, z} of the base at a point of the screen, on the map as last drawn, or null. */
    int[] blockAt(int px, int py) {
        if (cells == null || cell <= 0) return null;
        int x = (int) Math.floor((px + 0.5f - mx) / cell), z = (int) Math.floor((py + 0.5f - my) / cell);
        return x < 0 || z < 0 || x >= w || z >= l ? null : new int[] { x, z };
    }

    /** Where a point of the base is on the screen (for the autotest). */
    int[] toScreen(float x, float z) {
        return new int[] { (int) (mx + x * cell), (int) (my + z * cell) };
    }

    void close() {
        if (texture != null) texture.deleteGlTexture();
        texture = null;
        source = null;
    }

    private static int darker(int c, float f) {
        return (int) ((c >> 16 & 255) * f) << 16 | (int) ((c >> 8 & 255) * f) << 8 | (int) ((c & 255) * f);
    }

    // a block's colour from the catalogue: by name and meta, else by name, else grey
    private static int colour(String name, int meta) {
        if (colours == null) colours = load();
        if (name == null) return 0x808080;
        Integer c = colours.get(name + ":" + meta);
        if (c == null) c = colours.get(name);
        return c == null ? 0x808080 : c;
    }

    private static Map<String, Integer> load() {
        Map<String, Integer> m = new HashMap<>();
        try (InputStream in = MapView.class.getResourceAsStream("/assets/baseplanner/core/blocks.json")) {
            JsonObject o = new JsonParser().parse(new InputStreamReader(in, StandardCharsets.UTF_8))
                .getAsJsonObject();
            for (JsonElement e : o.getAsJsonArray("blocks")) {
                JsonArray r = e.getAsJsonArray();
                String id = r.get(0)
                    .getAsString();
                int c = Integer.parseInt(
                    r.get(4)
                        .getAsString(),
                    16);
                m.put(
                    id + ":"
                        + r.get(1)
                            .getAsInt(),
                    c);
                if (!m.containsKey(id)) m.put(id, c);
            }
        } catch (Exception e) {
            BasePlanner.LOG.warn("Could not read the block colours", e);
        }
        return m;
    }
}
