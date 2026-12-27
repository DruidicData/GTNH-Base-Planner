package com.druidicdata.baseplanner.client;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.gui.Gui;
import net.minecraft.client.gui.ScaledResolution;
import net.minecraft.client.resources.I18n;
import net.minecraft.client.settings.KeyBinding;
import net.minecraft.command.CommandBase;
import net.minecraft.command.ICommandSender;
import net.minecraftforge.client.ClientCommandHandler;
import net.minecraftforge.client.event.RenderWorldLastEvent;
import net.minecraftforge.common.MinecraftForge;

import org.lwjgl.input.Keyboard;
import org.lwjgl.opengl.GL11;

import com.druidicdata.baseplanner.CommonProxy;

import cpw.mods.fml.client.registry.ClientRegistry;
import cpw.mods.fml.common.FMLCommonHandler;
import cpw.mods.fml.common.event.FMLInitializationEvent;
import cpw.mods.fml.common.event.FMLLoadCompleteEvent;
import cpw.mods.fml.common.eventhandler.EventPriority;
import cpw.mods.fml.common.eventhandler.SubscribeEvent;
import cpw.mods.fml.common.gameevent.InputEvent;
import cpw.mods.fml.common.gameevent.TickEvent;

/**
 * The client: a key (B, rebindable) and the /baseplanner command open the planner screen; while a base is being
 * placed, the placing keys (all rebindable) lock, move, turn and cancel it.
 */
public class ClientProxy extends CommonProxy {

    static Session session;
    private final KeyBinding open = new KeyBinding(
        "key.baseplanner.open",
        Keyboard.KEY_B,
        "key.categories.baseplanner");
    private final KeyBinding lock = key("lock", Keyboard.KEY_RETURN), cancel = key("cancel", Keyboard.KEY_BACK),
        turn = key("turn", Keyboard.KEY_R), ahead = key("ahead", Keyboard.KEY_UP),
        back = key("back", Keyboard.KEY_DOWN), left = key("left", Keyboard.KEY_LEFT),
        right = key("right", Keyboard.KEY_RIGHT), up = key("up", Keyboard.KEY_PRIOR),
        down = key("down", Keyboard.KEY_NEXT);
    private boolean openNextTick;
    private static KeyBinding openBinding;

    /** The key that opens the planner (it closes it too). */
    static int openKey() {
        return openBinding == null ? Keyboard.KEY_B : openBinding.getKeyCode();
    }

    private static KeyBinding key(String name, int code) {
        return new KeyBinding("key.baseplanner." + name, code, "key.categories.baseplanner");
    }

    public static Session session() {
        if (session == null) session = new Session(Minecraft.getMinecraft().mcDataDir);
        return session;
    }

    @Override
    public void fromServer(byte kind, byte[] data) {
        ServerLink.receive(kind, data);
    }

    @Override
    public void init(FMLInitializationEvent e) {
        super.init(e);
        ClientConfig.load(new java.io.File(Minecraft.getMinecraft().mcDataDir, "config"));
        for (KeyBinding k : new KeyBinding[] { open, lock, cancel, turn, ahead, back, left, right, up, down })
            ClientRegistry.registerKeyBinding(k);
        openBinding = open;
        FMLCommonHandler.instance()
            .bus()
            .register(this);
        MinecraftForge.EVENT_BUS.register(this);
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
        if (TilesTest.on()) TilesTest.start();
        if (WorksTest.on()) WorksTest.start();
        else if (BigTest.on()) BigTest.start();
        else if (Boolean.getBoolean("baseplanner.autotest")) AutoTest.start();
    }

    @SubscribeEvent
    public void onKey(InputEvent.KeyInputEvent e) {
        if (Minecraft.getMinecraft().currentScreen != null) return;
        if (open.isPressed()) show();
        if (Placement.mode == Placement.Mode.OFF) {
            // not placing: let the placing keys go, so presses don't pile up for the next placement
            for (KeyBinding k : new KeyBinding[] { lock, cancel, turn, ahead, back, left, right, up, down })
                while (k.isPressed()) {}
            return;
        }
        while (lock.isPressed()) {
            if (Placement.mode == Placement.Mode.FOLLOW) Placement.lock();
            else Placement.unlock();
        }
        while (cancel.isPressed()) Placement.cancel();
        while (turn.isPressed()) Placement.nudge(0, 0, 0, 1);
        while (ahead.isPressed()) Placement.nudge(1, 0, 0, 0);
        while (back.isPressed()) Placement.nudge(-1, 0, 0, 0);
        while (left.isPressed()) Placement.nudge(0, -1, 0, 0);
        while (right.isPressed()) Placement.nudge(0, 1, 0, 0);
        while (up.isPressed()) Placement.nudge(0, 0, 1, 0);
        while (down.isPressed()) Placement.nudge(0, 0, -1, 0);
    }

    /** A LittleTiles door with no room to turn either way would lose parts of itself: the click is stopped. */
    @SubscribeEvent
    public void onClick(net.minecraftforge.event.entity.player.PlayerInteractEvent e) {
        if (!e.world.isRemote
            || e.action != net.minecraftforge.event.entity.player.PlayerInteractEvent.Action.RIGHT_CLICK_BLOCK
            || !com.druidicdata.baseplanner.server.WorkingTiles.stuck(e.world, e.x, e.y, e.z, e.entityPlayer)) return;
        e.setCanceled(true);
        e.entityPlayer
            .addChatComponentMessage(new net.minecraft.util.ChatComponentTranslation("baseplanner.door.stuck"));
    }

