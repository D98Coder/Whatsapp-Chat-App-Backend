const Chat    = require("../models/chat.model");
const User    = require("../models/user.model");
const Message = require("../models/message.model");
const { ApiError } = require("../utils/apiError");

// ─── Private chat banao ya already hai toh fetch karo ─────────────
const findOrCreateChat = async (userId, receiverId) => {
  if (userId.toString() === receiverId.toString()) {
    throw new ApiError(400, "You cannot chat with yourself");
  }

  const receiver = await User.findById(receiverId);
  if (!receiver) {
    throw new ApiError(404, "Receiver not found");
  }

  // Dono ke beech existing chat dhundo
  let chat = await Chat.findOne({
    participants: { $all: [userId, receiverId] },
  })
    .populate("participants", "username avatar isOnline lastSeen")
    .populate({
      path: "lastMessage",
      populate: { path: "sender", select: "username avatar" },
    });

  if (chat) return { chat, isNew: false };

  // Nahi mili toh nayi banao
  const newChat = await Chat.create({
    participants: [userId, receiverId],
  });

  chat = await Chat.findById(newChat._id)
    .populate("participants", "username avatar isOnline lastSeen")
    .populate({
      path: "lastMessage",
      populate: { path: "sender", select: "username avatar" },
    });

  return { chat, isNew: true };
};

// ─── User ki saari chats lao ───────────────────────────────────────
const getAllUserChats = async (userId) => {
  const chats = await Chat.find({
    participants: { $in: [userId] },
  })
    .populate("participants", "username avatar isOnline lastSeen")
    .populate({
      path: "lastMessage",
      populate: { path: "sender", select: "username avatar" },
    })
    .sort({ updatedAt: -1 });

  return chats;
};

// ─── Chat ka unread count reset karo ──────────────────────────────
const resetUnreadCount = async (chatId, userId) => {
  await Chat.findByIdAndUpdate(chatId, {
    [`unreadCount.${userId}`]: 0,
  });
};

// ─── Unread count badhaao ─────────────────────────────────────────
const incrementUnreadCount = async (chatId, userId) => {
  const chat = await Chat.findById(chatId);
  if (!chat) return;

  const current = chat.unreadCount.get(userId.toString()) || 0;
  chat.unreadCount.set(userId.toString(), current + 1);
  await chat.save();
};

// ─── Chat ka lastMessage update karo ──────────────────────────────
const updateLastMessage = async (chatId, messageId) => {
  await Chat.findByIdAndUpdate(chatId, { lastMessage: messageId });
};

module.exports = {
  findOrCreateChat,
  getAllUserChats,
  resetUnreadCount,
  incrementUnreadCount,
  updateLastMessage,
};