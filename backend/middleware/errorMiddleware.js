import { env } from "../config/env.js";

export const errorMiddleware = (err, req, res, _next) => {
  const statusCode = err.statusCode || (res.statusCode >= 400 ? res.statusCode : 500);

  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: Object.values(err.errors).map((item) => item.message),
    });
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    return res.status(409).json({
      success: false,
      message: `Duplicate value for ${fields.join(", ") || "unique field"}`,
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: `Invalid identifier for field "${err.path}"`,
    });
  }

  if (err.message === "CORS origin not allowed") {
    return res.status(403).json({
      success: false,
      message: err.message,
    });
  }

  return res.status(statusCode).json({
    success: false,
    message: err.message || "Internal server error",
    ...(env.isProd ? {} : { stack: err.stack }),
  });
};
