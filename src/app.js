const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { errorHandler } = require("./middleware/error.middleware");

const authRoutes    = require("./routes/auth.routes");
const userRoutes    = require("./routes/user.routes");
const chatRoutes    = require("./routes/chat.routes");
const messageRoutes = require("./routes/message.routes");
const groupRoutes   = require("./routes/group.routes");

const app = express();

// Security & parsing middleware
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());

// Rate limiting — 100 requests per 15 minutes per IP
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

// Routes
app.use("/api/auth",     authRoutes);
app.use("/api/users",    userRoutes);
app.use("/api/chats",    chatRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/groups",   groupRoutes);

// Global error handler (must be last)
app.use(errorHandler);

module.exports = app;