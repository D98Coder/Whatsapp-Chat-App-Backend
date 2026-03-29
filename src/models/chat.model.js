const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    // exactly 2 participants for private chat
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
    unreadCount: {
      type: Map,
      of: Number, // { "userId": 3 } — unread count per user
      default: {},
    },
  },
  { timestamps: true }
);

// Index for fast lookup of chats by participant
chatSchema.index({ participants: 1 });

module.exports = mongoose.model("Chat", chatSchema);