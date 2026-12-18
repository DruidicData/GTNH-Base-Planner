package com.druidicdata.baseplanner.net;

import cpw.mods.fml.common.network.simpleimpl.IMessage;
import io.netty.buffer.ByteBuf;

/** One message on the mod's channel: a kind ({@link Net}) and its bytes (written with {@link Net.Out}). */
public abstract class Msg implements IMessage {

    public byte kind;
    public byte[] data = new byte[0];

    @Override
    public void fromBytes(ByteBuf buf) {
        kind = buf.readByte();
        data = new byte[buf.readableBytes()];
        buf.readBytes(data);
    }

    @Override
    public void toBytes(ByteBuf buf) {
        buf.writeByte(kind);
        buf.writeBytes(data);
    }

    /** From a client to the server. */
    public static final class ToServer extends Msg {
    }

    /** From the server to a client. */
    public static final class ToClient extends Msg {
    }
}
