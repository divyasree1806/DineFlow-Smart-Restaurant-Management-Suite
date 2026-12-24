import mongoose from "mongoose";
import KitchenOrder, { KOT_STATUSES } from "../models/KitchenOrder.js";
import Order from "../models/Order.js";
import { isDbConnected, sendDbUnavailable } from "../config/db.js";
import { safeEmit } from "../sockets/index.js";

// GET /api/kot (Kitchen / Waiter / Admin)
export const listKots = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const filter = {};
    if (req.query.status && KOT_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.priority === "urgent") {
      filter.priority = "urgent";
    }
    const data = await KitchenOrder.find(filter)
      .sort({ priority: -1, createdAt: 1 })
      .lean();
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/kot/:id/status (Kitchen / Admin)
export const updateKotStatus = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    const { status, priority } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid KOT ID." });
    }

    const kot = await KitchenOrder.findById(id);
    if (!kot) {
      return res.status(404).json({ success: false, message: "KOT not found." });
    }

    if (priority && ["normal", "urgent"].includes(priority)) {
      kot.priority = priority;
    }

    if (status) {
      if (!KOT_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Status must be one of: ${KOT_STATUSES.join(", ")}`,
        });
      }
      kot.status = status;
      kot.preparedBy = req.user._id;
    }

    await kot.save();

    // Automatically synchronize parent Order status for customers & waiters
    if (status && ["Preparing", "Ready", "Completed"].includes(status)) {
      const order = await Order.findById(kot.order);
      if (order && order.status !== "Cancelled") {
        // Only auto-mark Completed on dine-in; delivery waits for delivery staff unless admin completes
        const nextOrderStatus =
          status === "Completed" && order.orderType === "delivery" ? "Ready" : status;
        order.status = nextOrderStatus;
        order.statusHistory.push({
          status: nextOrderStatus,
          note: `Kitchen updated KOT ${kot.kotNumber} to ${status}.`,
        });
        await order.save();

        safeEmit(`order:${order._id}`, "order:updated", {
          orderId: order._id,
          orderNumber: order.orderNumber,
          status: order.status,
        });
        safeEmit("role:waiter", "order:updated", order);
        safeEmit("role:delivery", "order:updated", order);
        safeEmit("role:admin", "order:updated", order);
      }
    }

    safeEmit("role:kitchen", "kot:updated", kot);

    return res.status(200).json({
      success: true,
      message: `KOT ${kot.kotNumber} updated to "${kot.status}".`,
      data: kot,
    });
  } catch (error) {
    return next(error);
  }
};
