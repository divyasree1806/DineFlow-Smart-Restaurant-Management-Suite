import { Router } from "express";
import { body } from "express-validator";
import multer from "multer";
import { ADDRESS_TYPES } from "../models/User.js";
import {
  addAddress,
  changePassword,
  deleteAddress,
  getAddresses,
  getProfile,
  listAllUsers,
  setDefaultAddress,
  updateAddress,
  updateProfile,
  updateUserRole,
  uploadAvatar,
} from "../controllers/userController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      const err = new Error("Only image files (JPG, PNG, WebP) are allowed.");
      err.statusCode = 400;
      cb(err, false);
    }
  },
});

const profileValidation = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage("Full name must be between 2 and 80 characters."),
  body("mobile")
    .optional()
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage("Please enter a valid 10-digit Indian mobile number."),
  body("avatar")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Avatar URL is too long."),
];

const changePasswordValidation = [
  body("currentPassword").notEmpty().withMessage("Current password is required."),
  body("newPassword")
    .isLength({ min: 8 })
    .withMessage("New password must be at least 8 characters long.")
    .matches(/[a-z]/)
    .withMessage("New password must include a lowercase letter.")
    .matches(/[A-Z]/)
    .withMessage("New password must include an uppercase letter.")
    .matches(/\d/)
    .withMessage("New password must include a number.")
    .matches(/[^A-Za-z0-9]/)
    .withMessage("New password must include a special character."),
  body("confirmNewPassword").custom((value, { req }) => {
    if (value !== req.body.newPassword) {
      throw new Error("New passwords do not match.");
    }
    return true;
  }),
];

const addressValidation = [
  body("fullName")
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage("Full name must be between 2 and 80 characters."),
  body("mobile")
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage("Please enter a valid 10-digit Indian mobile number."),
  body("houseNo").trim().notEmpty().withMessage("House / Flat number is required."),
  body("street").trim().notEmpty().withMessage("Street / Area is required."),
  body("city").trim().notEmpty().withMessage("Village / City is required."),
  body("district").trim().notEmpty().withMessage("District is required."),
  body("state").trim().notEmpty().withMessage("State is required."),
  body("pinCode")
    .trim()
    .matches(/^\d{6}$/)
    .withMessage("Please enter a valid 6-digit PIN code."),
  body("addressType")
    .optional()
    .isIn(ADDRESS_TYPES)
    .withMessage(`Address type must be one of: ${ADDRESS_TYPES.join(", ")}`),
];

// All user routes require authentication
router.use(authenticate);

// Profile & Security
router.get("/profile", getProfile);
router.put("/profile", profileValidation, updateProfile);
router.put("/change-password", changePasswordValidation, changePassword);
router.post("/avatar", avatarUpload.single("avatar"), uploadAvatar);

// Saved Delivery Addresses
router.get("/addresses", getAddresses);
router.post("/addresses", addressValidation, addAddress);
router.put("/addresses/:addressId", addressValidation, updateAddress);
router.delete("/addresses/:addressId", deleteAddress);
router.patch("/addresses/:addressId/default", setDefaultAddress);

// Admin-only Role Management
router.get("/admin/all", authorize("admin"), listAllUsers);
router.patch("/admin/:userId/role", authorize("admin"), updateUserRole);

export default router;
