const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const { ApiError } = require("../utils/apiError");

// ─── Normal user authentication ───────────────────────────────────
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(401, "Not authenticated. Token missing.");
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      throw new ApiError(401, "User no longer exists");
    }

    req.user = user; // ← ab req.user se kisi bhi controller mein user milega
    next();
  } catch (err) {
    next(err);
  }
};

// ─── Group admin check ────────────────────────────────────────────
const isGroupAdmin = (req, res, next) => {
  try {
    // group.controller.js mein pehle group fetch hoga
    // phir yahan check hoga ki ye user admin hai ya nahi
    if (!req.group) {
      throw new ApiError(500, "Group not loaded before admin check");
    }

    if (req.group.admin.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "Only group admin can perform this action");
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { protect, isGroupAdmin };