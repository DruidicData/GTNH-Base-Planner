package com.druidicdata.baseplanner.server;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import net.minecraft.block.Block;
import net.minecraft.init.Blocks;
import net.minecraft.world.World;

import com.druidicdata.baseplanner.BasePlanner;
import com.sk89q.worldedit.EditSession;
import com.sk89q.worldedit.Vector;
import com.sk89q.worldedit.WorldEdit;
import com.sk89q.worldedit.WorldEditException;
import com.sk89q.worldedit.blocks.BaseBlock;
import com.sk89q.worldedit.event.extent.EditSessionEvent;
import com.sk89q.worldedit.extent.AbstractDelegateExtent;
import com.sk89q.worldedit.extent.Extent;
import com.sk89q.worldedit.forge.ForgeWorld;
import com.sk89q.worldedit.function.operation.Operation;
import com.sk89q.worldedit.function.operation.RunContext;
import com.sk89q.worldedit.util.eventbus.Subscribe;

/**
 * Keeps dirt paths when WorldEdit pastes into a hillside. A path turns to dirt when a block beside it changes while a
 * solid one is over it, and WorldEdit clears the hill over a path after it has laid the path. So the paths of an edit
 * that turned are laid again at its end, wherever nothing solid is over them any more. Undo takes them away as any
 * block of the edit. Only loaded when WorldEdit for GTNH is installed.
 */
public final class WorldEditPaths {

    private static boolean on;

    private WorldEditPaths() {}

    static void start() {
        if (on || path() == null) return;
        WorldEdit.getInstance()
            .getEventBus()
            .register(new WorldEditPaths());
        on = true;
    }

    private static Block path() {
        Block b = Block.getBlockFromName("etfuturum:grass_path");
        return b == Blocks.air ? null : b;
    }

    @Subscribe
    public void onEdit(EditSessionEvent e) {
        if (e.getStage() != EditSession.Stage.BEFORE_CHANGE || !(e.getWorld() instanceof ForgeWorld)) return;
        e.setExtent(new Paths(e.getExtent(), (ForgeWorld) e.getWorld()));
    }

    private static final class Paths extends AbstractDelegateExtent {

        private final ForgeWorld world;
        private final Block path = path();
        private final int id = Block.getIdFromBlock(path);
        private final Set<List<Integer>> laid = new LinkedHashSet<>();

        Paths(Extent extent, ForgeWorld world) {
            super(extent);
            this.world = world;
        }

        @Override
        public boolean setBlock(Vector at, BaseBlock block) throws WorldEditException {
            if (block.getId() == id) laid.add(java.util.Arrays.asList(at.getBlockX(), at.getBlockY(), at.getBlockZ()));
            else if (!laid.isEmpty())
                laid.remove(java.util.Arrays.asList(at.getBlockX(), at.getBlockY(), at.getBlockZ()));
            return super.setBlock(at, block);
        }

        // (asked for before the edit's waiting blocks are in the world, and run after: WorldEdit ends the outer steps
        // first)
        @Override
        protected Operation commitBefore() {
            return new Operation() {

                @Override
                public Operation resume(RunContext run) {
                    if (laid.isEmpty()) return null;
                    List<List<Integer>> all = new ArrayList<>(laid);
                    laid.clear();
                    World w = world.getWorld();
                    int n = 0;
                    if (w != null) for (List<Integer> p : all) {
                        int x = p.get(0), y = p.get(1), z = p.get(2);
                        if (w.getBlock(x, y, z) != Blocks.dirt || w.getBlock(x, y + 1, z)
                            .getMaterial()
                            .isSolid()) continue;
                        w.setBlock(x, y, z, path, 0, 2);
                        n++;
                    }
                    if (n > 0) BasePlanner.LOG.info("Laid {} dirt paths again after WorldEdit's edit", n);
                    return null;
                }

                @Override
                public void cancel() {}

                @Override
                public void addStatusMessages(List<String> messages) {}
            };
        }
    }
}
