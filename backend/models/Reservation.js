import mongoose from "mongoose";

export const RESERVATION_STATUSES = [
  "Pending",
  "Confirmed",
  "Rejected",
  "Cancelled",
  "Completed",
];

export const TIME_SLOTS = [
  "09:00",
  "10:30",
  "12:00",
  "13:30",
  "15:00",
  "17:00",
  "18:30",
  "20:00",
  "21:30",
];

const reservationSchema = new mongoose.Schema(
  {
    reservationCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [80, "Name cannot exceed 80 characters"],
    },
    mobile: {
      type: String,
      required: [true, "Mobile number is required"],
      trim: true,
      match: [/^[6-9]\d{9}$/, "Please enter a valid 10-digit Indian mobile number"],
    },
    email: {
      type: String,
      required: [true, "Email address is required"],
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Please enter a valid email address"],
    },
    date: {
      type: String, // YYYY-MM-DD for exact slot uniqueness without timezone drift
      required: [true, "Reservation date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
      index: true,
    },
    timeSlot: {
      type: String,
      required: [true, "Time slot is required"],
      enum: {
        values: TIME_SLOTS,
        message: "Invalid time slot selected",
      },
    },
    guests: {
      type: Number,
      required: [true, "Guest count is required"],
      min: [1, "At least 1 guest is required"],
      max: [20, "Maximum 20 guests per reservation"],
    },
    table: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Table",
      default: null,
    },
    tableNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    specialRequests: {
      type: String,
      trim: true,
      maxlength: 400,
      default: "",
    },
    status: {
      type: String,
      enum: RESERVATION_STATUSES,
      default: "Pending",
      index: true,
    },
    staffNote: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Database-level safeguard: prevent double booking the same table for the same date & timeSlot
// while the reservation is active (Pending or Confirmed).
reservationSchema.index(
  { table: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: {
      table: { $type: "objectId" },
      status: { $in: ["Pending", "Confirmed"] },
    },
  }
);

const Reservation = mongoose.model("Reservation", reservationSchema);

export default Reservation;
