const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    chat: { type: mongoose.Schema.Types.ObjectId, ref: "Chat" },
    group: { type: mongoose.Schema.Types.ObjectId, ref: "Group" },
    content: { type: String, trim: true },
    messageType: {
      type: String,
      enum: ["text", "image", "file", "audio", "video"],
      default: "text",
    },
    mediaUrl: { type: String }, // Cloudinary URL
    status: {
      type: String,
      enum: ["sent", "delivered", "seen"],
      default: "sent",
    },
    seenBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // for group messages
  },
  { timestamps: true }
);

// Index for pagination — fetch messages for a chat sorted by time
messageSchema.index({ chat: 1, createdAt: -1 });
messageSchema.index({ group: 1, createdAt: -1 });

module.exports = mongoose.model("Message", messageSchema);