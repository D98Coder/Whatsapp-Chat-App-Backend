// const User = require("../models/user.model");
// const { generateAccessToken, generateRefreshToken } = require("../utils/jwt.utils");
// const { ApiError } = require("../utils/apiError");

// // ─── Naya user register karo ──────────────────────────────────────
// const registerUser = async ({ username, email, password }) => {
//   // Email already registered hai ya nahi
//   const existingUser = await User.findOne({ email });
//   if (existingUser) {
//     throw new ApiError(400, "Email already registered");
//   }

//   const user = await User.create({ username, email, password });

//   const accessToken  = generateAccessToken(user._id);
//   const refreshToken = generateRefreshToken(user._id);

//   // Refresh token DB mein save karo
//   user.refreshToken = refreshToken;
//   await user.save({ validateBeforeSave: false });

//   return { user, accessToken, refreshToken };
// };

// // ─── Login karo ───────────────────────────────────────────────────
// const loginUser = async ({ email, password }) => {
//   // Password field normally hidden hota hai — select("+password") se laao
//   const user = await User.findOne({ email }).select("+password");

//   if (!user || !(await user.comparePassword(password))) {
//     throw new ApiError(401, "Invalid email or password");
//   }

//   const accessToken  = generateAccessToken(user._id);
//   const refreshToken = generateRefreshToken(user._id);

//   user.refreshToken = refreshToken;
//   await user.save({ validateBeforeSave: false });

//   return { user, accessToken, refreshToken };
// };

// // ─── Logout karo ──────────────────────────────────────────────────
// const logoutUser = async (userId) => {
//   await User.findByIdAndUpdate(userId, { refreshToken: null });
// };

// // ─── Access token refresh karo ────────────────────────────────────
// const refreshAccessToken = async (incomingRefreshToken) => {
//   const jwt = require("jsonwebtoken");

//   if (!incomingRefreshToken) {
//     throw new ApiError(401, "Refresh token missing");
//   }

//   const decoded = jwt.verify(
//     incomingRefreshToken,
//     process.env.JWT_REFRESH_SECRET
//   );

//   const user = await User.findById(decoded.id).select("+refreshToken");

//   if (!user || user.refreshToken !== incomingRefreshToken) {
//     throw new ApiError(403, "Invalid or expired refresh token");
//   }

//   const newAccessToken  = generateAccessToken(user._id);
//   const newRefreshToken = generateRefreshToken(user._id);

//   user.refreshToken = newRefreshToken;
//   await user.save({ validateBeforeSave: false });

//   return { newAccessToken, newRefreshToken };
// };

// module.exports = {
//   registerUser,
//   loginUser,
//   logoutUser,
//   refreshAccessToken,
// };








const jwt = require("jsonwebtoken");
const {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
} = require("../services/auth.service");
const { ApiResponse } = require("../utils/apiResponse");

const cookieOptions = {
  httpOnly: true,
  secure:   process.env.NODE_ENV === "production",
  sameSite: "strict",
  maxAge:   7 * 24 * 60 * 60 * 1000,
};

const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    // Service call karo — sari logic wahan hai
    const { user, accessToken, refreshToken } = await registerUser({
      username,
      email,
      password,
    });

    res.cookie("refreshToken", refreshToken, cookieOptions);
    res
      .status(201)
      .json(new ApiResponse(201, { user, accessToken }, "Registered successfully"));
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { user, accessToken, refreshToken } = await loginUser({
      email,
      password,
    });

    res.cookie("refreshToken", refreshToken, cookieOptions);
    res.json(new ApiResponse(200, { user, accessToken }, "Login successful"));
  } catch (err) {
    next(err);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const incomingToken = req.cookies.refreshToken;

    const { newAccessToken, newRefreshToken } =
      await refreshAccessToken(incomingToken);

    res.cookie("refreshToken", newRefreshToken, cookieOptions);
    res.json(new ApiResponse(200, { accessToken: newAccessToken }, "Token refreshed"));
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await logoutUser(req.user._id);

    res.clearCookie("refreshToken");
    res.json(new ApiResponse(200, null, "Logged out successfully"));
  } catch (err) {
    next(err);
  }
};

module.exports = { register, login, refreshToken, logout };