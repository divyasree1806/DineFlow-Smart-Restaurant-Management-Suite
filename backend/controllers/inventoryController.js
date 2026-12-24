import mongoose from "mongoose";
import Inventory from "../models/Inventory.js";
import { isDbConnected, sendDbUnavailable } from "../config/db.js";

// GET /api/inventory (Admin / Kitchen)
export const listInventory = async (_req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const items = await Inventory.find({}).sort({ name: 1 }).lean();
    const mapped = items.map((item) => ({
      ...item,
      isLowStock: item.quantity <= item.minStockLevel,
    }));
    const lowStockCount = mapped.filter((i) => i.isLowStock).length;
    return res.status(200).json({
      success: true,
      count: mapped.length,
      lowStockCount,
      data: mapped,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/inventory (Admin)
export const createInventoryItem = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const item = await Inventory.create({
      name: String(req.body.name || "").trim(),
      category: String(req.body.category || "General").trim(),
      quantity: Number(req.body.quantity ?? 0),
      unit: req.body.unit || "kg",
      minStockLevel: Number(req.body.minStockLevel ?? 5),
      supplier: String(req.body.supplier || "").trim(),
      purchasePrice: Number(req.body.purchasePrice ?? 0),
      expiryDate: req.body.expiryDate ? new Date(req.body.expiryDate) : null,
    });
    return res.status(201).json({
      success: true,
      message: `Added "${item.name}" to inventory.`,
      data: item,
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/inventory/:id (Admin)
export const updateInventoryItem = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid inventory ID." });
    }
    const updates = {};
    for (const f of ["name", "category", "unit", "supplier"]) {
      if (req.body[f] !== undefined) updates[f] = String(req.body[f]).trim();
    }
    for (const f of ["quantity", "minStockLevel", "purchasePrice"]) {
      if (req.body[f] !== undefined) updates[f] = Math.max(0, Number(req.body[f]));
    }
    if (req.body.expiryDate !== undefined) {
      updates.expiryDate = req.body.expiryDate ? new Date(req.body.expiryDate) : null;
    }

    const updated = await Inventory.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: "Inventory item not found." });
    }
    return res.status(200).json({
      success: true,
      message: `Updated "${updated.name}".`,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/inventory/:id (Admin)
export const deleteInventoryItem = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid inventory ID." });
    }
    const deleted = await Inventory.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Inventory item not found." });
    }
    return res.status(200).json({
      success: true,
      message: `Deleted "${deleted.name}".`,
    });
  } catch (error) {
    return next(error);
  }
};
