import { Router } from "express";
import { body } from "express-validator";
import rateLimit from "express-rate-limit";
import {
  forgotPassword,
  getMe,
  login,
  logout,
  register,
  resetPassword,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again after 15 minutes.",
  },
});

const strongPasswordRule = (fieldName = "password") =>
  body(fieldName)
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long.")
    .matches(/[a-z]/)
    .withMessage("Password must include at least one lowercase letter.")
    .matches(/[A-Z]/)
    .withMessage("Password must include at least one uppercase letter.")
    .matches(/\d/)
    .withMessage("Password must include at least one number.")
    .matches(/[^A-Za-z0-9]/)
    .withMessage("Password must include at least one special character.");

const registerValidation = [
  body("name")
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage("Full name must be between 2 and 80 characters."),
  body("email")
    .trim()
    .isEmail()
    .withMessage("Please enter a valid email address.")
    .normalizeEmail(),
  body("mobile")
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage("Please enter a valid 10-digit Indian mobile number."),
  strongPasswordRule("password"),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Passwords do not match.");
    }
    return true;
  }),
];

const loginValidation = [
  body("password").notEmpty().withMessage("Password is required."),
];

const forgotValidation = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Please enter a valid registered email address.")
    .normalizeEmail(),
];

const resetValidation = [
  strongPasswordRule("password"),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error("Passwords do not match.");
    }
    return true;
  }),
];

router.post("/register", authLimiter, registerValidation, register);
router.post("/login", authLimiter, loginValidation, login);
router.post("/logout", logout);
router.get("/me", authenticate, getMe);
router.post("/forgot-password", authLimiter, forgotValidation, forgotPassword);
router.post("/reset-password/:token", authLimiter, resetValidation, resetPassword);

export default router;
