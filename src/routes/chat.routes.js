const router = require("express").Router();
const {
  createOrGetChat,
  getUserChats,
} = require("../controllers/chat.controller");
const { protect } = require("../middleware/auth.middleware");
const { requireFields } = require("../middleware/validate.middleware");

router.use(protect);

router.post(
  "/",
  requireFields(["receiverId"]),
  createOrGetChat
);

router.get("/", getUserChats);

module.exports = router;