package com.druidicdata.baseplanner;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;

import com.druidicdata.baseplanner.server.ServerSide;

import cpw.mods.fml.common.Mod;
import cpw.mods.fml.common.SidedProxy;
import cpw.mods.fml.common.event.FMLInitializationEvent;
import cpw.mods.fml.common.event.FMLLoadCompleteEvent;
import cpw.mods.fml.common.event.FMLPreInitializationEvent;
import cpw.mods.fml.common.event.FMLServerStoppedEvent;

/**
 * GTNH Base Planner: the GTNH base planner website, inside the game. The client does everything; a server needs
 * the mod only for what a client can't do alone (WorldEdit's clipboard on a dedicated server, and Build now), so the
 * client works on any server.
 */
@Mod(
    modid = BasePlanner.MODID,
    name = "GTNH Base Planner",
    version = Tags.VERSION,
    acceptedMinecraftVersions = "[1.7.10]",
    acceptableRemoteVersions = "*")
public class BasePlanner {

    public static final String MODID = "baseplanner";
    public static final Logger LOG = LogManager.getLogger(MODID);

    @SidedProxy(
        clientSide = "com.druidicdata.baseplanner.client.ClientProxy",
        serverSide = "com.druidicdata.baseplanner.CommonProxy")
    public static CommonProxy proxy;

    @Mod.EventHandler
    public void preInit(FMLPreInitializationEvent e) {
        proxy.preInit(e);
    }

    @Mod.EventHandler
    public void init(FMLInitializationEvent e) {
        proxy.init(e);
    }

    @Mod.EventHandler
    public void loadComplete(FMLLoadCompleteEvent e) {
        com.druidicdata.baseplanner.server.ServerSide.ready();
        proxy.loadComplete(e);
    }

    @Mod.EventHandler
    public void serverStopped(FMLServerStoppedEvent e) {
        ServerSide.stopped();
    }
}
