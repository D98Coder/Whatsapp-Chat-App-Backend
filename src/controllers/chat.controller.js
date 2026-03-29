const Chat = require("../models/chat.model");
const User = require("../models/user.model");
const { ApiError } = require("../utils/apiError");
const { ApiResponse } = require("../utils/apiResponse");

// ─── 1. Private chat banao ya pehle se hai toh fetch karo ─────────
const createOrGetChat = async (req, res, next) => {
  try {
    const { receiverId } = req.body;

    // Receiver exist karta hai ya nahi
    const receiver = await User.findById(receiverId);
    if (!receiver) {
      throw new ApiError(404, "Receiver user not found");
    }

    // Apne aap se chat nahi kar sakte
    if (receiverId === req.user._id.toString()) {
      throw new ApiError(400, "You cannot chat with yourself");
    }

    // Pehle check karo in dono ke beech chat already hai
    let chat = await Chat.findOne({
      participants: { $all: [req.user._id, receiverId] },
    })
      .populate("participants", "username avatar isOnline lastSeen")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username avatar" },
      });

    // Mil gayi toh wahi return karo
    if (chat) {
      return res.json(new ApiResponse(200, chat, "Chat fetched"));
    }

    // Nahi mili toh nayi chat banao
    const newChat = await Chat.create({
      participants: [req.user._id, receiverId],
    });

    // Populate karke return karo
    chat = await Chat.findById(newChat._id)
      .populate("participants", "username avatar isOnline lastSeen")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username avatar" },
      });

    res.status(201).json(new ApiResponse(201, chat, "Chat created successfully"));
  } catch (err) {
    next(err);
  }
};

// ─── 2. Current user ki saari chats lao ───────────────────────────
const getUserChats = async (req, res, next) => {
  try {
    const chats = await Chat.find({
      participants: { $in: [req.user._id] },
    })
      .populate("participants", "username avatar isOnline lastSeen")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username avatar" },
      })
      .sort({ updatedAt: -1 }); // Latest chat sabse upar

    res.json(new ApiResponse(200, chats, "Chats fetched successfully"));
  } catch (err) {
    next(err);
  }
};

module.exports = { createOrGetChat, getUserChats };