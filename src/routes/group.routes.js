const router = require("express").Router();
const {
  createGroup,
  getGroupById,
  addMember,
  removeMember,
  sendGroupMessage,
} = require("../controllers/group.controller");
const { protect } = require("../middleware/auth.middleware");
const {
  requireFields,
  validateObjectId,
} = require("../middleware/validate.middleware");

router.use(protect);

// Group banao
router.post(
  "/",
  requireFields(["name", "members"]),
  createGroup
);

// Group details fetch karo
router.get(
  "/:id",
  validateObjectId("id"),
  getGroupById
);

// Member add karo — sirf admin kar sakta hai
router.post(
  "/:id/members",
  validateObjectId("id"),
  requireFields(["userId"]),
  addMember
);

// Member remove karo — sirf admin kar sakta hai
router.delete(
  "/:id/members/:userId",
  validateObjectId("id"),
  validateObjectId("userId"),
  removeMember
);

// Group mein message bhejo
router.post(
  "/:id/message",
  validateObjectId("id"),
  requireFields(["content"]),
  sendGroupMessage
);

module.exports = router;