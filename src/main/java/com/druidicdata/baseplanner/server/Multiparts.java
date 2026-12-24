package com.druidicdata.baseplanner.server;

import net.minecraft.nbt.NBTTagCompound;
import net.minecraft.tileentity.TileEntity;
import net.minecraft.world.World;

import codechicken.multipart.MultipartHelper;
import codechicken.multipart.TileMultipart;

/**
 * Forge Multipart's blocks (microblocks and other parts). A saved one can't be loaded as other tile entities are: the
 * game would make Forge Multipart's stand-in, which only becomes the real block when its chunk is next loaded. Only
 * loaded when Forge Multipart is installed (see {@link Builder}).
 */
final class Multiparts {

    static final String SAVED_ID = "savedMultipart";

    private Multiparts() {}

    /** The tile entity a saved multipart block holds, or null. Its place is in the tag. */
    static TileEntity load(World world, NBTTagCompound saved) {
        return MultipartHelper.createTileFromNBT(world, saved);
    }

    /** After the tile entity is in the world: its parts join it, and the players nearby are sent them. */
    static void placed(World world, TileEntity te) {
        if (!(te instanceof TileMultipart)) return;
        TileMultipart multi = (TileMultipart) te;
        multi.onChunkLoad();
        MultipartHelper.sendDescPacket(world, multi);
    }
}