    @SubscribeEvent
    public void onRenderWorld(RenderWorldLastEvent e) {
        Placement.render(e.partialTicks);
    }

    /**
     * While placing: a band in the website's colours at the top left, saying where the base is and the keys. It is
     * drawn last, over what other mods show in that corner (GTNH has InGame Info there), and stays out of the middle,
     * where Waila's is.
     */
    @SubscribeEvent(priority = EventPriority.LOWEST)
    public void onOverlay(TickEvent.RenderTickEvent e) {
        Minecraft mc = Minecraft.getMinecraft();
        if (e.phase != TickEvent.Phase.END || Placement.mode == Placement.Mode.OFF
            || mc.theWorld == null
            || mc.currentScreen != null
            || mc.gameSettings.hideGUI
            || mc.gameSettings.showDebugInfo) return;
        mc.entityRenderer.setupOverlayRendering();
        GL11.glPushAttrib(GL11.GL_ENABLE_BIT | GL11.GL_COLOR_BUFFER_BIT);
        GL11.glDisable(GL11.GL_DEPTH_TEST);
        GL11.glDisable(GL11.GL_LIGHTING);
        band(mc, new ScaledResolution(mc, mc.displayWidth, mc.displayHeight).getScaledWidth());
        GL11.glPopAttrib();
        GL11.glColor4f(1, 1, 1, 1);
    }

    private void band(Minecraft mc, int width) {
        FontRenderer f = mc.fontRenderer;
        String head = Placement.waiting() ? I18n.format("baseplanner.place.building")
            : I18n.format(
                Placement.mode == Placement.Mode.LOCKED ? "baseplanner.place.locked" : "baseplanner.place.following",
                Placement.front(),
                Placement.x0,
                Placement.y0,
                Placement.z0);
        String keys = Placement.mode == Placement.Mode.LOCKED ? I18n.format(
            "baseplanner.place.keysLocked",
            name(ahead),
            name(back),
            name(left),
            name(right),
            name(up),
            name(down),
            name(turn),
            name(lock),
            name(cancel),
            name(open)) : I18n.format("baseplanner.place.keysFollow", name(lock), name(cancel), name(open));
        // the hints, packed into lines that fit the screen
        int room = Math.min(width - 20, Math.max(200, width * 2 / 5));
        java.util.List<String> lines = new java.util.ArrayList<>();
        for (Object l : f.listFormattedStringToWidth(head, room)) lines.add((String) l);
        int heads = lines.size();
        String line = "";
        for (String part : keys.split(" {2,}")) {
            String next = line.isEmpty() ? part : line + "   " + part;
            if (!line.isEmpty() && f.getStringWidth(next) > room) {
                lines.add(line);
                next = part;
            }
            line = next;
        }
        if (!line.isEmpty()) lines.add(line);
        if (Placement.previewing()) lines.add(I18n.format("baseplanner.place.previewing"));
        if (ServerLink.tiles != null) for (String t : ServerLink.tiles)
            for (Object l : f.listFormattedStringToWidth(t, room)) lines.add((String) l);
        int w = 0;
        for (String l : lines) w = Math.max(w, f.getStringWidth(l));
        int x = 4, y = 4, h = 6 + 11 * lines.size();
        Gui.drawRect(x, y, x + w + 12, y + h, Theme.alpha(Theme.BAND, 245));
        Gui.drawRect(x, y + h, x + w + 12, y + h + 2, Theme.GLOW);
        for (int i = 0; i < lines.size(); i++)
            f.drawString(lines.get(i), x + 6, y + 4 + 11 * i, i < heads ? Theme.GLOW : Theme.INK);
    }

    private static String name(KeyBinding k) {
        switch (k.getKeyCode()) {
            case Keyboard.KEY_PRIOR:
                return "PgUp";
            case Keyboard.KEY_NEXT:
                return "PgDn";
            case Keyboard.KEY_BACK:
                return "Backspace";
            case Keyboard.KEY_RETURN:
                return "Enter";
            case Keyboard.KEY_UP:
                return "\u2191";
            case Keyboard.KEY_DOWN:
                return "\u2193";
            case Keyboard.KEY_LEFT:
                return "\u2190";
            case Keyboard.KEY_RIGHT:
                return "\u2192";
            default:
                return net.minecraft.client.settings.GameSettings.getKeyDisplayString(k.getKeyCode());
        }
    }

    @SubscribeEvent
    public void onTick(TickEvent.ClientTickEvent e) {
        if (e.phase != TickEvent.Phase.END) return;
        if (openNextTick && Minecraft.getMinecraft().currentScreen == null) {
            openNextTick = false;
            show();
        }
        ServerLink.tick();
        Placement.tick();
        if (TilesTest.on() || BigTest.on() || WorksTest.on() || Boolean.getBoolean("baseplanner.autotest"))
            AutoTest.mute();
        AutoTest.tick();
        TilesTest.tick();
        BigTest.tick();
        if (WorksTest.on()) WorksTest.tick();
    }

    static void show() {
        Minecraft.getMinecraft()
            .displayGuiScreen(new PlannerScreen(session()));
    }
}
