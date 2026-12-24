import crypto from "node:crypto";
import mongoose from "mongoose";
import QRCode from "qrcode";
import Table, { TABLE_STATUSES } from "../models/Table.js";
import { env } from "../config/env.js";
import { isDbConnected, sendDbUnavailable } from "../config/db.js";

// GET /api/tables (public or staff: returns active tables)
export const listTables = async (_req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const tables = await Table.find({ isActive: true })
      .populate("assignedWaiter", "name email mobile")
      .sort({ tableNumber: 1 })
      .lean();
    return res.status(200).json({ success: true, count: tables.length, data: tables });
  } catch (error) {
    return next(error);
  }
};

// GET /api/tables/qr/verify/:token (verify scanned QR token securely)
export const verifyTableQr = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const token = String(req.params.token || "").trim();
    const table = await Table.findOne({ qrToken: token, isActive: true })
      .select("tableNumber capacity location status qrToken")
      .lean();

    if (!table) {
      return res.status(404).json({
        success: false,
        message: "Invalid or expired table QR code.",
      });
    }

    return res.status(200).json({ success: true, table });
  } catch (error) {
    return next(error);
  }
};

// GET /api/tables/:id/qr (Admin: generate QR data URL for a table)
export const generateTableQr = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid table ID." });
    }
    const table = await Table.findById(id);
    if (!table) {
      return res.status(404).json({ success: false, message: "Table not found." });
    }
    if (!table.qrToken) {
      table.qrToken = crypto.randomBytes(12).toString("hex");
      await table.save();
    }

    const qrUrl = `${env.clientUrl}/menu?table=${encodeURIComponent(
      table.tableNumber
    )}&token=${encodeURIComponent(table.qrToken)}`;
    const qrDataUrl = await QRCode.toDataURL(qrUrl, {
      width: 360,
      margin: 2,
      color: { dark: "#0D0D0F", light: "#FDFBF7" },
    });

    return res.status(200).json({
      success: true,
      tableNumber: table.tableNumber,
      qrUrl,
      qrDataUrl,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/tables (Admin)
export const createTable = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const tableNumber = String(req.body.tableNumber || "").trim().toUpperCase();
    const capacity = Number(req.body.capacity);
    const location = String(req.body.location || "Main Hall").trim();

    if (!tableNumber || !Number.isFinite(capacity) || capacity < 1) {
      return res.status(400).json({
        success: false,
        message: "Valid tableNumber and capacity (>= 1) are required.",
      });
    }

    const existing = await Table.findOne({ tableNumber });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Table "${tableNumber}" already exists.`,
      });
    }

    const table = await Table.create({ tableNumber, capacity, location });
    return res.status(201).json({
      success: true,
      message: `Table ${tableNumber} created.`,
      data: table,
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/tables/:id (Waiter / Admin)
export const updateTable = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid table ID." });
    }

    const updates = {};
    if (req.body.status) {
      if (!TABLE_STATUSES.includes(req.body.status)) {
        return res.status(400).json({ success: false, message: "Invalid table status." });
      }
      updates.status = req.body.status;
    }
    if (req.user.role === "admin") {
      if (req.body.capacity !== undefined) updates.capacity = Number(req.body.capacity);
      if (req.body.location !== undefined) updates.location = String(req.body.location).trim();
      if (req.body.assignedWaiter !== undefined) {
        updates.assignedWaiter = req.body.assignedWaiter || null;
      }
    }

    const updated = await Table.findByIdAndUpdate(id, updates, { new: true, runValidators: true })
      .populate("assignedWaiter", "name email mobile")
      .lean();

    if (!updated) {
      return res.status(404).json({ success: false, message: "Table not found." });
    }

    return res.status(200).json({
      success: true,
      message: `Table ${updated.tableNumber} updated.`,
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/tables/:id (Admin)
export const deleteTable = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid table ID." });
    }
    const deleted = await Table.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Table not found." });
    }
    return res.status(200).json({
      success: true,
      message: `Table ${deleted.tableNumber} deleted.`,
    });
  } catch (error) {
    return next(error);
  }
};
