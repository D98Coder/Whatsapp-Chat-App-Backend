const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const { registerChatSockets } = require("./chat.socket");

// Map of userId → socketId for knowing who is online
const onlineUsers = new Map();

function initSocket(server) {
  const io = new Server(server, {
    cors: { origin: process.env.CLIENT_URL, credentials: true },
  });

  // Authenticate every socket connection with JWT
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      socket.user = await User.findById(decoded.id);
      if (!socket.user) return next(new Error("Authentication error"));
      next();
    } catch {
      next(new Error("Authentication error"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.user._id.toString();

    // Mark user as online
    onlineUsers.set(userId, socket.id);
    await User.findByIdAndUpdate(userId, { isOnline: true });
    socket.broadcast.emit("user:online", { userId });

    console.log(`User connected: ${userId}`);

    // Register all chat-related events
    registerChatSockets(io, socket, onlineUsers);

    socket.on("disconnect", async () => {
      onlineUsers.delete(userId);
      await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen: new Date() });
      socket.broadcast.emit("user:offline", { userId, lastSeen: new Date() });
    });
  });

  return io;
}

module.exports = { initSocket, onlineUsers };