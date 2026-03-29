const router = require("express").Router();
const {
  getAllUsers,
  searchUsers,
  getUserById,
  updateProfile,
  uploadAvatar,
} = require("../controllers/user.controller");
const { protect } = require("../middleware/auth.middleware");
const { validateObjectId } = require("../middleware/validate.middleware");
const upload = require("../middleware/upload.middleware");

// Saare user routes ke liye login zaroori hai
router.use(protect);

router.get("/", getAllUsers);

router.get("/search", searchUsers);

router.get("/:id", validateObjectId("id"), getUserById);

router.patch("/profile", updateProfile);

router.post("/avatar", upload.single("avatar"), uploadAvatar);

module.exports = router;