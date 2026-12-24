import mongoose from "mongoose";
import { validationResult } from "express-validator";
import Coupon from "../models/Coupon.js";
import MenuItem from "../models/MenuItem.js";
import { isDbConnected, sendDbUnavailable } from "../config/db.js";
import { roundCurrency } from "../utils/billing.js";

const sendValidationErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
    return true;
  }
  return false;
};

// Recompute item total securely from DB when items are passed
const computeItemTotalFromDb = async (items) => {
  if (!Array.isArray(items) || items.length === 0) return null;
  let total = 0;

  for (const entry of items) {
    const qty = Math.max(0, Math.floor(Number(entry.quantity) || 0));
    if (qty <= 0) continue;

    let dbItem = null;
    if (entry.id && mongoose.Types.ObjectId.isValid(entry.id)) {
      dbItem = await MenuItem.findById(entry.id).lean();
    }
    if (!dbItem && entry.slug) {
      dbItem = await MenuItem.findOne({ slug: String(entry.slug).trim().toLowerCase() }).lean();
    }
    if (!dbItem && entry.name) {
      dbItem = await MenuItem.findOne({ name: String(entry.name).trim() }).lean();
    }
    if (!dbItem) {
      throw new Error(`Menu item "${entry.name || entry.slug || entry.id}" was not found.`);
    }
    total += Number(dbItem.price) * qty;
  }

  return roundCurrency(total);
};

// GET /api/coupons/active
export const getActiveCoupons = async (_req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const coupons = await Coupon.find({
      isActive: true,
      expiryDate: { $gt: new Date() },
    })
      .select("code description discountType discountValue minOrderAmount maxDiscountAmount expiryDate")
      .sort({ minOrderAmount: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: coupons,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/coupons/validate
export const validateCoupon = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    if (sendValidationErrors(req, res)) return;

    const code = String(req.body.code || "").trim().toUpperCase();
    const coupon = await Coupon.findOne({ code });

    if (!coupon) {
      return res.status(404).json({
        success: false,
        valid: false,
        message: `Coupon code "${code}" is invalid.`,
      });
    }

    let itemTotal = 0;
    if (Array.isArray(req.body.items) && req.body.items.length > 0) {
      try {
        itemTotal = await computeItemTotalFromDb(req.body.items);
      } catch (err) {
        return res.status(400).json({
          success: false,
          valid: false,
          message: err.message,
        });
      }
    } else if (req.body.itemTotal !== undefined) {
      itemTotal = roundCurrency(Math.max(0, Number(req.body.itemTotal) || 0));
    }

    const result = coupon.evaluateForAmount(itemTotal);
    if (!result.valid) {
      return res.status(400).json({
        success: false,
        valid: false,
        message: result.message,
      });
    }

    return res.status(200).json({
      success: true,
      valid: true,
      message: result.message,
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        maxDiscountAmount: coupon.maxDiscountAmount,
        discountAmount: result.discountAmount,
        expiryDate: coupon.expiryDate,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// Admin: POST /api/coupons
export const createCoupon = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    if (sendValidationErrors(req, res)) return;

    const code = String(req.body.code).trim().toUpperCase();
    const exists = await Coupon.findOne({ code });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: `Coupon "${code}" already exists.`,
      });
    }

    const created = await Coupon.create({
      code,
      description: String(req.body.description || "").trim(),
      discountType: req.body.discountType,
      discountValue: Number(req.body.discountValue),
      minOrderAmount: Number(req.body.minOrderAmount || 0),
      maxDiscountAmount:
        req.body.maxDiscountAmount !== undefined && req.body.maxDiscountAmount !== null
          ? Number(req.body.maxDiscountAmount)
          : null,
      expiryDate: new Date(req.body.expiryDate),
      usageLimit:
        req.body.usageLimit !== undefined && req.body.usageLimit !== null
          ? Number(req.body.usageLimit)
          : null,
      isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    });

    return res.status(201).json({
      success: true,
      message: "Coupon created successfully.",
      data: created,
    });
  } catch (error) {
    return next(error);
  }
};

// Admin: PUT /api/coupons/:id
export const updateCoupon = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid coupon ID." });
    }

    const updates = {};
    const fields = [
      "description",
      "discountType",
      "discountValue",
      "minOrderAmount",
      "maxDiscountAmount",
      "expiryDate",
      "usageLimit",
      "isActive",
    ];
    for (const f of fields) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }

    const updated = await Coupon.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: "Coupon not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Coupon updated successfully.",
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

// Admin: DELETE /api/coupons/:id
export const deleteCoupon = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid coupon ID." });
    }

    const deleted = await Coupon.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Coupon not found." });
    }

    return res.status(200).json({
      success: true,
      message: `Coupon "${deleted.code}" deleted.`,
    });
  } catch (error) {
    return next(error);
  }
};
