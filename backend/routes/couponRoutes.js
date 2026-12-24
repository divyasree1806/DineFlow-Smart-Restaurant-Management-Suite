import { Router } from "express";
import { body } from "express-validator";
import {
  createCoupon,
  deleteCoupon,
  getActiveCoupons,
  updateCoupon,
  validateCoupon,
} from "../controllers/couponController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

// Public routes
router.get("/active", getActiveCoupons);
router.post(
  "/validate",
  [body("code").trim().notEmpty().withMessage("Coupon code is required.")],
  validateCoupon
);

// Admin routes
router.post(
  "/",
  authenticate,
  authorize("admin"),
  [
    body("code").trim().isLength({ min: 3, max: 30 }).withMessage("Code must be 3–30 chars."),
    body("discountType")
      .isIn(["percentage", "fixed"])
      .withMessage("discountType must be 'percentage' or 'fixed'."),
    body("discountValue").isFloat({ min: 1 }).withMessage("discountValue must be >= 1."),
    body("expiryDate").isISO8601().withMessage("Valid expiryDate is required."),
  ],
  createCoupon
);
router.put("/:id", authenticate, authorize("admin"), updateCoupon);
router.delete("/:id", authenticate, authorize("admin"), deleteCoupon);

export default router;
