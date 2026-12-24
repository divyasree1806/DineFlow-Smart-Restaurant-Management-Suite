import mongoose from "mongoose";

export const MENU_CATEGORIES = [
  "north-indian",
  "south-indian",
  "tea-coffee",
  "cold-drinks",
  "indian-snacks",
  "chinese",
];

const menuItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Food item name is required"],
      trim: true,
      minlength: [2, "Food item name must be at least 2 characters"],
      maxlength: [100, "Food item name cannot exceed 100 characters"],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [600, "Description cannot exceed 600 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: MENU_CATEGORIES,
        message: "Invalid category: {VALUE}",
      },
      index: true,
    },
    image: {
      type: String,
      required: [true, "Image URL or path is required"],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [1, "Price must be at least ₹1"],
      max: [10000, "Price cannot exceed ₹10,000"],
    },
    foodType: {
      type: String,
      enum: {
        values: ["veg", "non-veg"],
        message: "Food type must be 'veg' or 'non-veg'",
      },
      default: "veg",
      index: true,
    },
    ingredients: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      min: [0, "Rating cannot be negative"],
      max: [5, "Rating cannot exceed 5"],
      default: 4.5,
    },
    popularity: {
      type: Number,
      min: 0,
      default: 50,
    },
    preparationTime: {
      type: Number,
      required: [true, "Preparation time (minutes) is required"],
      min: [1, "Preparation time must be at least 1 minute"],
      max: [180, "Preparation time cannot exceed 180 minutes"],
    },
    availability: {
      type: Boolean,
      default: true,
      index: true,
    },
    bestseller: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

menuItemSchema.index({ name: "text", description: "text", ingredients: "text" });
menuItemSchema.index({ category: 1, availability: -1, price: 1 });

export const toSlug = (name) =>
  String(name || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

menuItemSchema.pre("validate", function (next) {
  if (!this.slug && this.name) {
    this.slug = toSlug(this.name);
  }
  next();
});

const MenuItem = mongoose.model("MenuItem", menuItemSchema);

export default MenuItem;
