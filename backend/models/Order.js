import mongoose from "mongoose";

export const ORDER_TYPES = ["delivery", "dine-in"];
export const ORDER_STATUSES = [
  "Placed",
  "Confirmed",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
];
export const PAYMENT_METHODS = ["razorpay", "cod", "cash_at_restaurant"];
export const PAYMENT_STATUSES = ["pending", "paid", "failed", "cancelled", "refunded"];

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MenuItem",
      default: null,
    },
    slug: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, trim: true, default: "" },
    image: { type: String, trim: true, default: "" },
    foodType: { type: String, enum: ["veg", "non-veg"], default: "veg" },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, max: 99 },
    lineTotal: { type: Number, required: true, min: 0 },
    specialInstructions: { type: String, trim: true, maxlength: 200, default: "" },
  },
  { _id: false }
);

const deliveryAddressSnapshotSchema = new mongoose.Schema(
  {
    fullName: { type: String, trim: true, default: "" },
    mobile: { type: String, trim: true, default: "" },
    houseNo: { type: String, trim: true, default: "" },
    street: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    district: { type: String, trim: true, default: "" },
    state: { type: String, trim: true, default: "" },
    pinCode: { type: String, trim: true, default: "" },
    addressType: { type: String, trim: true, default: "Home" },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: { type: String, trim: true, default: "" },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: null,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    customerInfo: {
      name: { type: String, required: true, trim: true },
      email: { type: String, trim: true, default: "" },
      mobile: { type: String, required: true, trim: true },
    },
    orderType: {
      type: String,
      enum: ORDER_TYPES,
      required: true,
    },
    tableNumber: {
      type: String,
      trim: true,
      maxlength: 20,
      default: "",
    },
    deliveryAddress: {
      type: deliveryAddressSnapshotSchema,
      default: null,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Order must contain at least one item.",
      },
    },
    specialInstructions: {
      type: String,
      trim: true,
      maxlength: 400,
      default: "",
    },
    billing: {
      itemTotal: { type: Number, required: true, min: 0 },
      discountAmount: { type: Number, default: 0, min: 0 },
      couponCode: { type: String, default: null },
      subtotal: { type: Number, required: true, min: 0 },
      gstPercent: { type: Number, required: true, min: 0 },
      gstAmount: { type: Number, required: true, min: 0 },
      serviceChargePercent: { type: Number, default: 0, min: 0 },
      serviceCharge: { type: Number, default: 0, min: 0 },
      deliveryCharge: { type: Number, default: 0, min: 0 },
      finalTotal: { type: Number, required: true, min: 0 },
      currency: { type: String, default: "INR" },
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "pending",
      index: true,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "Placed",
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    assignedWaiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignedDeliveryStaff: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    deliveryStatus: {
      type: String,
      enum: ["Unassigned", "Assigned", "Picked Up", "Out for Delivery", "Delivered"],
      default: "Unassigned",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate orders caused by repeated checkout submissions
orderSchema.index(
  { customer: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: "string", $ne: "" } },
  }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
