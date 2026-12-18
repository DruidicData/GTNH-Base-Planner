package com.druidicdata.baseplanner.server;

import java.io.ByteArrayInputStream;

import net.minecraft.entity.player.EntityPlayerMP;

import com.druidicdata.baseplanner.BasePlanner;
import com.sk89q.worldedit.LocalSession;
import com.sk89q.worldedit.WorldEdit;
import com.sk89q.worldedit.extent.clipboard.Clipboard;
import com.sk89q.worldedit.extent.clipboard.io.ClipboardFormat;
import com.sk89q.worldedit.forge.ForgePlayer;
import com.sk89q.worldedit.forge.ForgeWorldEdit;
import com.sk89q.worldedit.session.ClipboardHolder;
import com.sk89q.worldedit.world.registry.WorldData;

/**
 * Puts a base in a player's WorldEdit clipboard on the server, as {@code //schem load} would but without a file: the
 * schematic carries WorldEdit's origin at the placement, so {@code //paste -o} puts it there. Only loaded when
 * WorldEdit for GTNH is installed ({@link ServerSide#worldEdit()}); WorldEdit's own permission decides who may.
 */
final class WorldEditServer {

    private WorldEditServer() {}

    /** Null when the clipboard has the base, else why not (a lang key). */
    static String load(EntityPlayerMP p, byte[] gzipped) {
        try {
            ForgePlayer player = ForgeWorldEdit.inst.wrap(p);
            if (!player.hasPermission("worldedit.clipboard.load")) return "baseplanner.server.weDenied";
            WorldData data = player.getWorld()
                .getWorldData();
            Clipboard clip = ClipboardFormat.SCHEMATIC.getReader(new ByteArrayInputStream(gzipped))
                .read(data);
            LocalSession session = WorldEdit.getInstance()
                .getSessionManager()
                .get(player);
            session.setClipboard(new ClipboardHolder(clip, data));
            BasePlanner.LOG.info("Put a base in {}'s WorldEdit clipboard", p.getCommandSenderName());
            return null;
        } catch (Exception | LinkageError e) {
            BasePlanner.LOG.error("Could not put a base in WorldEdit's clipboard", e);
            return "baseplanner.server.weFailed";
        }
    }
}
