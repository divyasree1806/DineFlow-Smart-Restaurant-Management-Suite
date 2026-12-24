import { Router } from "express";
import { body } from "express-validator";
import {
  cancelOrder,
  createOrder,
  getMyOrders,
  getOrderDetails,
  listAllOrders,
  previewBill,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";
import { ORDER_TYPES, PAYMENT_METHODS } from "../models/Order.js";

const router = Router();

// All order routes require authentication
router.use(authenticate);

// Customer routes
router.post("/preview-bill", previewBill);
router.post(
  "/",
  [
    body("orderType")
      .isIn(ORDER_TYPES)
      .withMessage("Order type must be 'delivery' or 'dine-in'."),
    body("paymentMethod")
      .isIn(PAYMENT_METHODS)
      .withMessage("Invalid payment method."),
    body("customerName")
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage("Customer name is required."),
    body("customerMobile")
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage("Please enter a valid 10-digit Indian mobile number."),
    body("items")
      .isArray({ min: 1 })
      .withMessage("At least one food item is required."),
  ],
  createOrder
);
router.get("/my-orders", getMyOrders);

// Staff / Admin listing (placed before /:idOrNumber)
router.get(
  "/",
  authorize("admin", "waiter", "kitchen", "delivery"),
  listAllOrders
);

router.get("/:idOrNumber", getOrderDetails);
router.patch("/:id/cancel", cancelOrder);
router.patch(
  "/:id/status",
  authorize("admin", "waiter", "kitchen", "delivery"),
  updateOrderStatus
);

export default router;
