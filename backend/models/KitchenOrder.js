import mongoose from "mongoose";

export const KOT_STATUSES = ["Pending", "Preparing", "Ready", "Completed"];

const kotItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    specialInstructions: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const kitchenOrderSchema = new mongoose.Schema(
  {
    kotNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
      index: true,
    },
    orderNumber: {
      type: String,
      required: true,
      trim: true,
    },
    orderType: {
      type: String,
      enum: ["delivery", "dine-in"],
      required: true,
    },
    tableNumber: {
      type: String,
      trim: true,
      default: "",
    },
    items: {
      type: [kotItemSchema],
      required: true,
    },
    specialInstructions: {
      type: String,
      trim: true,
      default: "",
    },
    priority: {
      type: String,
      enum: ["normal", "urgent"],
      default: "normal",
      index: true,
    },
    status: {
      type: String,
      enum: KOT_STATUSES,
      default: "Pending",
      index: true,
    },
    preparedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const KitchenOrder = mongoose.model("KitchenOrder", kitchenOrderSchema);

export default KitchenOrder;
