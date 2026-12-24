import crypto from "node:crypto";
import mongoose from "mongoose";
import { validationResult } from "express-validator";
import Order, { ORDER_STATUSES, ORDER_TYPES, PAYMENT_METHODS } from "../models/Order.js";
import Payment from "../models/Payment.js";
import KitchenOrder from "../models/KitchenOrder.js";
import MenuItem from "../models/MenuItem.js";
import Coupon from "../models/Coupon.js";
import { isDbConnected, sendDbUnavailable } from "../config/db.js";
import { calculateServerBill, roundCurrency } from "../utils/billing.js";
import { safeEmit } from "../sockets/index.js";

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

const generateOrderNumber = () => {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
    2,
    "0"
  )}${String(now.getDate()).padStart(2, "0")}`;
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `DF-${datePart}-${randPart}`;
};

const generateTransactionRef = (prefix = "TXN") =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;

/**
 * Resolves cart items strictly against live MongoDB MenuItem prices & availability.
 * NEVER trusts prices or lineTotals supplied by the client.
 */
const resolveVerifiedItems = async (rawItems) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error("Your cart is empty. Please add at least one item.");
  }

  const verifiedItems = [];

  for (const entry of rawItems) {
    const qty = Math.floor(Number(entry.quantity) || 0);
    if (qty < 1 || qty > 99) {
      throw new Error("Item quantity must be between 1 and 99.");
    }

    let dbItem = null;
    if (entry.id && mongoose.Types.ObjectId.isValid(entry.id)) {
      dbItem = await MenuItem.findById(entry.id).lean();
    }
    if (!dbItem && entry.slug) {
      dbItem = await MenuItem.findOne({
        slug: String(entry.slug).trim().toLowerCase(),
      }).lean();
    }
    if (!dbItem && entry.name) {
      dbItem = await MenuItem.findOne({ name: String(entry.name).trim() }).lean();
    }

    if (!dbItem) {
      throw new Error(
        `Menu item "${entry.name || entry.slug || entry.id}" could not be found in the live menu.`
      );
    }

    if (dbItem.availability === false) {
      throw new Error(`"${dbItem.name}" is currently unavailable and cannot be ordered.`);
    }

    const price = Number(dbItem.price);
    verifiedItems.push({
      menuItem: dbItem._id,
      slug: dbItem.slug,
      name: dbItem.name,
      category: dbItem.category,
      image: dbItem.image,
      foodType: dbItem.foodType || "veg",
      price,
      quantity: qty,
      lineTotal: roundCurrency(price * qty),
      specialInstructions: String(entry.specialInstructions || "").trim().slice(0, 200),
    });
  }

  return verifiedItems;
};

// POST /api/orders/preview-bill
export const previewBill = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const orderType = ORDER_TYPES.includes(req.body.orderType)
      ? req.body.orderType
      : "delivery";

    let verifiedItems;
    try {
      verifiedItems = await resolveVerifiedItems(req.body.items);
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    const itemTotal = roundCurrency(
      verifiedItems.reduce((sum, item) => sum + item.lineTotal, 0)
    );

    let appliedCoupon = null;
    let couponMessage = null;
    let discountAmount = 0;

    const code = String(req.body.couponCode || "").trim().toUpperCase();
    if (code) {
      const coupon = await Coupon.findOne({ code });
      if (!coupon) {
        couponMessage = `Coupon code "${code}" is invalid.`;
      } else {
        const evalRes = coupon.evaluateForAmount(itemTotal);
        if (evalRes.valid) {
          discountAmount = evalRes.discountAmount;
          appliedCoupon = {
            code: coupon.code,
            description: coupon.description,
            discountType: coupon.discountType,
            discountValue: coupon.discountValue,
            discountAmount,
          };
          couponMessage = evalRes.message;
        } else {
          couponMessage = evalRes.message;
        }
      }
    }

    const bill = calculateServerBill({
      verifiedItems,
      orderType,
      discountAmount,
      couponCode: appliedCoupon?.code || null,
    });

    return res.status(200).json({
      success: true,
      bill,
      coupon: appliedCoupon,
      couponMessage,
      verifiedItems,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/orders
export const createOrder = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    if (sendValidationErrors(req, res)) return;

    const {
      orderType,
      paymentMethod,
      customerName,
      customerMobile,
      tableNumber = "",
      deliveryAddress = null,
      specialInstructions = "",
      couponCode = "",
      idempotencyKey = "",
    } = req.body;

    // 1. Idempotency guard against accidental duplicate checkout submissions
    const safeKey = String(idempotencyKey || "").trim();
    if (safeKey) {
      const duplicate = await Order.findOne({
        customer: req.user._id,
        idempotencyKey: safeKey,
      }).lean();

      if (duplicate) {
        const payments = await Payment.find({ order: duplicate._id })
          .sort({ createdAt: -1 })
          .lean();
        return res.status(200).json({
          success: true,
          duplicatePrevented: true,
          message: "Order already placed.",
          order: duplicate,
          payments,
        });
      }
    }

    // 2. Validate orderType <-> paymentMethod compatibility
    if (!ORDER_TYPES.includes(orderType)) {
      return res.status(400).json({
        success: false,
        message: "Order type must be 'delivery' or 'dine-in'.",
      });
    }
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method.",
      });
    }
    if (orderType === "delivery" && paymentMethod === "cash_at_restaurant") {
      return res.status(400).json({
        success: false,
        message: "Cash at restaurant is available only for Dine-In orders.",
      });
    }
    if (orderType === "dine-in" && paymentMethod === "cod") {
      return res.status(400).json({
        success: false,
        message: "Cash on Delivery is available only for Home Delivery orders.",
      });
    }

    // 3. Validate delivery address OR dine-in table number
    let sanitizedAddress = null;
    if (orderType === "delivery") {
      if (!deliveryAddress || typeof deliveryAddress !== "object") {
        return res.status(400).json({
          success: false,
          message: "Delivery address is required for home delivery orders.",
        });
      }
      const requiredFields = [
        "fullName",
        "mobile",
        "houseNo",
        "street",
        "city",
        "district",
        "state",
        "pinCode",
      ];
      for (const field of requiredFields) {
        if (!String(deliveryAddress[field] || "").trim()) {
          return res.status(400).json({
            success: false,
            message: `Delivery address field "${field}" is required.`,
          });
        }
      }
      if (!/^[6-9]\d{9}$/.test(String(deliveryAddress.mobile).trim())) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid 10-digit mobile number for delivery.",
        });
      }
      if (!/^\d{6}$/.test(String(deliveryAddress.pinCode).trim())) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid 6-digit PIN code.",
        });
      }
      sanitizedAddress = {
        fullName: String(deliveryAddress.fullName).trim(),
        mobile: String(deliveryAddress.mobile).trim(),
        houseNo: String(deliveryAddress.houseNo).trim(),
        street: String(deliveryAddress.street).trim(),
        city: String(deliveryAddress.city).trim(),
        district: String(deliveryAddress.district).trim(),
        state: String(deliveryAddress.state).trim(),
        pinCode: String(deliveryAddress.pinCode).trim(),
        addressType: String(deliveryAddress.addressType || "Home").trim(),
      };
    }

    // 4. Resolve authoritative item prices from MongoDB
    let verifiedItems;
    try {
      verifiedItems = await resolveVerifiedItems(req.body.items);
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    const itemTotal = roundCurrency(
      verifiedItems.reduce((sum, item) => sum + item.lineTotal, 0)
    );

    // 5. Validate coupon on backend (never trust frontend discount!)
    let discountAmount = 0;
    let appliedCoupon = null;
    const normalizedCode = String(couponCode || "").trim().toUpperCase();

    if (normalizedCode) {
      const coupon = await Coupon.findOne({ code: normalizedCode });
      if (!coupon) {
        return res.status(400).json({
          success: false,
          message: `Coupon code "${normalizedCode}" is invalid.`,
        });
      }
      const evalRes = coupon.evaluateForAmount(itemTotal);
      if (!evalRes.valid) {
        return res.status(400).json({
          success: false,
          message: evalRes.message,
        });
      }
      discountAmount = evalRes.discountAmount;
      appliedCoupon = coupon;
    }

    // 6. Compute authoritative final bill
    const serverBill = calculateServerBill({
      verifiedItems,
      orderType,
      discountAmount,
      couponCode: appliedCoupon?.code || null,
    });

    // 7. Create Order & initial Payment record
    const orderNumber = generateOrderNumber();
    const initialStatus =
      paymentMethod === "cod" || paymentMethod === "cash_at_restaurant"
        ? "Confirmed"
        : "Placed";

    const order = await Order.create({
      orderNumber,
      idempotencyKey: safeKey || null,
      customer: req.user._id,
      customerInfo: {
        name: String(customerName || req.user.name).trim(),
        email: req.user.email,
        mobile: String(customerMobile || req.user.mobile).trim(),
      },
      orderType,
      tableNumber: orderType === "dine-in" ? String(tableNumber || "").trim() : "",
      deliveryAddress: sanitizedAddress,
      items: verifiedItems,
      specialInstructions: String(specialInstructions || "").trim().slice(0, 400),
      billing: {
        itemTotal: serverBill.itemTotal,
        discountAmount: serverBill.discountAmount,
        couponCode: serverBill.couponCode,
        subtotal: serverBill.subtotal,
        gstPercent: serverBill.gstPercent,
        gstAmount: serverBill.gstAmount,
        serviceChargePercent: serverBill.serviceChargePercent,
        serviceCharge: serverBill.serviceCharge,
        deliveryCharge: serverBill.deliveryCharge,
        finalTotal: serverBill.finalTotal,
        currency: "INR",
      },
      paymentMethod,
      paymentStatus: "pending",
      status: initialStatus,
      statusHistory: [
        {
          status: "Placed",
          note: "Order received by DineFlow.",
        },
        ...(initialStatus === "Confirmed"
          ? [
              {
                status: "Confirmed",
                note:
                  paymentMethod === "cod"
                    ? "Confirmed with Cash on Delivery."
                    : "Confirmed with Cash at Restaurant.",
              },
            ]
          : []),
      ],
    });

    // Increment coupon usage count only after order is saved
    if (appliedCoupon) {
      await Coupon.updateOne({ _id: appliedCoupon._id }, { $inc: { usedCount: 1 } });
    }

    // Create initial payment record (for COD / Cash at Restaurant immediately; Razorpay record created on /razorpay/create-order)
    let payment = null;
    if (paymentMethod === "cod" || paymentMethod === "cash_at_restaurant") {
      payment = await Payment.create({
        order: order._id,
        orderNumber: order.orderNumber,
        customer: req.user._id,
        paymentMethod,
        paymentSubMethod: paymentMethod === "cod" ? "cash" : "counter_cash",
        amount: serverBill.finalTotal,
        currency: "INR",
        status: "pending",
        transactionRef: generateTransactionRef(
          paymentMethod === "cod" ? "COD" : "CASH"
        ),
      });
    }

    // Automatically generate Kitchen Order Ticket (KOT) for every order
    try {
      const kotNumber = `KOT-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
      const kot = await KitchenOrder.create({
        kotNumber,
        order: order._id,
        orderNumber: order.orderNumber,
        orderType: order.orderType,
        tableNumber: order.tableNumber,
        items: verifiedItems.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          specialInstructions: i.specialInstructions || "",
        })),
        specialInstructions: order.specialInstructions || "",
        priority: verifiedItems.length >= 5 ? "urgent" : "normal",
        status: "Pending",
      });
      safeEmit("role:kitchen", "kot:created", kot);
    } catch {
      // Non-fatal if KOT creation fails on race retry
    }

    safeEmit("role:admin", "order:created", order);
    safeEmit("role:waiter", "order:created", order);

    return res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order,
      payments: payment ? [payment] : [],
    });
  } catch (error) {
    // Gracefully handle unique idempotencyKey race condition
    if (error.code === 11000 && req.body.idempotencyKey) {
      const existing = await Order.findOne({
        customer: req.user._id,
        idempotencyKey: String(req.body.idempotencyKey).trim(),
      }).lean();
      if (existing) {
        return res.status(200).json({
          success: true,
          duplicatePrevented: true,
          message: "Order already placed.",
          order: existing,
        });
      }
    }
    return next(error);
  }
};

