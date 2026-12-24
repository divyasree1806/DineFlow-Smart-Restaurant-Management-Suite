import mongoose from "mongoose";

/**
 * Payment record.
 * SECURITY: NEVER stores card numbers, CVV, expiry dates, UPI PINs, or secrets.
 */
const paymentSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    orderNumber: {
      type: String,
      required: true,
      trim: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ["razorpay", "cod", "cash_at_restaurant"],
      required: true,
    },
    paymentSubMethod: {
      type: String,
      trim: true,
      default: "", // e.g., "upi", "card", "netbanking", "wallet" (never card numbers!)
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "INR",
    },
    status: {
      type: String,
      enum: ["created", "pending", "paid", "failed", "cancelled", "refunded"],
      default: "pending",
      index: true,
    },
    razorpayOrderId: {
      type: String,
      default: null,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      default: null,
      trim: true,
    },
    signatureVerified: {
      type: Boolean,
      default: false,
    },
    transactionRef: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    failureReason: {
      type: String,
      trim: true,
      default: "",
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index(
  { razorpayOrderId: 1 },
  {
    unique: true,
    partialFilterExpression: { razorpayOrderId: { $type: "string", $ne: "" } },
  }
);

paymentSchema.index(
  { razorpayPaymentId: 1 },
  {
    unique: true,
    partialFilterExpression: { razorpayPaymentId: { $type: "string", $ne: "" } },
  }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;
