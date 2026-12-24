import { Router } from "express";
import {
  createRazorpayOrder,
  getOrderPayments,
  getPaymentConfig,
  recordPaymentFailure,
  verifyRazorpayPayment,
} from "../controllers/paymentController.js";
import { authenticate } from "../middleware/authMiddleware.js";

const router = Router();

// Public safe config (never exposes secret keys)
router.get("/config", getPaymentConfig);

// Protected payment endpoints
router.post("/razorpay/create-order", authenticate, createRazorpayOrder);
router.post("/razorpay/verify", authenticate, verifyRazorpayPayment);
router.post("/razorpay/failure", authenticate, recordPaymentFailure);
router.get("/order/:orderId", authenticate, getOrderPayments);

export default router;
