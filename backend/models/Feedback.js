import mongoose from "mongoose";

const feedbackSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    customerName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    orderNumber: {
      type: String,
      trim: true,
      default: "",
    },
    foodQuality: { type: Number, min: 1, max: 5, default: 5 },
    taste: { type: Number, min: 1, max: 5, default: 5 },
    delivery: { type: Number, min: 1, max: 5, default: 5 },
    service: { type: Number, min: 1, max: 5, default: 5 },
    overallRating: { type: Number, required: true, min: 1, max: 5 },
    comment: {
      type: String,
      required: [true, "Please share a brief review"],
      trim: true,
      minlength: [5, "Review must be at least 5 characters"],
      maxlength: [600, "Review cannot exceed 600 characters"],
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const Feedback = mongoose.model("Feedback", feedbackSchema);

export default Feedback;
