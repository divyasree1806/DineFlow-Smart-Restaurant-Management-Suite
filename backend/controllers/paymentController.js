import crypto from "node:crypto";
import mongoose from "mongoose";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import { env } from "../config/env.js";
import { isDbConnected, sendDbUnavailable } from "../config/db.js";
import { getRazorpayInstance, isRazorpayConfigured } from "../config/razorpay.js";

// GET /api/payments/config
// SECURITY: Never exposes RAZORPAY_KEY_SECRET to frontend!
export const getPaymentConfig = (_req, res) => {
  const configured = isRazorpayConfigured();
  return res.status(200).json({
    success: true,
    razorpayConfigured: configured,
    // Public Key ID only (safe for Razorpay Checkout SDK)
    keyId: configured ? env.razorpayKeyId : null,
    mode: configured && env.razorpayKeyId.startsWith("rzp_live_") ? "live" : "test",
    supportedMethods: {
      razorpay: ["upi", "gpay", "phonepe", "card", "netbanking"],
      cash: ["cod", "cash_at_restaurant"],
    },
  });
};

// POST /api/payments/razorpay/create-order
export const createRazorpayOrder = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        razorpayConfigured: false,
        message:
          "Razorpay test credentials are not configured in backend/.env. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET (Test Mode) to enable online payments.",
      });
    }

    const { orderId } = req.body;
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: "Valid orderId is required." });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    if (String(order.customer) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You cannot pay for another customer's order.",
      });
    }

    if (order.paymentStatus === "paid") {
      return res.status(400).json({
        success: false,
        message: "This order has already been paid.",
      });
    }

    const razorpay = getRazorpayInstance();
    const amountInPaise = Math.round(Number(order.billing.finalTotal) * 100);

    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: "INR",
      receipt: order.orderNumber,
      notes: {
        orderId: String(order._id),
        orderNumber: order.orderNumber,
        customerId: String(req.user._id),
      },
    });

    const payment = await Payment.create({
      order: order._id,
      orderNumber: order.orderNumber,
      customer: req.user._id,
      paymentMethod: "razorpay",
      amount: order.billing.finalTotal,
      currency: "INR",
      status: "created",
      razorpayOrderId: rzpOrder.id,
      transactionRef: `RZP-${rzpOrder.id}`,
    });

    return res.status(201).json({
      success: true,
      keyId: env.razorpayKeyId,
      razorpayOrder: {
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        receipt: rzpOrder.receipt,
      },
      paymentId: payment._id,
      orderNumber: order.orderNumber,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/payments/razorpay/verify
export const verifyRazorpayPayment = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        razorpayConfigured: false,
        message: "Razorpay credentials are not configured on the server.",
      });
    }

    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      paymentSubMethod = "",
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Incomplete Razorpay payment verification payload.",
      });
    }

    // Verify HMAC-SHA256 signature on backend using timingSafeEqual
    const expectedSignature = crypto
      .createHmac("sha256", env.razorpayKeySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const sigBuffer = Buffer.from(String(razorpay_signature), "utf8");
    const expectedBuffer = Buffer.from(expectedSignature, "utf8");

    const isSignatureValid =
      sigBuffer.length === expectedBuffer.length &&
      crypto.timingSafeEqual(sigBuffer, expectedBuffer);

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Matching payment record not found.",
      });
    }

    if (String(payment.customer) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Payment does not belong to your account.",
      });
    }

    if (!isSignatureValid) {
      payment.status = "failed";
      payment.failureReason = "Razorpay signature verification failed.";
      await payment.save();

      await Order.updateOne(
        { _id: payment.order },
        { $set: { paymentStatus: "failed" } }
      );

      return res.status(400).json({
        success: false,
        verified: false,
        message: "Payment verification failed: invalid signature.",
      });
    }

    // Mark payment & order as PAID and CONFIRMED
    payment.status = "paid";
    payment.razorpayPaymentId = razorpay_payment_id;
    payment.signatureVerified = true;
    payment.transactionRef = razorpay_payment_id;
    payment.paymentSubMethod = String(paymentSubMethod || "online").slice(0, 40);
    payment.paidAt = new Date();
    payment.failureReason = "";
    await payment.save();

    const order = await Order.findById(orderId || payment.order);
    if (order) {
      order.paymentStatus = "paid";
      if (order.status === "Placed") {
        order.status = "Confirmed";
        order.statusHistory.push({
          status: "Confirmed",
          note: `Online payment verified (${razorpay_payment_id}).`,
        });
      }
      await order.save();
    }

    return res.status(200).json({
      success: true,
      verified: true,
      message: "Payment verified successfully!",
      payment,
      order,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/payments/razorpay/failure
export const recordPaymentFailure = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const { orderId, razorpay_order_id, reason = "Payment failed or cancelled by user." } =
      req.body;

    const status = String(reason).toLowerCase().includes("cancel")
      ? "cancelled"
      : "failed";

    if (razorpay_order_id) {
      const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
      if (payment && String(payment.customer) === String(req.user._id)) {
        payment.status = status;
        payment.failureReason = String(reason).slice(0, 300);
        await payment.save();
      }
    }

    if (orderId && mongoose.Types.ObjectId.isValid(orderId)) {
      const order = await Order.findById(orderId);
      if (
        order &&
        String(order.customer) === String(req.user._id) &&
        order.paymentStatus !== "paid"
      ) {
        order.paymentStatus = status;
        await order.save();
      }
    }

    return res.status(200).json({
      success: true,
      status,
      message:
        status === "cancelled"
          ? "Payment was cancelled. You can retry anytime from My Orders."
          : "Payment failed. No amount has been confirmed. You can retry anytime.",
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/payments/order/:orderId
export const getOrderPayments = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const { orderId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, message: "Invalid orderId." });
    }

    const order = await Order.findById(orderId).lean();
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const isAdmin = req.user.role === "admin";
    if (!isAdmin && String(order.customer) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    const payments = await Payment.find({ order: order._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: payments,
    });
  } catch (error) {
    return next(error);
  }
};
