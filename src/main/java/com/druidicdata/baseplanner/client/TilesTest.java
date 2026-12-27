package com.druidicdata.baseplanner.client;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import net.minecraft.block.Block;
import net.minecraft.client.Minecraft;
import net.minecraft.entity.player.EntityPlayerMP;
import net.minecraft.init.Blocks;
import net.minecraft.item.ItemStack;
import net.minecraft.nbt.NBTTagCompound;
import net.minecraft.nbt.NBTTagList;
import net.minecraft.server.MinecraftServer;
import net.minecraft.tileentity.TileEntity;
import net.minecraft.world.WorldServer;
import net.minecraft.world.WorldSettings;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.world.BlockEvent;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.net.Net;

import cpw.mods.fml.common.FMLCommonHandler;
import cpw.mods.fml.common.eventhandler.SubscribeEvent;

/**
 * The autotest of Place tiles alone ({@code ./gradlew runClient -PautotestTiles}): in a new flat world a survival
 * player gets a small hand-made base of LittleTiles, and after every step the materials in the inventory and in the
 * placed tiles must add up to what was given. A dev run only.
 */
public final class TilesTest {

    private static final int GROUND = 63;
    private static int step, wait, bx, bz;
    private static Map<String, Long> given;
    private static boolean guard;

    private TilesTest() {}

    static boolean on() {
        return Boolean.getBoolean("baseplanner.autotest.tiles");
    }

    static void start() {
        FMLCommonHandler.instance()
            .bus()
            .register(new AutoTest.ServerLooks());
        MinecraftForge.EVENT_BUS.register(new TilesTest());
        step = 1;
        wait = 40;
    }

    /** Stands in for a claim: refuses the block all of quartz while on. */
    @SubscribeEvent
    public void onPlace(BlockEvent.PlaceEvent e) {
        if (guard && e.x == bx + 3 && e.z == bz) e.setCanceled(true);
    }

    static void tick() {
        if (step == 0) return;
        try {
            if (step > 2 && AutoTest.paused() || --wait > 0) return;
            wait = 10;
            run(Minecraft.getMinecraft());
        } catch (Throwable t) {
            BasePlanner.LOG.error("BASEPLANNER TILESTEST FAILED at step " + step, t);
            end(1);
        }
    }

    private static void end(int code) {
        step = 0;
        FMLCommonHandler.instance()
            .exitJava(code, false);
    }

    private static void ok(String what) {
        BasePlanner.LOG.info("BASEPLANNER TILESTEST OK {} | {}", what, ServerLink.tiles);
    }

    private static void need(boolean b, String what) {
        if (!b) throw new IllegalStateException(what + " | " + ServerLink.tiles + " | " + ServerLink.status);
    }

    private static EntityPlayerMP player() {
        return (EntityPlayerMP) MinecraftServer.getServer()
            .getConfigurationManager().playerEntityList.get(0);
    }

    private static WorldServer w() {
        return MinecraftServer.getServer().worldServers[0];
    }

