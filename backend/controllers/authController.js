import crypto from "node:crypto";
import { validationResult } from "express-validator";
import User from "../models/User.js";
import { env } from "../config/env.js";
import { isDbConnected, sendDbUnavailable } from "../config/db.js";
import { isCloudinaryConfigured } from "../config/cloudinary.js";
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from "../utils/jwt.js";
import {
  isEmailConfigured,
  sendPasswordResetEmail,
} from "../utils/emailService.js";

const sendValidationErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
    return true;
  }
  return false;
};

const ensureDbConnected = (res) => {
  if (!isDbConnected()) {
    sendDbUnavailable(res);
    return false;
  }
  return true;
};

// POST /api/auth/register
// SECURITY: Public registration ALWAYS assigns role "customer".
export const register = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;
    if (sendValidationErrors(req, res)) return;

    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const mobile = String(req.body.mobile || "").trim();
    const password = String(req.body.password || "");

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: "An account with this email address is already registered.",
      });
    }

    const existingMobile = await User.findOne({ mobile });
    if (existingMobile) {
      return res.status(409).json({
        success: false,
        message: "An account with this mobile number is already registered.",
      });
    }

    const user = await User.create({
      name,
      email,
      mobile,
      password,
      role: "customer", // Forced — ignores any privileged role sent in request body
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful! You can now log in with your credentials.",
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;
    if (sendValidationErrors(req, res)) return;

    const identifierRaw = String(
      req.body.identifier ?? req.body.email ?? req.body.mobile ?? ""
    ).trim();
    const password = String(req.body.password || "");
    const rememberMe = Boolean(req.body.rememberMe);

    if (!identifierRaw) {
      return res.status(400).json({
        success: false,
        message: "Please enter your email address or mobile number.",
      });
    }

    const isEmail = identifierRaw.includes("@");
    const query = isEmail
      ? { email: identifierRaw.toLowerCase() }
      : { mobile: identifierRaw.replace(/\D/g, "").slice(-10) };

    const user = await User.findOne(query).select("+password");
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email/mobile number or password.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Please contact support.",
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email/mobile number or password.",
      });
    }

    // Optional portal role guard (e.g., logging into /admin/login enforces role === "admin")
    const expectedRole = String(req.body.expectedRole || "").trim().toLowerCase();
    if (expectedRole && user.role !== expectedRole) {
      return res.status(403).json({
        success: false,
        message: `Access denied for this portal. Your account role is "${user.role}". Please sign in through the ${user.role} login portal.`,
      });
    }

    const token = signAuthToken(user, rememberMe);
    setAuthCookie(res, token, rememberMe);

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name}!`,
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/auth/logout
export const logout = (_req, res) => {
  clearAuthCookie(res);
  return res.status(200).json({
    success: true,
    message: "You have been logged out securely.",
  });
};

// GET /api/auth/me
export const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user.toSafeJSON(),
    capabilities: {
      emailConfigured: isEmailConfigured(),
      cloudinaryConfigured: isCloudinaryConfigured(),
    },
  });
};

// POST /api/auth/forgot-password
export const forgotPassword = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;
    if (sendValidationErrors(req, res)) return;

    const email = String(req.body.email || "").trim().toLowerCase();

    if (!isEmailConfigured()) {
      return res.status(503).json({
        success: false,
        emailConfigured: false,
        emailSent: false,
        message:
          "Password reset email service is not configured yet. Please add SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and EMAIL_FROM to backend/.env to enable email delivery.",
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      // Security: avoid revealing whether an email exists in the system
      return res.status(200).json({
        success: true,
        emailConfigured: true,
        emailSent: true,
        message:
          "If an account exists with that email address, a password reset link has been sent.",
      });
    }

    const rawToken = user.createPasswordResetToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${env.clientUrl}/reset-password/${rawToken}`;

    try {
      await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
      });
    } catch (mailError) {
      user.resetPasswordToken = null;
      user.resetPasswordExpires = null;
      await user.save({ validateBeforeSave: false });

      return res.status(502).json({
        success: false,
        emailConfigured: true,
        emailSent: false,
        message: `Failed to send reset email: ${mailError.message}`,
      });
    }

    return res.status(200).json({
      success: true,
      emailConfigured: true,
      emailSent: true,
      message:
        "If an account exists with that email address, a password reset link has been sent.",
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/auth/reset-password/:token
export const resetPassword = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;
    if (sendValidationErrors(req, res)) return;

    const rawToken = String(req.params.token || "").trim();
    if (!rawToken) {
      return res.status(400).json({
        success: false,
        message: "Password reset token is required.",
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select("+resetPasswordToken +resetPasswordExpires +password");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Reset link is invalid or has expired. Please request a new one.",
      });
    }

    user.password = String(req.body.password || "");
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Your password has been reset successfully. You can now log in.",
    });
  } catch (error) {
    return next(error);
  }
};
