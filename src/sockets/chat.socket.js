const Message = require("../models/message.model");
const Chat    = require("../models/chat.model");

function registerChatSockets(io, socket, onlineUsers) {
  const userId = socket.user._id.toString();

  // User joins their personal room to receive DMs
  socket.join(userId);

  // ─── Send a message ───────────────────────────────────────
  socket.on("message:send", async (data) => {
    const { chatId, content, messageType = "text", mediaUrl } = data;

    const message = await Message.create({
      sender: userId,
      chat:   chatId,
      content,
      messageType,
      mediaUrl,
      status: "sent",
    });

    // Populate sender info for the client
    await message.populate("sender", "username avatar");

    // Update chat's lastMessage and unread count
    const chat = await Chat.findById(chatId);
    chat.lastMessage = message._id;
    const otherParticipant = chat.participants.find(p => p.toString() !== userId);
    const currentUnread = chat.unreadCount.get(otherParticipant.toString()) || 0;
    chat.unreadCount.set(otherParticipant.toString(), currentUnread + 1);
    await chat.save();

    // Deliver to recipient if online
    const recipientSocketId = onlineUsers.get(otherParticipant.toString());
    if (recipientSocketId) {
      io.to(recipientSocketId).emit("message:receive", message);

      // Update status to delivered
      message.status = "delivered";
      await message.save();
      socket.emit("message:status", { messageId: message._id, status: "delivered" });
    }

    // Confirm to sender
    socket.emit("message:sent", message);
  });

  // ─── Mark messages as seen ───────────────────────────────
  socket.on("message:seen", async ({ chatId, senderId }) => {
    await Message.updateMany(
      { chat: chatId, sender: senderId, status: { $ne: "seen" } },
      { status: "seen" }
    );

    // Reset unread count for this user
    await Chat.findByIdAndUpdate(chatId, {
      [`unreadCount.${userId}`]: 0,
    });

    // Notify the original sender
    const senderSocketId = onlineUsers.get(senderId);
    if (senderSocketId) {
      io.to(senderSocketId).emit("message:seen", { chatId, seenBy: userId });
    }
  });

  // ─── Typing indicators ────────────────────────────────────
  socket.on("typing:start", ({ chatId, recipientId }) => {
    const recipientSocketId = onlineUsers.get(recipientId);
    if (recipientSocketId) {
      io.to(recipientSocketId).emit("typing:start", { chatId, userId });
    }
  });

  socket.on("typing:stop", ({ chatId, recipientId }) => {
    const recipientSocketId = onlineUsers.get(recipientId);
    if (recipientSocketId) {
      io.to(recipientSocketId).emit("typing:stop", { chatId, userId });
    }
  });

  // ─── Group messaging ──────────────────────────────────────
  socket.on("group:message", async (data) => {
    const { groupId, content, messageType = "text", mediaUrl } = data;

    const message = await Message.create({
      sender: userId,
      group:  groupId,
      content,
      messageType,
      mediaUrl,
    });
    await message.populate("sender", "username avatar");

    // Broadcast to everyone in the group room (except sender)
    socket.to(`group:${groupId}`).emit("group:message", message);
    socket.emit("group:message:sent", message);
  });

  socket.on("group:join", (groupId) => {
    socket.join(`group:${groupId}`);
  });
}

module.exports = { registerChatSockets };