// GET /api/orders/my-orders
export const getMyOrders = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const orders = await Order.find({ customer: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/orders/:idOrNumber
export const getOrderDetails = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const { idOrNumber } = req.params;
    const isObjectId = mongoose.Types.ObjectId.isValid(idOrNumber);

    const order = isObjectId
      ? await Order.findById(idOrNumber).lean()
      : await Order.findOne({ orderNumber: idOrNumber.toUpperCase() }).lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    // Ownership authorization: customers can ONLY view their own orders
    const isStaff = ["admin", "waiter", "kitchen", "delivery"].includes(req.user.role);
    if (!isStaff && String(order.customer) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only view your own orders.",
      });
    }

    const payments = await Payment.find({ order: order._id })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      order,
      payments,
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/orders/:id/cancel
export const cancelOrder = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID." });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    const isAdmin = req.user.role === "admin";
    if (!isAdmin && String(order.customer) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only cancel your own orders.",
      });
    }

    if (!["Placed", "Confirmed"].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: `Orders in "${order.status}" stage can no longer be cancelled.`,
      });
    }

    order.status = "Cancelled";
    if (order.paymentStatus === "pending") {
      order.paymentStatus = "cancelled";
    }
    order.statusHistory.push({
      status: "Cancelled",
      note: isAdmin ? "Cancelled by administrator." : "Cancelled by customer.",
    });
    await order.save();

    await Payment.updateMany(
      { order: order._id, status: { $in: ["created", "pending"] } },
      { $set: { status: "cancelled", failureReason: "Order cancelled." } }
    );

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      order,
    });
  } catch (error) {
    return next(error);
  }
};

