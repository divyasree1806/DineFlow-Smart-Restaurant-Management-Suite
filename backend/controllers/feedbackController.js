import mongoose from "mongoose";
import Feedback from "../models/Feedback.js";
import Order from "../models/Order.js";
import { isDbConnected, sendDbUnavailable } from "../config/db.js";

// GET /api/feedback/featured (public)
export const getFeaturedFeedback = async (_req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const data = await Feedback.find({ isFeatured: true })
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

// POST /api/feedback (authenticated customer)
export const submitFeedback = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);

    const { orderNumber, foodQuality, taste, delivery, service, overallRating, comment } =
      req.body;

    let linkedOrder = null;
    if (orderNumber) {
      linkedOrder = await Order.findOne({
        orderNumber: String(orderNumber).trim().toUpperCase(),
        customer: req.user._id,
      }).lean();
      if (!linkedOrder) {
        return res.status(404).json({
          success: false,
          message: "Order number not found in your account.",
        });
      }
    }

    const fb = await Feedback.create({
      customer: req.user._id,
      customerName: req.user.name,
      order: linkedOrder?._id || null,
      orderNumber: linkedOrder?.orderNumber || "",
      foodQuality: Math.min(5, Math.max(1, Number(foodQuality) || 5)),
      taste: Math.min(5, Math.max(1, Number(taste) || 5)),
      delivery: Math.min(5, Math.max(1, Number(delivery) || 5)),
      service: Math.min(5, Math.max(1, Number(service) || 5)),
      overallRating: Math.min(5, Math.max(1, Number(overallRating) || 5)),
      comment: String(comment || "").trim(),
      isFeatured: false,
    });

    return res.status(201).json({
      success: true,
      message: "Thank you for your valuable feedback!",
      data: fb,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/feedback/my (customer)
export const getMyFeedback = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const data = await Feedback.find({ customer: req.user._id }).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return next(error);
  }
};

// GET /api/feedback (Admin)
export const listAllFeedback = async (_req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const data = await Feedback.find({}).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    return next(error);
  }
};

// PATCH /api/feedback/:id/feature (Admin)
export const toggleFeatureFeedback = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid feedback ID." });
    }
    const fb = await Feedback.findById(id);
    if (!fb) return res.status(404).json({ success: false, message: "Feedback not found." });
    fb.isFeatured = !fb.isFeatured;
    await fb.save();
    return res.status(200).json({ success: true, data: fb });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/feedback/:id (Admin)
export const deleteFeedback = async (req, res, next) => {
  try {
    if (!isDbConnected()) return sendDbUnavailable(res);
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid feedback ID." });
    }
    await Feedback.findByIdAndDelete(id);
    return res.status(200).json({ success: true, message: "Feedback deleted." });
  } catch (error) {
    return next(error);
  }
};
