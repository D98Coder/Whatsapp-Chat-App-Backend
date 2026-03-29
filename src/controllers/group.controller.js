const Group = require("../models/group.model");
const Message = require("../models/message.model");
const { ApiError } = require("../utils/apiError");
const { ApiResponse } = require("../utils/apiResponse");

// ─── 1. Nayi group banao ──────────────────────────────────────────
const createGroup = async (req, res, next) => {
  try {
    const { name, description, members } = req.body;

    if (!members || members.length < 1) {
      throw new ApiError(400, "Add at least 1 member to create a group");
    }

    // Admin ko bhi members mein add karo — Set se duplicates remove honge
    const allMembers = [...new Set([...members, req.user._id.toString()])];

    const group = await Group.create({
      name:        name.trim(),
      description: description || "",
      admin:       req.user._id,
      members:     allMembers,
    });

    await group.populate("members admin", "username avatar email");

    res.status(201).json(new ApiResponse(201, group, "Group created successfully"));
  } catch (err) {
    next(err);
  }
};

// ─── 2. Group details lao ─────────────────────────────────────────
const getGroupById = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate("members",     "username avatar isOnline lastSeen")
      .populate("admin",       "username avatar")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username avatar" },
      });

    if (!group) {
      throw new ApiError(404, "Group not found");
    }

    // Sirf member hi group dekh sakta hai
    const isMember = group.members.some(
      (m) => m._id.toString() === req.user._id.toString()
    );
    if (!isMember) {
      throw new ApiError(403, "You are not a member of this group");
    }

    res.json(new ApiResponse(200, group, "Group fetched successfully"));
  } catch (err) {
    next(err);
  }
};

// ─── 3. Member add karo (sirf admin) ─────────────────────────────
const addMember = async (req, res, next) => {
  try {
    const { userId } = req.body;

    const group = await Group.findById(req.params.id);
    if (!group) {
      throw new ApiError(404, "Group not found");
    }

    // Sirf admin add kar sakta hai
    if (group.admin.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "Only admin can add members");
    }

    // Already member hai toh error
    const alreadyMember = group.members.some(
      (m) => m.toString() === userId
    );
    if (alreadyMember) {
      throw new ApiError(400, "User is already a member of this group");
    }

    group.members.push(userId);
    await group.save();

    await group.populate("members", "username avatar isOnline");

    res.json(new ApiResponse(200, group, "Member added successfully"));
  } catch (err) {
    next(err);
  }
};

// ─── 4. Member remove karo (sirf admin) ──────────────────────────
const removeMember = async (req, res, next) => {
  try {
    const { id, userId } = req.params;

    const group = await Group.findById(id);
    if (!group) {
      throw new ApiError(404, "Group not found");
    }

    // Sirf admin remove kar sakta hai
    if (group.admin.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "Only admin can remove members");
    }

    // Admin khud ko remove nahi kar sakta
    if (group.admin.toString() === userId) {
      throw new ApiError(400, "Admin cannot be removed from the group");
    }

    // Member hai ya nahi check karo
    const isMember = group.members.some((m) => m.toString() === userId);
    if (!isMember) {
      throw new ApiError(400, "User is not a member of this group");
    }

    group.members = group.members.filter((m) => m.toString() !== userId);
    await group.save();

    res.json(new ApiResponse(200, null, "Member removed successfully"));
  } catch (err) {
    next(err);
  }
};

// ─── 5. Group mein message bhejo ─────────────────────────────────
const sendGroupMessage = async (req, res, next) => {
  try {
    const { content, messageType = "text" } = req.body;
    const groupId = req.params.id;

    const group = await Group.findById(groupId);
    if (!group) {
      throw new ApiError(404, "Group not found");
    }

    // Sirf member message bhej sakta hai
    const isMember = group.members.some(
      (m) => m.toString() === req.user._id.toString()
    );
    if (!isMember) {
      throw new ApiError(403, "You are not a member of this group");
    }

    const message = await Message.create({
      sender:      req.user._id,
      group:       groupId,
      content:     content.trim(),
      messageType,
      status:      "sent",
    });

    await message.populate("sender", "username avatar");

    // Group ka lastMessage update karo
    group.lastMessage = message._id;
    await group.save();

    res.status(201).json(new ApiResponse(201, message, "Message sent successfully"));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createGroup,
  getGroupById,
  addMember,
  removeMember,
  sendGroupMessage,
};