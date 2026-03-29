const router = require("express").Router();
const {
  register,
  login,
  refreshToken,
  logout,
} = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth.middleware");
const {
  requireFields,
  validateEmail,
  validatePassword,
} = require("../middleware/validate.middleware");

router.post(
  "/register",
  requireFields(["username", "email", "password"]),
  validateEmail,
  validatePassword,
  register
);

router.post(
  "/login",
  requireFields(["email", "password"]),
  validateEmail,
  login
);

router.post("/refresh-token", refreshToken);

router.post("/logout", protect, logout);

module.exports = router;