import crypto from "node:crypto";
import mongoose from "mongoose";
import Reservation, {
  RESERVATION_STATUSES,
  TIME_SLOTS,
} from "../models/Reservation.js";
import Table from "../models/Table.js";
import { isDbConnected, sendDbUnavailable } from "../config/db.js";
import { safeEmit } from "../sockets/index.js";

const todayISO = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const isPastDate = (dateStr) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ""))) return true;
  return String(dateStr) < todayISO();
};

const generateReservationCode = () =>
  `RES-${todayISO().replace(/-/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

// GET /api/reservations/availability?date=YYYY-MM-DD&timeSlot=18:30&guests=4
export const getAvailability = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const date = String(req.query.date || todayISO()).trim();
    const timeSlot = String(req.query.timeSlot || "").trim();
    const guests = Math.max(1, Number(req.query.guests) || 1);

    if (isPastDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Reservations cannot be made for past dates.",
      });
    }

    const tables = await Table.find({ isActive: true }).sort({ capacity: 1, tableNumber: 1 }).lean();
    const activeReservations = await Reservation.find({
      date,
      status: { $in: ["Pending", "Confirmed"] },
    })
      .select("table tableNumber timeSlot")
      .lean();

    // Slot summary counts across all tables
    const slots = TIME_SLOTS.map((slot) => {
      const bookedIds = new Set(
        activeReservations
          .filter((r) => r.timeSlot === slot && r.table)
          .map((r) => String(r.table))
      );
      const suitableAvailable = tables.filter(
        (t) => t.capacity >= guests && !bookedIds.has(String(t._id))
      );
      return {
        timeSlot: slot,
        availableTablesCount: suitableAvailable.length,
        isAvailable: suitableAvailable.length > 0,
      };
    });

    // If a specific timeSlot is requested, return exact tables and their availability
    let tableList = [];
    if (timeSlot && TIME_SLOTS.includes(timeSlot)) {
      const bookedTableIds = new Set(
        activeReservations
          .filter((r) => r.timeSlot === timeSlot && r.table)
          .map((r) => String(r.table))
      );
      tableList = tables.map((t) => ({
        _id: t._id,
        tableNumber: t.tableNumber,
        capacity: t.capacity,
        location: t.location,
        status: t.status,
        fitsGuests: t.capacity >= guests,
        isBooked: bookedTableIds.has(String(t._id)),
        isSelectable: t.capacity >= guests && !bookedTableIds.has(String(t._id)),
      }));
    }

    return res.status(200).json({
      success: true,
      date,
      timeSlot: timeSlot || null,
      guests,
      slots,
      tables: tableList,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/reservations (customer or guest)
export const createReservation = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const name = String(req.body.name || req.user?.name || "").trim();
    const mobile = String(req.body.mobile || req.user?.mobile || "").trim();
    const email = String(req.body.email || req.user?.email || "").trim().toLowerCase();
    const date = String(req.body.date || "").trim();
    const timeSlot = String(req.body.timeSlot || "").trim();
    const guests = Math.floor(Number(req.body.guests) || 0);
    const specialRequests = String(req.body.specialRequests || "").trim().slice(0, 400);
    const tableId = req.body.tableId || "";

    if (name.length < 2) {
      return res.status(400).json({ success: false, message: "Full name is required." });
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid 10-digit Indian mobile number.",
      });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }
    if (isPastDate(date)) {
      return res.status(400).json({
        success: false,
        message: "Reservation date cannot be in the past.",
      });
    }
    if (!TIME_SLOTS.includes(timeSlot)) {
      return res.status(400).json({
        success: false,
        message: `Please select a valid time slot: ${TIME_SLOTS.join(", ")}`,
      });
    }
    if (guests < 1 || guests > 20) {
      return res.status(400).json({
        success: false,
        message: "Guest count must be between 1 and 20.",
      });
    }

    let selectedTable = null;
    if (tableId) {
      if (!mongoose.Types.ObjectId.isValid(tableId)) {
        return res.status(400).json({ success: false, message: "Invalid table selected." });
      }
      selectedTable = await Table.findOne({ _id: tableId, isActive: true });
      if (!selectedTable) {
        return res.status(404).json({ success: false, message: "Selected table not found." });
      }
      if (selectedTable.capacity < guests) {
        return res.status(400).json({
          success: false,
          message: `Table ${selectedTable.tableNumber} seats up to ${selectedTable.capacity} guests. Please choose a larger table.`,
        });
      }

      const conflict = await Reservation.findOne({
        table: selectedTable._id,
        date,
        timeSlot,
        status: { $in: ["Pending", "Confirmed"] },
      });
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: `Table ${selectedTable.tableNumber} is already booked on ${date} at ${timeSlot}. Please pick another table or slot.`,
        });
      }
    } else {
      // Auto-assign smallest available table that fits the party
      const bookedIds = await Reservation.find({
        date,
        timeSlot,
        status: { $in: ["Pending", "Confirmed"] },
        table: { $ne: null },
      }).distinct("table");

      selectedTable = await Table.findOne({
        isActive: true,
        capacity: { $gte: guests },
        _id: { $nin: bookedIds },
      }).sort({ capacity: 1, tableNumber: 1 });

      if (!selectedTable) {
        return res.status(409).json({
          success: false,
          message: `No tables are available for ${guests} guests on ${date} at ${timeSlot}.`,
        });
      }
    }

    const reservation = await Reservation.create({
      reservationCode: generateReservationCode(),
      customer: req.user?._id || null,
      name,
      mobile,
      email,
      date,
      timeSlot,
      guests,
      table: selectedTable._id,
      tableNumber: selectedTable.tableNumber,
      specialRequests,
      status: "Pending",
    });

    safeEmit("role:admin", "reservation:created", reservation);
    safeEmit("role:waiter", "reservation:created", reservation);

    return res.status(201).json({
      success: true,
      message: `Reservation ${reservation.reservationCode} submitted for Table ${selectedTable.tableNumber}!`,
      reservation,
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.table) {
      return res.status(409).json({
        success: false,
        message: "This table was just booked for that slot. Please choose another table or time slot.",
      });
    }
    return next(error);
  }
};

// GET /api/reservations/my-reservations (Authenticated customer)
export const getMyReservations = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const reservations = await Reservation.find({
      $or: [{ customer: req.user._id }, { email: req.user.email }],
    })
      .sort({ date: -1, timeSlot: -1, createdAt: -1 })
      .lean();
    return res.status(200).json({ success: true, count: reservations.length, data: reservations });
  } catch (error) {
    return next(error);
  }
};

// GET /api/reservations/lookup/:code (public search by reservationCode + optional verification)
export const lookupReservation = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const code = String(req.params.code || "").trim().toUpperCase();
    const reservation = await Reservation.findOne({ reservationCode: code }).lean();
    if (!reservation) {
      return res.status(404).json({ success: false, message: "Reservation code not found." });
    }
    return res.status(200).json({
      success: true,
      reservation: {
        _id: reservation._id,
        reservationCode: reservation.reservationCode,
        name: reservation.name,
        date: reservation.date,
        timeSlot: reservation.timeSlot,
        guests: reservation.guests,
        tableNumber: reservation.tableNumber,
        status: reservation.status,
        specialRequests: reservation.specialRequests,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/reservations/:id/cancel (customer owner or admin/waiter)
export const cancelReservation = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid reservation ID." });
    }

    const reservation = await Reservation.findById(id);
    if (!reservation) {
      return res.status(404).json({ success: false, message: "Reservation not found." });
    }

    const isStaff = ["admin", "waiter"].includes(req.user.role);
    const isOwner =
      (reservation.customer && String(reservation.customer) === String(req.user._id)) ||
      reservation.email === req.user.email;

    if (!isStaff && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "Access denied. You can only cancel your own reservations.",
      });
    }

    if (["Cancelled", "Rejected", "Completed"].includes(reservation.status)) {
      return res.status(400).json({
        success: false,
        message: `Reservation is already "${reservation.status}".`,
      });
    }

    reservation.status = "Cancelled";
    await reservation.save();

    safeEmit("role:admin", "reservation:updated", reservation);
    safeEmit("role:waiter", "reservation:updated", reservation);

    return res.status(200).json({
      success: true,
      message: `Reservation ${reservation.reservationCode} cancelled.`,
      reservation,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/reservations (Admin / Waiter: search, filter, daily/weekly/monthly)
export const listReservations = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const { status, date, range, search } = req.query;
    const filter = {};

    if (status && status !== "all" && RESERVATION_STATUSES.includes(status)) {
      filter.status = status;
    }

    const today = todayISO();
    if (date) {
      filter.date = String(date).trim();
    } else if (range === "today" || range === "daily") {
      filter.date = today;
    } else if (range === "weekly") {
      const end = new Date();
      end.setDate(end.getDate() + 7);
      const endStr = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(end.getDate()).padStart(2, "0")}`;
      filter.date = { $gte: today, $lte: endStr };
    } else if (range === "monthly") {
      const ym = today.slice(0, 7);
      filter.date = new RegExp(`^${ym}`);
    } else if (range === "upcoming") {
      filter.date = { $gte: today };
      filter.status = { $in: ["Pending", "Confirmed"] };
    }

    if (search && String(search).trim()) {
      const rx = new RegExp(
        String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      filter.$or = [
        { reservationCode: rx },
        { name: rx },
        { email: rx },
        { mobile: rx },
        { tableNumber: rx },
      ];
    }

    const data = await Reservation.find(filter)
      .sort({ date: 1, timeSlot: 1, createdAt: -1 })
      .lean();

    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/reservations/:id (Admin / Waiter: approve/reject/assign table/edit)
export const updateReservation = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid reservation ID." });
    }

    const reservation = await Reservation.findById(id);
    if (!reservation) {
      return res.status(404).json({ success: false, message: "Reservation not found." });
    }

    if (req.body.status && RESERVATION_STATUSES.includes(req.body.status)) {
      reservation.status = req.body.status;
    }
    if (req.body.staffNote !== undefined) {
      reservation.staffNote = String(req.body.staffNote).trim().slice(0, 300);
    }
    if (req.body.guests !== undefined) {
      reservation.guests = Math.max(1, Math.min(20, Number(req.body.guests)));
    }
    if (req.body.date !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(req.body.date)) {
      reservation.date = req.body.date;
    }
    if (req.body.timeSlot !== undefined && TIME_SLOTS.includes(req.body.timeSlot)) {
      reservation.timeSlot = req.body.timeSlot;
    }

    if (req.body.tableId) {
      if (!mongoose.Types.ObjectId.isValid(req.body.tableId)) {
        return res.status(400).json({ success: false, message: "Invalid table ID." });
      }
      const tbl = await Table.findById(req.body.tableId);
      if (!tbl) {
        return res.status(404).json({ success: false, message: "Table not found." });
      }
      if (tbl.capacity < reservation.guests) {
        return res.status(400).json({
          success: false,
          message: `Table ${tbl.tableNumber} capacity (${tbl.capacity}) is smaller than guest count (${reservation.guests}).`,
        });
      }
      // Double-booking check excluding self
      const conflict = await Reservation.findOne({
        _id: { $ne: reservation._id },
        table: tbl._id,
        date: reservation.date,
        timeSlot: reservation.timeSlot,
        status: { $in: ["Pending", "Confirmed"] },
      });
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: `Table ${tbl.tableNumber} is already booked on ${reservation.date} at ${reservation.timeSlot}.`,
        });
      }
      reservation.table = tbl._id;
      reservation.tableNumber = tbl.tableNumber;
    }

    await reservation.save();

    safeEmit("role:admin", "reservation:updated", reservation);
    safeEmit("role:waiter", "reservation:updated", reservation);

    return res.status(200).json({
      success: true,
      message: `Reservation ${reservation.reservationCode} updated.`,
      reservation,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Double-booking prevented: that table and time slot are already reserved.",
      });
    }
    return next(error);
  }
};
