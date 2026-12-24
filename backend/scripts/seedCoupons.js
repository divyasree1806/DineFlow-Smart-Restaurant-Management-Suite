import mongoose from "mongoose";
import { connectDB, disconnectDB } from "../config/db.js";
import Coupon from "../models/Coupon.js";

const oneYearFromNow = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);

const sampleCoupons = [
  {
    code: "WELCOME10",
    description: "10% off on orders above ₹199 (max discount ₹150)",
    discountType: "percentage",
    discountValue: 10,
    minOrderAmount: 199,
    maxDiscountAmount: 150,
    expiryDate: oneYearFromNow,
    usageLimit: 500,
    isActive: true,
  },
  {
    code: "SAVE50",
    description: "Flat ₹50 off on orders above ₹299",
    discountType: "fixed",
    discountValue: 50,
    minOrderAmount: 299,
    maxDiscountAmount: null,
    expiryDate: oneYearFromNow,
    usageLimit: 500,
    isActive: true,
  },
  {
    code: "FEAST20",
    description: "20% off on family orders above ₹600 (max discount ₹250)",
    discountType: "percentage",
    discountValue: 20,
    minOrderAmount: 600,
    maxDiscountAmount: 250,
    expiryDate: oneYearFromNow,
    usageLimit: 250,
    isActive: true,
  },
  {
    code: "EXPIRED10",
    description: "Expired sample coupon for validation testing",
    discountType: "percentage",
    discountValue: 10,
    minOrderAmount: 100,
    maxDiscountAmount: 100,
    expiryDate: yesterday,
    usageLimit: 100,
    isActive: true,
  },
];

const runSeed = async () => {
  const connected = await connectDB();
  if (!connected) {
    console.error("[Seed Coupons] Could not connect to MongoDB.");
    process.exit(1);
  }

  try {
    let inserted = 0;
    let updated = 0;

    for (const coupon of sampleCoupons) {
      const result = await Coupon.updateOne(
        { code: coupon.code },
        { $setOnInsert: { usedCount: 0 }, $set: coupon },
        { upsert: true, runValidators: true }
      );
      if (result.upsertedCount > 0) inserted += 1;
      else if (result.modifiedCount > 0) updated += 1;
    }

    const total = await Coupon.countDocuments();
    console.log(
      `[Seed Coupons] Done: ${inserted} inserted, ${updated} updated, ${total} total coupons.`
    );
  } catch (error) {
    console.error("[Seed Coupons] Error:", error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

runSeed();
