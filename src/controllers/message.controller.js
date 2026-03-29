// controllers/message.controller.js

const Message = require("../models/message.model");
const Chat    = require("../models/chat.model");
const { uploadToCloudinary } = require("../services/media.service");
const { ApiResponse }        = require("../utils/apiResponse");
const { ApiError }           = require("../utils/apiError");

// ─── 1. Kisi chat ke saare messages lao (pagination ke saath) ─────
exports.getMessages = async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const { page = 1, limit = 30 } = req.query;

    // Pehle check karo ki ye user is chat ka participant hai
    const chat = await Chat.findById(chatId);
    if (!chat) throw new ApiError(404, "Chat not found");

    const isParticipant = chat.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );
    if (!isParticipant) throw new ApiError(403, "Not authorized");

    // Newest messages pehle fetch karo, phir reverse karo (chronological order)
    const messages = await Message.find({ chat: chatId })
      .populate("sender", "username avatar")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json(new ApiResponse(200, messages.reverse()));
  } catch (err) {
    next(err);
  }
};

// ─── 2. Text message bhejo ────────────────────────────────────────
exports.sendTextMessage = async (req, res, next) => {
  try {
    const { chatId, content } = req.body;

    if (!content || content.trim() === "") {
      throw new ApiError(400, "Message content cannot be empty");
    }

    const chat = await Chat.findById(chatId);
    if (!chat) throw new ApiError(404, "Chat not found");

    const isParticipant = chat.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );
    if (!isParticipant) throw new ApiError(403, "Not authorized");

    const message = await Message.create({
      sender:      req.user._id,
      chat:        chatId,
      content:     content.trim(),
      messageType: "text",
      status:      "sent",
    });

    // Sender ki info attach karo response ke liye
    await message.populate("sender", "username avatar");

    // Chat ka lastMessage aur unread count update karo
    const otherParticipant = chat.participants.find(
      (p) => p.toString() !== req.user._id.toString()
    );
    const currentUnread =
      chat.unreadCount.get(otherParticipant.toString()) || 0;
    chat.lastMessage = message._id;
    chat.unreadCount.set(otherParticipant.toString(), currentUnread + 1);
    await chat.save();

    res.status(201).json(new ApiResponse(201, message, "Message sent"));
  } catch (err) {
    next(err);
  }
};

// ─── 3. Image ya file message bhejo ──────────────────────────────
exports.sendMediaMessage = async (req, res, next) => {
  try {
    const { chatId, messageType } = req.body;

    // messageType must be image, file, audio, or video
    const validTypes = ["image", "file", "audio", "video"];
    if (!validTypes.includes(messageType)) {
      throw new ApiError(400, "Invalid message type");
    }

    if (!req.file) throw new ApiError(400, "No file uploaded");

    const chat = await Chat.findById(chatId);
    if (!chat) throw new ApiError(404, "Chat not found");

    const isParticipant = chat.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );
    if (!isParticipant) throw new ApiError(403, "Not authorized");

    // File buffer seedha Cloudinary pe upload karo
    const mediaUrl = await uploadToCloudinary(req.file.buffer);

    const message = await Message.create({
      sender:      req.user._id,
      chat:        chatId,
      messageType,
      mediaUrl,
      status:      "sent",
    });

    await message.populate("sender", "username avatar");

    // Chat update
    const otherParticipant = chat.participants.find(
      (p) => p.toString() !== req.user._id.toString()
    );
    const currentUnread =
      chat.unreadCount.get(otherParticipant.toString()) || 0;
    chat.lastMessage = message._id;
    chat.unreadCount.set(otherParticipant.toString(), currentUnread + 1);
    await chat.save();

    res.status(201).json(new ApiResponse(201, message, "Media message sent"));
  } catch (err) {
    next(err);
  }
};

// ─── 4. Message delete karo ───────────────────────────────────────
exports.deleteMessage = async (req, res, next) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);
    if (!message) throw new ApiError(404, "Message not found");

    // Sirf sender hi apna message delete kar sakta hai
    if (message.sender.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "You can only delete your own messages");
    }

    await message.deleteOne();

    res.json(new ApiResponse(200, null, "Message deleted"));
  } catch (err) {
    next(err);
  }
};

// ─── 5. Unread messages ko seen mark karo ────────────────────────
exports.markAsSeen = async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const userId = req.user._id.toString();

    // Is user ke liye saare unseen messages ek saath update karo
    await Message.updateMany(
      {
        chat:   chatId,
        sender: { $ne: req.user._id }, // apne messages nahi, dusre ke
        status: { $ne: "seen" },
      },
      { status: "seen" }
    );

    // Apna unread count 0 karo
    await Chat.findByIdAndUpdate(chatId, {
      [`unreadCount.${userId}`]: 0,
    });

    res.json(new ApiResponse(200, null, "Messages marked as seen"));
  } catch (err) {
    next(err);
  }
};