    private static void run(Minecraft mc) throws Exception {
        switch (step) {
            case 1:
                AutoTest.world(mc);
                step = 2;
                break;
            case 2:
                if (mc.theWorld == null || mc.thePlayer == null || mc.currentScreen != null || !ServerLink.known())
                    return;
                need(ServerLink.canPlaceTiles(), "Place tiles is not offered");
                AutoTest.onWorldThread(() -> {
                    player().setGameType(WorldSettings.GameType.SURVIVAL);
                    bx = (int) Math.floor(player().posX) + 1;
                    bz = (int) Math.floor(player().posZ) - 1;
                    return null;
                });
                // paused on purpose: the test must go on by itself
                mc.displayGuiScreen(new net.minecraft.client.gui.GuiIngameMenu());
                step = 3;
                wait = 40;
                break;
            case 3: // too little: no quartz. The rest is placed, the two bad ones never
                stock(
                    st(Blocks.stone, 0, 1),
                    st(Blocks.planks, 1, 1),
                    st(Blocks.glass, 0, 1),
                    st(Blocks.stonebrick, 0, 1));
                send();
                step = 4;
                wait = 60;
                break;
            case 4:
                check("5 in place without quartz", 3, 2);
                need(
                    String.valueOf(ServerLink.tiles)
                        .contains("Quartz"),
                    "quartz is not asked for");
                AutoTest.onWorldThread(() -> {
                    // (in LittleTiles' own bag, beside a block of something else)
                    net.minecraft.item.ItemStack bag = new net.minecraft.item.ItemStack(
                        (net.minecraft.item.Item) net.minecraft.item.Item.itemRegistry
                            .getObject("littletiles:littleBag"));
                    NBTTagCompound in = new NBTTagCompound();
                    for (String b : new String[] { "minecraft:quartz_block", "minecraft:obsidian" }) {
                        NBTTagCompound t = new NBTTagCompound();
                        t.setString("block", b);
                        t.setInteger("meta", 0);
                        t.setInteger("count", 8192);
                        in.setTag(b + "@0", t);
                    }
                    bag.setTagCompound(new NBTTagCompound());
                    bag.getTagCompound()
                        .setTag("tiles", in);
                    player().inventory.addItemStackToInventory(bag);
                    given.merge("minecraft:obsidian|0", 2L * 4096, Long::sum);
                    given.merge("minecraft:quartz_block|0", 2L * 4096, Long::sum);
                    return null;
                });
                step = 5;
                wait = 40;
                break;
            case 5: // all but the bad ones; quartz: 5,120 of the 8,192
                check("the rest with quartz", 5, 2);
                need(placed().equals(EXPECT), "placed " + placed() + ", not " + EXPECT);
                shot(mc, "tiles-world");
                ServerLink.undo();
                step = 6;
                wait = 40;
                break;
            case 6:
                check("undone", 0, 0);
                need(held().equals(given), "the undo gave " + held() + ", not " + given);
                send(); // again; then one is broken by something else, and one loses a tile
                step = 7;
                wait = 60;
                break;
            case 7: {
                check("placed again", 5, 2);
                AutoTest.onWorldThread(() -> {
                    w().removeTileEntity(bx, GROUND + 1, bz);
                    w().setBlockToAir(bx, GROUND + 1, bz); // the stone slab: 2,048
                    NBTTagCompound t = new NBTTagCompound();
                    TileEntity te = w().getTileEntity(bx + 1, GROUND + 1, bz);
                    te.writeToNBT(t);
                    t.setInteger("tilesCount", 1); // the quartz stays, the planks (1,024) are gone
                    te.readFromNBT(t);
                    return null;
                });
                given.merge("minecraft:stone|0", -2048L, Long::sum);
                given.merge("minecraft:planks|1", -1024L, Long::sum);
                ServerLink.undo();
                step = 8;
                wait = 40;
                break;
            }
            case 8:
                check("undone but what changed", 1, 0);
                AutoTest.onWorldThread(() -> {
                    w().removeTileEntity(bx + 1, GROUND + 1, bz);
                    w().setBlockToAir(bx + 1, GROUND + 1, bz);
                    return null;
                });
                // a claim, a block in the way, and no slot for the rest of a block
                guard = true;
                stock(st(Blocks.stone, 0, 2), st(Blocks.planks, 1, 2), st(Blocks.quartz_block, 0, 3));
                AutoTest.onWorldThread(() -> {
                    w().setBlock(bx + 2, GROUND + 1, bz, Blocks.cobblestone, 0, 3);
                    for (int i = 0; i < 36; i++) if (player().inventory.mainInventory[i] == null)
                        player().inventory.mainInventory[i] = st(Blocks.dirt, 0, 1);
                    return null;
                });
                given = held();
                send();
                step = 9;
                wait = 60;
                break;
            case 9: // only the whole quartz block could be paid without a rest, and it is claimed: nothing is taken
                check("claim, obstacle, full inventory", 0, 2);
                need(held().equals(given), "a refused block cost something: " + held());
                need(ServerLink.tiles.size() >= 5, "not all that holds it up is said");
                guard = false;
                AutoTest.onWorldThread(() -> {
                    player().setGameType(WorldSettings.GameType.CREATIVE);
                    return null;
                });
                step = 10;
                wait = 160; // (a refused block is tried again after 5 seconds)
                break;
            case 10: // creative: nothing is taken
                need(held().equals(given), "creative paid: " + held() + " of " + given);
                need(tiles() == 4, "creative placed " + tiles());
                ok("creative places free");
                ServerLink.stopTiles();
                step = 11;
                wait = 20;
                break;
            case 11:
                need(!ServerLink.placingTiles() && ServerLink.tiles == null, "it did not stop");
                ServerLink.undo();
                step = 12;
                wait = 40;
                break;
            case 12:
                need(held().equals(given), "the last undo gave " + held() + ", not " + given);
                need(tiles() == 0, "tiles left after the last undo");
                ok("stopped, and undone in creative");
                PlannerScreen s = new PlannerScreen(ClientProxy.session());
                PlannerScreen.side = false;
                mc.displayGuiScreen(s);
                step = 13;
                wait = 100;
                break;
            case 13:
                if (ClientProxy.session()
                    .built() == null) return;
                Placement.placeAt(ClientProxy.session(), bx + 20, GROUND, bz, 1);
                step = 14;
                break;
            case 14: // placed, let go, and back where it was
                if (!Placement.buildable()) return;
                was = Placement.q + "@" + Placement.x0 + "," + Placement.y0 + "," + Placement.z0;
                Placement.cancel();
                Placement.placeBack(ClientProxy.session());
                step = 15;
                break;
            case 15: {
                if (!Placement.buildable()) return;
                String now = Placement.q + "@" + Placement.x0 + "," + Placement.y0 + "," + Placement.z0;
                need(now.equals(was), "back at " + now + ", not " + was);
                ok("back where it was: " + now);
                ((PlannerScreen) mc.currentScreen).showSection("export");
                step = 16;
                wait = 20;
                break;
            }
            case 16:
                shot(mc, "tiles-export");
                BasePlanner.LOG.info("BASEPLANNER TILESTEST DONE");
                end(0);
                break;
            default:
        }
    }

