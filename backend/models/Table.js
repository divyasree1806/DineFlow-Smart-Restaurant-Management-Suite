import crypto from "node:crypto";
import mongoose from "mongoose";

export const TABLE_STATUSES = ["available", "occupied", "reserved", "cleaning"];

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: String,
      required: [true, "Table number is required"],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 20,
    },
    capacity: {
      type: Number,
      required: [true, "Table capacity is required"],
      min: [1, "Capacity must be at least 1"],
      max: [20, "Capacity cannot exceed 20"],
    },
    location: {
      type: String,
      trim: true,
      default: "Main Hall",
      maxlength: 60,
    },
    status: {
      type: String,
      enum: TABLE_STATUSES,
      default: "available",
      index: true,
    },
    assignedWaiter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    qrToken: {
      type: String,
      unique: true,
      default: () => crypto.randomBytes(12).toString("hex"),
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Table = mongoose.model("Table", tableSchema);

export default Table;
