import mongoose from "mongoose";
import { roundCurrency } from "../utils/billing.js";

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "Coupon code is required"],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [3, "Coupon code must be at least 3 characters"],
      maxlength: [30, "Coupon code cannot exceed 30 characters"],
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [200, "Description cannot exceed 200 characters"],
    },
    discountType: {
      type: String,
      enum: {
        values: ["percentage", "fixed"],
        message: "Discount type must be 'percentage' or 'fixed'",
      },
      required: [true, "Discount type is required"],
    },
    discountValue: {
      type: Number,
      required: [true, "Discount value is required"],
      min: [1, "Discount value must be at least 1"],
    },
    minOrderAmount: {
      type: Number,
      default: 0,
      min: [0, "Minimum order amount cannot be negative"],
    },
    maxDiscountAmount: {
      type: Number,
      default: null,
      min: [0, "Maximum discount cannot be negative"],
    },
    expiryDate: {
      type: Date,
      required: [true, "Expiry date is required"],
    },
    usageLimit: {
      type: Number,
      default: null,
      min: [1, "Usage limit must be at least 1"],
    },
    usedCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

couponSchema.methods.evaluateForAmount = function (itemTotal) {
  const total = Number(itemTotal) || 0;

  if (!this.isActive) {
    return { valid: false, message: `Coupon "${this.code}" is no longer active.`, discountAmount: 0 };
  }

  if (this.expiryDate && new Date(this.expiryDate).getTime() < Date.now()) {
    return { valid: false, message: `Coupon "${this.code}" has expired.`, discountAmount: 0 };
  }

  if (this.usageLimit !== null && this.usedCount >= this.usageLimit) {
    return {
      valid: false,
      message: `Coupon "${this.code}" has reached its usage limit.`,
      discountAmount: 0,
    };
  }

  if (total < (this.minOrderAmount || 0)) {
    return {
      valid: false,
      message: `Minimum order amount of ₹${this.minOrderAmount} is required for "${this.code}".`,
      discountAmount: 0,
    };
  }

  let discount = 0;
  if (this.discountType === "percentage") {
    discount = (total * this.discountValue) / 100;
    if (this.maxDiscountAmount !== null && this.maxDiscountAmount > 0) {
      discount = Math.min(discount, this.maxDiscountAmount);
    }
  } else {
    discount = this.discountValue;
  }

  discount = roundCurrency(Math.min(total, Math.max(0, discount)));

  return {
    valid: true,
    message: `Coupon "${this.code}" applied! You save ₹${discount}.`,
    discountAmount: discount,
  };
};

const Coupon = mongoose.model("Coupon", couponSchema);

export default Coupon;