    private static String was;

    private static void shot(Minecraft mc, String name) {
        net.minecraft.util.ScreenShotHelper
            .saveScreenshot(mc.mcDataDir, name + ".png", mc.displayWidth, mc.displayHeight, mc.getFramebuffer());
    }

    // ------------------------------------------------------------------------------------------- the hand-made base

    private static final Map<String, Long> EXPECT = new TreeMap<>();

    static {
        EXPECT.put("minecraft:stone|0", 2049L);
        EXPECT.put("minecraft:quartz_block|0", 5120L);
        EXPECT.put("minecraft:planks|1", 1024L);
        EXPECT.put("minecraft:glass|0", 256L);
        EXPECT.put("minecraft:stonebrick|0", 1024L);
    }

    // seven blocks in a row, two of them not to be placed: a chest, and a box larger than its block
    private static void send() {
        List<NBTTagCompound> cells = new ArrayList<>();
        cells.add(cell(tile("stone", 0, 0, 0, 0, 16, 8, 16)));
        cells.add(cell(tile("quartz_block", 0, 0, 0, 0, 16, 4, 16), tile("planks", 1, 0, 4, 0, 16, 8, 16)));
        NBTTagCompound slant = tile("stonebrick", 0, 8, 0, 8, 16, 16, 16);
        slant.setByte("cutoutType", (byte) 12);
        for (int j = 0; j < 8; j++) {
            slant.setInteger("cutoutCorner" + j + "X", (j & 1) * 8);
            slant.setInteger("cutoutCorner" + j + "Y", (j >> 1 & 1) * 16);
            slant.setInteger("cutoutCorner" + j + "Z", j == 0 || j == 2 ? 4 : (j >> 2) * 8);
        }
        cells.add(cell(tile("glass", 0, 0, 0, 0, 16, 16, 1), slant));
        NBTTagCompound dyed = tile("quartz_block", 0, 0, 0, 0, 16, 16, 16);
        dyed.setString("tID", "BlockTileColored");
        dyed.setInteger("color", 0xFF00C8F0);
        cells.add(cell(dyed));
        cells.add(cell(tile("water", 0, 0, 0, 0, 8, 1, 8), tile("stone", 0, 15, 15, 15, 16, 16, 16)));
        cells.add(cell(tile("chest", 0, 0, 0, 0, 1, 1, 1)));
        cells.add(cell(tile("stone", 0, 0, 0, 0, 17, 1, 1)));
        NBTTagCompound s = new NBTTagCompound();
        // two rows, so all are in reach
        s.setShort("Width", (short) 4);
        s.setShort("Height", (short) 1);
        s.setShort("Length", (short) 2);
        s.setByteArray("Blocks", new byte[8]);
        s.setByteArray("Data", new byte[8]);
        NBTTagList l = new NBTTagList();
        for (int i = 0; i < cells.size(); i++) {
            NBTTagCompound t = cells.get(i);
            t.setInteger("x", i % 4);
            t.setInteger("y", 0);
            t.setInteger("z", i / 4);
            l.appendTag(t);
        }
        s.setTag("TileEntities", l);
        try {
            java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
            java.io.DataOutputStream d = new java.io.DataOutputStream(b);
            net.minecraft.nbt.CompressedStreamTools.write(s, d);
            need(
                ServerLink.send(Net.PLACE_TILES, "tiles", b.toByteArray(), bx, GROUND + 1, bz, x -> {}),
                "could not send");
        } catch (java.io.IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private static NBTTagCompound cell(NBTTagCompound... tiles) {
        NBTTagCompound t = new NBTTagCompound();
        t.setString("id", "LittleTilesTileEntity");
        t.setInteger("tilesCount", tiles.length);
        for (int i = 0; i < tiles.length; i++) t.setTag("t" + i, tiles[i]);
        return t;
    }

    private static NBTTagCompound tile(String block, int meta, int... b) {
        NBTTagCompound t = new NBTTagCompound();
        t.setString("tID", "BlockTileBlock");
        t.setString("block", "minecraft:" + block);
        t.setInteger("meta", meta);
        String[] k = { "minX", "minY", "minZ", "maxX", "maxY", "maxZ" };
        for (int i = 0; i < 6; i++) t.setInteger("bBox0" + k[i], b[i]);
        return t;
    }

    // --------------------------------------------------------------------------------------------- what is where

    private static ItemStack st(Block b, int meta, int n) {
        return new ItemStack(b, n, meta);
    }

    private static void stock(ItemStack... stacks) throws Exception {
        AutoTest.onWorldThread(() -> {
            player().inventory.clearInventory(null, -1);
            for (ItemStack s : stacks) player().inventory.addItemStackToInventory(s);
            return null;
        });
        given = held();
    }

    // the materials in the inventory, in 1/4096 blocks (dirt only fills it)
    private static Map<String, Long> held() throws Exception {
        return AutoTest.onWorldThread(() -> {
            Map<String, Long> m = new TreeMap<>();
            for (ItemStack s : player().inventory.mainInventory) {
                if (s == null) continue;
                NBTTagCompound t = s.stackTagCompound;
                if (t != null && t.hasKey("tiles", 10)) {
                    NBTTagCompound in = t.getCompoundTag("tiles");
                    for (Object k : in.func_150296_c()) {
                        NBTTagCompound b = in.getCompoundTag((String) k);
                        m.merge(
                            b.getString("block") + "|" + b.getInteger("meta"),
                            (long) b.getInteger("count"),
                            Long::sum);
                    }
                } else if (t != null)
                    m.merge(t.getString("block") + "|" + t.getInteger("meta"), (long) t.getInteger("count"), Long::sum);
                else if (Block.getBlockFromItem(s.getItem()) != Blocks.dirt) m.merge(
                    Block.blockRegistry.getNameForObject(Block.getBlockFromItem(s.getItem())) + "|" + s.getItemDamage(),
                    s.stackSize * 4096L,
                    Long::sum);
            }
            return m;
        });
    }

    // the materials in the base's cells, in 1/4096 blocks (water has none)
    private static Map<String, Long> placed() throws Exception {
        return AutoTest.onWorldThread(() -> {
            Map<String, Long> m = new TreeMap<>();
            for (int i = 0; i < 8; i++) {
                TileEntity te = w().getTileEntity(bx + i % 4, GROUND + 1, bz + i / 4);
                if (te == null) continue;
                NBTTagCompound t = new NBTTagCompound();
                te.writeToNBT(t);
                for (int k = 0; k < t.getInteger("tilesCount"); k++) {
                    NBTTagCompound c = t.getCompoundTag("t" + k);
                    if ("minecraft:water".equals(c.getString("block"))) continue;
                    long v = 1;
                    for (String a : new String[] { "X", "Y", "Z" })
                        v *= c.getInteger("bBox0max" + a) - c.getInteger("bBox0min" + a);
                    m.merge(c.getString("block") + "|" + c.getInteger("meta"), v, Long::sum);
                }
            }
            return m;
        });
    }

    private static int tiles() throws Exception {
        return AutoTest.onWorldThread(() -> {
            int n = 0;
            for (int i = 0; i < 8; i++) if (w().getTileEntity(bx + i % 4, GROUND + 1, bz + i / 4) != null) n++;
            return n;
        });
    }

    private static void check(String what, int tiles, int bad) throws Exception {
        Map<String, Long> sum = new TreeMap<>(held());
        for (Map.Entry<String, Long> e : placed().entrySet()) sum.merge(e.getKey(), e.getValue(), Long::sum);
        Map<String, Long> want = new TreeMap<>(given);
        if (tiles == 1 && bad == 0) want.merge("minecraft:quartz_block|0", 0L, Long::sum);
        need(tiles() == tiles, what + ": " + tiles() + " blocks in place, not " + tiles);
        need(sum.equals(want), what + ": " + sum + " in all, not " + want);
        if (bad > 0) need(
            String.valueOf(ServerLink.tiles)
                .contains(bad + " here use"),
            what + ": the bad blocks are not told");
        ok(what);
    }
}
