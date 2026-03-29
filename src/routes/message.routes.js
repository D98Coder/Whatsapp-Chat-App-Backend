const router = require("express").Router();
const {
  getMessages,
  sendTextMessage,
  sendMediaMessage,
  deleteMessage,
  markAsSeen,
} = require("../controllers/message.controller");
const { protect } = require("../middleware/auth.middleware");
const {
  validateObjectId,
  requireFields,
} = require("../middleware/validate.middleware");
const upload = require("../middleware/upload.middleware");

router.use(protect);

// Messages fetch karo — page aur limit query mein dede
// Example: /api/messages/64abc123?page=1&limit=30
router.get(
  "/:chatId",
  validateObjectId("chatId"),
  getMessages
);

// Text message bhejo
router.post(
  "/",
  requireFields(["chatId", "content"]),
  sendTextMessage
);

// Image ya file bhejo — multipart/form-data
router.post(
  "/media",
  upload.single("file"),
  requireFields(["chatId", "messageType"]),
  sendMediaMessage
);

// Message delete karo
router.delete(
  "/:messageId",
  validateObjectId("messageId"),
  deleteMessage
);

// Messages seen mark karo
router.patch(
  "/:chatId/seen",
  validateObjectId("chatId"),
  markAsSeen
);

module.exports = router;