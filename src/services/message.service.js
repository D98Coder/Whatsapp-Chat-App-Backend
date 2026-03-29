// const Message = require("../models/message.model");
// const Chat    = require("../models/chat.model");
// const { ApiError } = require("../utils/apiError");

// // ─── Chat ke messages lao (pagination ke saath) ───────────────────
// const getChatMessages = async (chatId, page = 1, limit = 30) => {
//   const skip = (page - 1) * limit;

//   const messages = await Message.find({ chat: chatId })
//     .populate("sender", "username avatar")
//     .sort({ createdAt: -1 }) // Newest pehle
//     .skip(skip)
//     .limit(Number(limit));

//   // Total count bhi bhejo — frontend pagination ke liye kaam aayega
//   const total = await Message.countDocuments({ chat: chatId });

//   return {
//     messages: messages.reverse(), // Chronological order mein return karo
//     total,
//     page:       Number(page),
//     totalPages: Math.ceil(total / limit),
//     hasMore:    skip + messages.length < total,
//   };
// };

// // ─── Text message create karo ─────────────────────────────────────
// const createTextMessage = async ({ senderId, chatId, content }) => {
//   if (!content || content.trim() === "") {
//     throw new ApiError(400, "Message content cannot be empty");
//   }

//   const chat = await Chat.findById(chatId);
//   if (!chat) throw new ApiError(404, "Chat not found");

//   // Sender participant hai ya nahi
//   const isParticipant = chat.participants.some(
//     (p) => p.toString() === senderId.toString()
//   );
//   if (!isParticipant) throw new ApiError(403, "Not authorized");

//   const message = await Message.create({
//     sender:      senderId,
//     chat:        chatId,
//     content:     content.trim(),
//     messageType: "text",
//     status:      "sent",
//   });

//   await message.populate("sender", "username avatar");

//   // Chat update karo
//   const otherParticipant = chat.participants.find(
//     (p) => p.toString() !== senderId.toString()
//   );
//   const currentUnread = chat.unreadCount.get(otherParticipant.toString()) || 0;
//   chat.lastMessage = message._id;
//   chat.unreadCount.set(otherParticipant.toString(), currentUnread + 1);
//   await chat.save();

//   return message;
// };

// // ─── Media message create karo ────────────────────────────────────
// const createMediaMessage = async ({ senderId, chatId, messageType, mediaUrl }) => {
//   const validTypes = ["image", "file", "audio", "video"];
//   if (!validTypes.includes(messageType)) {
//     throw new ApiError(400, "Invalid message type");
//   }

//   const chat = await Chat.findById(chatId);
//   if (!chat) throw new ApiError(404, "Chat not found");

//   const isParticipant = chat.participants.some(
//     (p) => p.toString() === senderId.toString()
//   );
//   if (!isParticipant) throw new ApiError(403, "Not authorized");

//   const message = await Message.create({
//     sender:      senderId,
//     chat:        chatId,
//     messageType,
//     mediaUrl,
//     status:      "sent",
//   });

//   await message.populate("sender", "username avatar");

//   // Chat update karo
//   const otherParticipant = chat.participants.find(
//     (p) => p.toString() !== senderId.toString()
//   );
//   const currentUnread = chat.unreadCount.get(otherParticipant.toString()) || 0;
//   chat.lastMessage = message._id;
//   chat.unreadCount.set(otherParticipant.toString(), currentUnread + 1);
//   await chat.save();

//   return message;
// };

// // ─── Message delete karo ──────────────────────────────────────────
// const deleteMessageById = async (messageId, userId) => {
//   const message = await Message.findById(messageId);
//   if (!message) throw new ApiError(404, "Message not found");

//   // Sirf sender hi delete kar sakta hai
//   if (message.sender.toString() !== userId.toString()) {
//     throw new ApiError(403, "You can only delete your own messages");
//   }

//   await message.deleteOne();
//   return true;
// };

// // ─── Messages seen mark karo ──────────────────────────────────────
// const markMessagesAsSeen = async (chatId, userId) => {
//   await Message.updateMany(
//     {
//       chat:   chatId,
//       sender: { $ne: userId },
//       status: { $ne: "seen" },
//     },
//     { status: "seen" }
//   );

//   // Apna unread count 0 karo
//   await Chat.findByIdAndUpdate(chatId, {
//     [`unreadCount.${userId}`]: 0,
//   });
// };

// module.exports = {
//   getChatMessages,
//   createTextMessage,
//   createMediaMessage,
//   deleteMessageById,
//   markMessagesAsSeen,
// };







const {
  getChatMessages,
  createTextMessage,
  createMediaMessage,
  deleteMessageById,
  markMessagesAsSeen,
} = require("../services/message.service");
const { uploadToCloudinary } = require("../services/media.service");
const { ApiError }    = require("../utils/apiError");
const { ApiResponse } = require("../utils/apiResponse");

// ─── 1. Messages fetch karo ───────────────────────────────────────
const getMessages = async (req, res, next) => {
  try {
    const { chatId } = req.params;
    const { page = 1, limit = 30 } = req.query;

    const result = await getChatMessages(chatId, page, limit);

    res.json(new ApiResponse(200, result, "Messages fetched"));
  } catch (err) {
    next(err);
  }
};

// ─── 2. Text message bhejo ────────────────────────────────────────
const sendTextMessage = async (req, res, next) => {
  try {
    const { chatId, content } = req.body;

    const message = await createTextMessage({
      senderId: req.user._id,
      chatId,
      content,
    });

    res.status(201).json(new ApiResponse(201, message, "Message sent"));
  } catch (err) {
    next(err);
  }
};

// ─── 3. Media message bhejo ───────────────────────────────────────
const sendMediaMessage = async (req, res, next) => {
  try {
    const { chatId, messageType } = req.body;

    if (!req.file) throw new ApiError(400, "No file uploaded");

    // Pehle Cloudinary pe upload karo
    const mediaUrl = await uploadToCloudinary(req.file.buffer);

    // Phir message service call karo
    const message = await createMediaMessage({
      senderId: req.user._id,
      chatId,
      messageType,
      mediaUrl,
    });

    res.status(201).json(new ApiResponse(201, message, "Media sent"));
  } catch (err) {
    next(err);
  }
};

// ─── 4. Message delete karo ───────────────────────────────────────
const deleteMessage = async (req, res, next) => {
  try {
    const { messageId } = req.params;

    await deleteMessageById(messageId, req.user._id);

    res.json(new ApiResponse(200, null, "Message deleted"));
  } catch (err) {
    next(err);
  }
};

// ─── 5. Messages seen mark karo ───────────────────────────────────
const markAsSeen = async (req, res, next) => {
  try {
    const { chatId } = req.params;

    await markMessagesAsSeen(chatId, req.user._id);

    res.json(new ApiResponse(200, null, "Messages marked as seen"));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getMessages,
  sendTextMessage,
  sendMediaMessage,
  deleteMessage,
  markAsSeen,
};
