const { ApiError } = require("../utils/apiError");

// ─── Helper: required fields check karo ──────────────────────────
const requireFields = (fields) => (req, res, next) => {
  try {
    const missing = fields.filter(
      (field) =>
        req.body[field] === undefined ||
        req.body[field] === null ||
        req.body[field].toString().trim() === ""
    );

    if (missing.length > 0) {
      throw new ApiError(
        400,
        `Missing required fields: ${missing.join(", ")}`
      );
    }

    next();
  } catch (err) {
    next(err);
  }
};

// ─── Email format check ───────────────────────────────────────────
const validateEmail = (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return next();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new ApiError(400, "Invalid email format");
    }

    next();
  } catch (err) {
    next(err);
  }
};

// ─── Password strength check ──────────────────────────────────────
const validatePassword = (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password) return next();

    if (password.length < 6) {
      throw new ApiError(400, "Password must be at least 6 characters");
    }

    next();
  } catch (err) {
    next(err);
  }
};

// ─── MongoDB ObjectId format check ───────────────────────────────
const validateObjectId = (paramName = "id") => (req, res, next) => {
  try {
    const id = req.params[paramName];
    const objectIdRegex = /^[a-fA-F0-9]{24}$/;

    if (!objectIdRegex.test(id)) {
      throw new ApiError(400, `Invalid ${paramName} format`);
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  requireFields,
  validateEmail,
  validatePassword,
  validateObjectId,
};