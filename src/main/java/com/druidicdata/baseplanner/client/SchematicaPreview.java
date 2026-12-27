package com.druidicdata.baseplanner.client;

import java.io.File;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import net.minecraft.block.Block;
import net.minecraft.client.renderer.tileentity.TileEntityRendererDispatcher;
import net.minecraft.entity.Entity;
import net.minecraft.item.ItemStack;
import net.minecraft.tileentity.TileEntity;

import com.github.lunatrius.schematica.api.ISchematic;
import com.github.lunatrius.schematica.client.printer.SchematicPrinter;
import com.github.lunatrius.schematica.client.renderer.RendererSchematicGlobal;
import com.github.lunatrius.schematica.client.world.SchematicWorld;
import com.github.lunatrius.schematica.proxy.ClientProxy;
import com.github.lunatrius.schematica.world.schematic.SchematicFormat;

/**
 * Loads a base into Schematica as its {@code ClientProxy.loadSchematic} does, but fit for tens of thousands of
 * LittleTiles blocks: the file is read on another thread, and the blocks' tile entities are found by their place.
 * Schematica looks through its whole list for each one it draws. Only {@link SchematicaLink} uses this class, and only
 * where Schematica is installed.
 */
final class SchematicaPreview {

    private SchematicaPreview() {}

    /** Reads the file, on any thread; null if Schematica can't. */
    static Object read(File file) {
        ISchematic s = SchematicFormat.readFromFile(file.getParentFile(), file.getName());
        return s == null ? null : new ByPlace(s);
    }

    /** Shows what {@link #read} gave, in place of the schematic there was; on the game's own thread. */
    static void show(Object read, String fileName) {
        ByPlace s = (ByPlace) read;
        SchematicWorld w = new SchematicWorld(s, fileName);
        ClientProxy.schematic = w;
        s.forDrawing = drawnEachFrame(s);
        try {
            RendererSchematicGlobal.INSTANCE.createRendererSchematicChunks(w);
        } finally {
            s.forDrawing = null;
        }
        SchematicPrinter.INSTANCE.setSchematic(w);
        w.isRendering = true;
    }

    // the tile entities to draw again each frame. LittleTiles' blocks are drawn with the other blocks; it only draws
    // moving doors each frame, and a planned base has none
    private static List<TileEntity> drawnEachFrame(ISchematic s) {
        List<TileEntity> l = new ArrayList<>();
        for (TileEntity t : s.getTileEntities())
            if (TileEntityRendererDispatcher.instance.getSpecialRenderer(t) != null && !t.getClass()
                .getName()
                .startsWith("com.creativemd.littletiles.")) l.add(t);
        return l;
    }

    /** A schematic that finds a tile entity by its place at once. */
    private static final class ByPlace implements ISchematic {

        private final ISchematic s;
        private final Map<Long, TileEntity> at = new HashMap<>();
        List<TileEntity> forDrawing;

        ByPlace(ISchematic s) {
            this.s = s;
            for (TileEntity t : s.getTileEntities()) at.putIfAbsent(key(t.xCoord, t.yCoord, t.zCoord), t);
        }

        private static long key(int x, int y, int z) {
            return (x & 0x1FFFFFL) << 42 | (y & 0x1FFFFFL) << 21 | z & 0x1FFFFFL;
        }

        @Override
        public TileEntity getTileEntity(int x, int y, int z) {
            return at.get(key(x, y, z));
        }

        @Override
        public List<TileEntity> getTileEntities() {
            return forDrawing != null ? forDrawing : s.getTileEntities();
        }

        @Override
        public void setTileEntity(int x, int y, int z, TileEntity t) {
            s.setTileEntity(x, y, z, t);
            TileEntity now = s.getTileEntity(x, y, z);
            if (now == null) at.remove(key(x, y, z));
            else at.put(key(x, y, z), now);
        }

        @Override
        public void removeTileEntity(int x, int y, int z) {
            s.removeTileEntity(x, y, z);
            at.remove(key(x, y, z));
        }

        @Override
        public Block getBlock(int x, int y, int z) {
            return s.getBlock(x, y, z);
        }

        @Override
        public boolean setBlock(int x, int y, int z, Block block) {
            return s.setBlock(x, y, z, block);
        }

        @Override
        public boolean setBlock(int x, int y, int z, Block block, int metadata) {
            return s.setBlock(x, y, z, block, metadata);
        }

        @Override
        public int getBlockMetadata(int x, int y, int z) {
            return s.getBlockMetadata(x, y, z);
        }

        @Override
        public boolean setBlockMetadata(int x, int y, int z, int metadata) {
            return s.setBlockMetadata(x, y, z, metadata);
        }

        @Override
        public List<Entity> getEntities() {
            return s.getEntities();
        }

        @Override
        public void addEntity(Entity entity) {
            s.addEntity(entity);
        }

        @Override
        public void removeEntity(Entity entity) {
            s.removeEntity(entity);
        }

        @Override
        public ItemStack getIcon() {
            return s.getIcon();
        }

        @Override
        public void setIcon(ItemStack icon) {
            s.setIcon(icon);
        }

        @Override
        public int getWidth() {
            return s.getWidth();
        }

        @Override
        public int getLength() {
            return s.getLength();
        }

        @Override
        public int getHeight() {
            return s.getHeight();
        }
    }
}
