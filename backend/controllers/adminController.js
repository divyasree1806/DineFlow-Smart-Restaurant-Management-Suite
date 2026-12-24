import mongoose from "mongoose";
import User, { USER_ROLES } from "../models/User.js";
import Order from "../models/Order.js";
import Table from "../models/Table.js";
import Reservation from "../models/Reservation.js";
import Inventory from "../models/Inventory.js";
import Payment from "../models/Payment.js";
import { isDbConnected, sendDbUnavailable } from "../config/db.js";
import { safeEmit } from "../sockets/index.js";

// GET /api/admin/overview (Admin)
export const getAdminOverview = async (_req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const [
      totalCustomers,
      totalStaff,
      totalOrders,
      pendingOrders,
      completedOrders,
      deliveryOrders,
      totalReservations,
      pendingReservations,
      availableTables,
      occupiedTables,
      lowStockItems,
      revenueAgg,
      dailySales,
      byOrderType,
      byPaymentMethod,
    ] = await Promise.all([
      User.countDocuments({ role: "customer" }),
      User.countDocuments({ role: { $in: ["admin", "waiter", "kitchen", "delivery"] } }),
      Order.countDocuments({}),
      Order.countDocuments({ status: { $in: ["Placed", "Confirmed", "Preparing"] } }),
      Order.countDocuments({ status: "Completed" }),
      Order.countDocuments({ orderType: "delivery" }),
      Reservation.countDocuments({}),
      Reservation.countDocuments({ status: "Pending" }),
      Table.countDocuments({ status: "available", isActive: true }),
      Table.countDocuments({ status: "occupied", isActive: true }),
      Inventory.find({}).then((items) => items.filter((i) => i.quantity <= i.minStockLevel).length),
      Order.aggregate([
        { $match: { status: { $ne: "Cancelled" } } },
        { $group: { _id: null, totalRevenue: { $sum: "$billing.finalTotal" } } },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: "Cancelled" } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            revenue: { $sum: "$billing.finalTotal" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 14 },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: "Cancelled" } } },
        { $group: { _id: "$orderType", count: { $sum: 1 }, revenue: { $sum: "$billing.finalTotal" } } },
      ]),
      Payment.aggregate([
        { $group: { _id: "$paymentMethod", count: { $sum: 1 }, amount: { $sum: "$amount" } } },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      kpis: {
        totalCustomers,
        totalStaff,
        totalOrders,
        pendingOrders,
        completedOrders,
        deliveryOrders,
        totalReservations,
        pendingReservations,
        availableTables,
        occupiedTables,
        lowStockCount: lowStockItems,
        totalRevenue: Math.round((revenueAgg[0]?.totalRevenue || 0) * 100) / 100,
      },
      charts: {
        dailySales: dailySales.map((d) => ({
          date: d._id,
          revenue: Math.round(d.revenue * 100) / 100,
          orders: d.orders,
        })),
        byOrderType,
        byPaymentMethod,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/admin/staff (ONLY Admin can create staff or admin accounts)
export const createStaffAccount = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const mobile = String(req.body.mobile || "").trim();
    const password = String(req.body.password || "");
    const role = String(req.body.role || "").trim();

    if (name.length < 2) {
      return res.status(400).json({ success: false, message: "Full name is required." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return res.status(400).json({ success: false, message: "Valid email is required." });
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return res.status(400).json({
        success: false,
        message: "Valid 10-digit Indian mobile number is required.",
      });
    }
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters.",
      });
    }
    if (!USER_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Role must be one of: ${USER_ROLES.join(", ")}`,
      });
    }

    const exists = await User.findOne({ $or: [{ email }, { mobile }] });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: "A user with this email or mobile number already exists.",
      });
    }

    const staff = await User.create({ name, email, mobile, password, role });
    return res.status(201).json({
      success: true,
      message: `${role.toUpperCase()} account created for ${staff.name}.`,
      user: staff.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/admin/reports/orders.csv (Admin: export orders report CSV)
export const exportOrdersCsv = async (_req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const orders = await Order.find({}).sort({ createdAt: -1 }).lean();

    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = [
      "OrderNumber",
      "Date",
      "Customer",
      "Mobile",
      "OrderType",
      "Table",
      "Status",
      "PaymentMethod",
      "PaymentStatus",
      "ItemTotal",
      "Discount",
      "GST",
      "DeliveryCharge",
      "FinalTotal",
    ].join(",");

    const rows = orders.map((o) =>
      [
        esc(o.orderNumber),
        esc(new Date(o.createdAt).toISOString()),
        esc(o.customerInfo?.name),
        esc(o.customerInfo?.mobile),
        esc(o.orderType),
        esc(o.tableNumber),
        esc(o.status),
        esc(o.paymentMethod),
        esc(o.paymentStatus),
        o.billing?.itemTotal ?? 0,
        o.billing?.discountAmount ?? 0,
        o.billing?.gstAmount ?? 0,
        o.billing?.deliveryCharge ?? 0,
        o.billing?.finalTotal ?? 0,
      ].join(",")
    );

    const csv = [header, ...rows].join("\n");
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="dineflow-orders-report.csv"');
    return res.status(200).send(csv);
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/admin/orders/:id/assign-delivery (Admin)
export const assignDeliveryStaff = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    const { staffId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(staffId)) {
      return res.status(400).json({ success: false, message: "Invalid order or staff ID." });
    }

    const staff = await User.findOne({ _id: staffId, role: "delivery" });
    if (!staff) {
      return res.status(404).json({ success: false, message: "Delivery staff member not found." });
    }

    const order = await Order.findByIdAndUpdate(
      id,
      {
        assignedDeliveryStaff: staff._id,
        deliveryStatus: "Assigned",
      },
      { new: true }
    );
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    safeEmit("role:delivery", "delivery:assigned", order);
    return res.status(200).json({
      success: true,
      message: `Assigned ${staff.name} to order ${order.orderNumber}.`,
      order,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/admin/delivery/orders (Delivery staff sees assigned or unassigned delivery orders; Admin sees all)
export const getDeliveryOrders = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const filter = { orderType: "delivery", status: { $ne: "Cancelled" } };
    if (req.user.role === "delivery") {
      filter.$or = [
        { assignedDeliveryStaff: req.user._id },
        { assignedDeliveryStaff: null },
      ];
    }
    const orders = await Order.find(filter)
      .populate("assignedDeliveryStaff", "name mobile")
      .sort({ createdAt: -1 })
      .lean();
    return res.status(200).json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/admin/delivery/:id/status (Delivery staff / Admin)
export const updateDeliveryStatus = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    const { deliveryStatus } = req.body;
    const allowed = ["Assigned", "Picked Up", "Out for Delivery", "Delivered"];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID." });
    }
    if (!allowed.includes(deliveryStatus)) {
      return res.status(400).json({
        success: false,
        message: `deliveryStatus must be one of: ${allowed.join(", ")}`,
      });
    }

    const order = await Order.findById(id);
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });

    if (req.user.role === "delivery") {
      if (
        order.assignedDeliveryStaff &&
        String(order.assignedDeliveryStaff) !== String(req.user._id)
      ) {
        return res.status(403).json({
          success: false,
          message: "This delivery is assigned to another staff member.",
        });
      }
      if (!order.assignedDeliveryStaff) {
        order.assignedDeliveryStaff = req.user._id;
      }
    }

    order.deliveryStatus = deliveryStatus;
    if (deliveryStatus === "Delivered") {
      order.status = "Completed";
      if (order.paymentStatus === "pending") {
        order.paymentStatus = "paid";
        await Payment.updateOne(
          { order: order._id, status: "pending" },
          { $set: { status: "paid", paidAt: new Date() } }
        );
      }
      order.statusHistory.push({ status: "Completed", note: "Delivered to customer." });
    }
    await order.save();

    safeEmit(`order:${order._id}`, "order:updated", {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: order.status,
      deliveryStatus: order.deliveryStatus,
    });
    safeEmit("role:admin", "order:updated", order);

    return res.status(200).json({
      success: true,
      message: `Delivery status updated to "${deliveryStatus}".`,
      order,
    });
  } catch (error) {
    return next(error);
  }
};
