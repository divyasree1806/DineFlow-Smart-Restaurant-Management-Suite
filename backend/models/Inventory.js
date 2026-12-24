import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Ingredient name is required"],
      unique: true,
      trim: true,
      maxlength: 100,
    },
    category: {
      type: String,
      trim: true,
      default: "General",
      maxlength: 60,
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [0, "Quantity cannot be negative"],
    },
    unit: {
      type: String,
      required: [true, "Unit is required"],
      enum: ["kg", "g", "L", "ml", "pcs", "packets"],
      default: "kg",
    },
    minStockLevel: {
      type: Number,
      required: true,
      min: [0, "Minimum stock level cannot be negative"],
      default: 5,
    },
    supplier: {
      type: String,
      trim: true,
      default: "",
      maxlength: 100,
    },
    purchasePrice: {
      type: Number,
      min: [0, "Purchase price cannot be negative"],
      default: 0,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

inventorySchema.virtual("isLowStock").get(function () {
  return this.quantity <= this.minStockLevel;
});

const Inventory = mongoose.model("Inventory", inventorySchema);

export default Inventory;
