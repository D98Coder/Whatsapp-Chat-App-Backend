const User = require("../models/user.model");
// const { uploadToCloudinary } = require("../services/media.service");
const { ApiError } = require("../utils/apiError");
const { ApiResponse } = require("../utils/apiResponse");

const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } }).select(
      "username email avatar bio isOnline lastSeen",
    );
    res.json(new ApiResponse(200, users, "Users fetched successfully"));
  } catch (err) {
    next(err);
  }
};

const searchUsers = async (req, res, next) => {
  try {
    const { q } = req.query;

    if (!q || q.trim() === "") {
      throw new ApiError(400, "Search query is required");
    }

    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [
        { username: { $regex: q.trim(), $options: "i" } },
        { email: { $regex: q.trim(), $options: "i" } },
      ],
    }).select("username email avatar bio isOnline lastSeen");

    res.json(new ApiResponse(200, users, "Search results fetched"));
  } catch (err) {
    next(err);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select(
      "username email avatar bio isOnline lastSeen createdAt",
    );

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    res.json(new ApiResponse(200, user, "User fetched successfully"));
  } catch (err) {
    next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { username, bio } = req.body;

    if (!username && !bio) {
      throw new ApiError(400, "Provide at least one field to update");
    }

    const updateData = {};
    if (username) updateData.username = username.trim();
    if (bio !== undefined) updateData.bio = bio.trim();

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updateData, {
      new: true,
      runValidators: true,
    }).select("username email avatar bio isOnline lastSeen");

    res.json(new ApiResponse(200, updatedUser, "Profile updated successfully"));
  } catch (err) {
    next(err);
  }
};

const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, "No image file uploaded");
    }

    const avatarUrl = await uploadToCloudinary(req.file.buffer, "avatars");

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: avatarUrl },
      { new: true },
    ).select("username email avatar bio isOnline lastSeen");

    res.json(new ApiResponse(200, updatedUser, "Avatar updated successfully"));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllUsers,
  searchUsers,
  getUserById,
  updateProfile,
  uploadAvatar,
};
