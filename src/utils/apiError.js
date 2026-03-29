class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true; // distinguish from unexpected bugs
  }
}
module.exports = { ApiError };