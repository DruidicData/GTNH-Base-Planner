package com.druidicdata.baseplanner.net;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;

import net.minecraft.entity.player.EntityPlayerMP;

import com.druidicdata.baseplanner.BasePlanner;
import com.druidicdata.baseplanner.server.ServerSide;

import cpw.mods.fml.common.network.NetworkRegistry;
import cpw.mods.fml.common.network.simpleimpl.IMessage;
import cpw.mods.fml.common.network.simpleimpl.IMessageHandler;
import cpw.mods.fml.common.network.simpleimpl.MessageContext;
import cpw.mods.fml.common.network.simpleimpl.SimpleNetworkWrapper;
import cpw.mods.fml.relauncher.Side;

/**
 * The mod's channel between a client and a server that has the mod too (MOD-PLAN.md phase 6). A client works on any
 * server without it: it only learns what the server offers from {@link #HELLO}, and a server without the mod never
 * sends one. Both sides read messages on the network thread and hand them to their own tick.
 */
public final class Net {

    /** Bumped when a message changes, so an old client and a new server (or the reverse) don't misread each other. */
    public static final int PROTOCOL = 1;
    /** The most a client sends in one message (a custom payload from a client is capped at 32767 bytes). */
    public static final int PART = 30000;

    // to the server
    /** What does the server offer? (answered with HELLO) */
    public static final byte QUERY = 1;
    /** An upload begins: id, purpose (CLIPBOARD, BUILD or PLACE_TILES), total bytes, x, y, z, name. */
    public static final byte START = 2;
    /** Part of an upload: id, offset, bytes. */
    public static final byte PART_OF = 3;
    /** Undo this player's last build, or the tiles placed since. */
    public static final byte UNDO = 4;
    /** Stop placing tiles. */
    public static final byte TILES_OFF = 5;

    // to the client
    /** protocol, flags (WORLDEDIT, CAN_BUILD...), the largest upload in bytes. */
    public static final byte HELLO = 10;
    /** An upload or a build has moved on: id, done, total. */
    public static final byte PROGRESS = 11;
    /** An upload, a build or an undo has ended: id, ok, a lang key and its arguments. */
    public static final byte DONE = 12;
    /**
     * How Place tiles goes: placed, still to place, and of those in reach how many something stands in the way of, a
     * protection refused and can't be placed; 1 if there is no free slot; then a count of blocks there is too little
     * of, each as name, meta and about how many.
     */
    public static final byte TILES = 13;

    public static final int CLIPBOARD = 0, BUILD = 1, PLACE_TILES = 2;
    /** HELLO's flags. */
    public static final int WORLDEDIT = 1, CAN_BUILD = 2, CAN_UNDO = 4, BUSY = 8, CAN_TILES = 16, TILING = 32;
    /** DONE's id for an undo. */
    public static final int UNDO_ID = -1;
    /** DONE's id for the end of Place tiles (no upload has it). */
    public static final int TILES_ID = -2;

    private static SimpleNetworkWrapper channel;

    private Net() {}

    /** Registers the channel; on both sides, from preInit. */
    public static void register() {
        channel = NetworkRegistry.INSTANCE.newSimpleChannel(BasePlanner.MODID);
        channel.registerMessage(ServerHandler.class, Msg.ToServer.class, 0, Side.SERVER);
        channel.registerMessage(ClientHandler.class, Msg.ToClient.class, 1, Side.CLIENT);
    }

    public static void toServer(byte kind, byte[] data) {
        Msg.ToServer m = new Msg.ToServer();
        m.kind = kind;
        m.data = data;
        channel.sendToServer(m);
    }

    public static void toClient(EntityPlayerMP p, byte kind, byte[] data) {
        Msg.ToClient m = new Msg.ToClient();
        m.kind = kind;
        m.data = data;
        channel.sendTo(m, p);
    }

    public static final class ServerHandler implements IMessageHandler<Msg.ToServer, IMessage> {

        @Override
        public IMessage onMessage(Msg.ToServer m, MessageContext ctx) {
            ServerSide.receive(ctx.getServerHandler().playerEntity, m.kind, m.data);
            return null;
        }
    }

    /** Hands the message to the client (the proxy): this class must load on a dedicated server too. */
    public static final class ClientHandler implements IMessageHandler<Msg.ToClient, IMessage> {

        @Override
        public IMessage onMessage(Msg.ToClient m, MessageContext ctx) {
            BasePlanner.proxy.fromServer(m.kind, m.data);
            return null;
        }
    }

    /** Writes a message's bytes. */
    public static final class Out {

        private final ByteArrayOutputStream b = new ByteArrayOutputStream();
        private final DataOutputStream d = new DataOutputStream(b);

        public Out i(int v) {
            try {
                d.writeInt(v);
            } catch (IOException e) {
                throw new IllegalStateException(e);
            }
            return this;
        }

        public Out s(String v) {
            try {
                d.writeUTF(v == null ? "" : v);
            } catch (IOException e) {
                throw new IllegalStateException(e);
            }
            return this;
        }

        public Out bytes(byte[] v, int off, int len) {
            i(len);
            try {
                d.write(v, off, len);
            } catch (IOException e) {
                throw new IllegalStateException(e);
            }
            return this;
        }

        public byte[] done() {
            return b.toByteArray();
        }
    }

    /** Reads a message's bytes; a short or bad message throws IOException. */
    public static final class In {

        private final DataInputStream d;

        public In(byte[] data) {
            d = new DataInputStream(new ByteArrayInputStream(data));
        }

        public int i() throws IOException {
            return d.readInt();
        }

        public String s() throws IOException {
            return d.readUTF();
        }

        public byte[] bytes(int most) throws IOException {
            int n = d.readInt();
            if (n < 0 || n > most) throw new IOException("bad length " + n);
            byte[] v = new byte[n];
            d.readFully(v);
            return v;
        }

        public boolean more() throws IOException {
            return d.available() > 0;
        }
    }
}