// Admin / Staff: GET /api/orders
export const listAllOrders = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const filter = {};
    if (req.query.status && ORDER_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.orderType && ORDER_TYPES.includes(req.query.orderType)) {
      filter.orderType = req.query.orderType;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    return next(error);
  }
};

// Admin / Staff: PATCH /api/orders/:id/status
export const updateOrderStatus = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const { id } = req.params;
    const { status, note = "" } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID." });
    }
    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${ORDER_STATUSES.join(", ")}`,
      });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    order.status = status;
    order.statusHistory.push({
      status,
      note: String(note || `Status updated to ${status}.`).trim(),
    });
    if (status === "Completed" && order.paymentStatus === "pending") {
      order.paymentStatus = "paid";
      await Payment.updateOne(
        { order: order._id, status: "pending" },
        { $set: { status: "paid", paidAt: new Date() } }
      );
    }
    await order.save();

    safeEmit(`order:${order._id}`, "order:updated", {
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: order.status,
      deliveryStatus: order.deliveryStatus,
    });
    safeEmit("role:admin", "order:updated", order);
    safeEmit("role:waiter", "order:updated", order);
    safeEmit("role:delivery", "order:updated", order);

    return res.status(200).json({
      success: true,
      message: `Order status updated to "${status}".`,
      order,
    });
  } catch (error) {
    return next(error);
  }
};
