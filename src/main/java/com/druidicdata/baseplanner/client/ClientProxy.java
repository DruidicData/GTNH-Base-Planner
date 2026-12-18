package com.druidicdata.baseplanner.client;

import net.minecraft.client.Minecraft;
import net.minecraft.client.settings.KeyBinding;
import net.minecraft.command.CommandBase;
import net.minecraft.command.ICommandSender;
import net.minecraftforge.client.ClientCommandHandler;

import org.lwjgl.input.Keyboard;

import com.druidicdata.baseplanner.CommonProxy;

import cpw.mods.fml.client.registry.ClientRegistry;
import cpw.mods.fml.common.FMLCommonHandler;
import cpw.mods.fml.common.event.FMLInitializationEvent;
import cpw.mods.fml.common.event.FMLLoadCompleteEvent;
import cpw.mods.fml.common.eventhandler.SubscribeEvent;
import cpw.mods.fml.common.gameevent.InputEvent;
import cpw.mods.fml.common.gameevent.TickEvent;

/** The client: a key (B, rebindable) and the /baseplanner command open the planner screen. */
public class ClientProxy extends CommonProxy {

    static Session session;
    private final KeyBinding open = new KeyBinding(
        "key.baseplanner.open",
        Keyboard.KEY_B,
        "key.categories.baseplanner");
    private boolean openNextTick;

    public static Session session() {
        if (session == null) session = new Session(Minecraft.getMinecraft().mcDataDir);
        return session;
    }

    @Override
    public void init(FMLInitializationEvent e) {
        ClientRegistry.registerKeyBinding(open);
        FMLCommonHandler.instance()
            .bus()
            .register(this);
        ClientCommandHandler.instance.registerCommand(new CommandBase() {

            @Override
            public String getCommandName() {
                return "baseplanner";
            }

            @Override
            public String getCommandUsage(ICommandSender sender) {
                return "/baseplanner";
            }

            @Override
            public int getRequiredPermissionLevel() {
                return 0;
            }

            @Override
            public boolean canCommandSenderUseCommand(ICommandSender sender) {
                return true;
            }

            @Override
            public void processCommand(ICommandSender sender, String[] args) {
                openNextTick = true; // the chat screen closes after the command; open after it
            }
        });
    }

    @Override
    public void loadComplete(FMLLoadCompleteEvent e) {
        if (Boolean.getBoolean("baseplanner.autotest")) AutoTest.start();
    }

    @SubscribeEvent
    public void onKey(InputEvent.KeyInputEvent e) {
        if (open.isPressed() && Minecraft.getMinecraft().currentScreen == null) show();
    }

    @SubscribeEvent
    public void onTick(TickEvent.ClientTickEvent e) {
        if (e.phase != TickEvent.Phase.END) return;
        if (openNextTick && Minecraft.getMinecraft().currentScreen == null) {
            openNextTick = false;
            show();
        }
        AutoTest.tick();
    }

    static void show() {
        Minecraft.getMinecraft()
            .displayGuiScreen(new PlannerScreen(session()));
    }
}
