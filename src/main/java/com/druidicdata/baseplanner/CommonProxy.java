package com.druidicdata.baseplanner;

import com.druidicdata.baseplanner.net.Net;
import com.druidicdata.baseplanner.server.ServerSide;

import cpw.mods.fml.common.event.FMLInitializationEvent;
import cpw.mods.fml.common.event.FMLLoadCompleteEvent;
import cpw.mods.fml.common.event.FMLPreInitializationEvent;

/**
 * Both sides: the mod's channel and the server half (a dedicated server, or this game's own integrated server).
 * The client adds the planner itself ({@code client.ClientProxy}).
 */
public class CommonProxy {

    public void preInit(FMLPreInitializationEvent e) {
        Net.register();
        ServerSide.start(e.getSuggestedConfigurationFile());
    }

    public void init(FMLInitializationEvent e) {}

    public void loadComplete(FMLLoadCompleteEvent e) {}

    /** A message from the server, on the network thread (only a client has anything to do with it). */
    public void fromServer(byte kind, byte[] data) {}
}
