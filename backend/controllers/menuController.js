import mongoose from "mongoose";
import { validationResult } from "express-validator";
import MenuItem, { MENU_CATEGORIES, toSlug } from "../models/MenuItem.js";
import { getBillingConfig } from "../config/billing.js";
import { isDbConnected, sendDbUnavailable } from "../config/db.js";

const sendValidationErrors = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
    return true;
  }
  return false;
};

const ensureDbConnected = (res) => {
  if (!isDbConnected()) {
    sendDbUnavailable(res);
    return false;
  }
  return true;
};

const buildSortOption = (sort) => {
  switch (sort) {
    case "price_asc":
      return { availability: -1, price: 1, name: 1 };
    case "price_desc":
      return { availability: -1, price: -1, name: 1 };
    case "rating":
      return { availability: -1, rating: -1, popularity: -1 };
    case "newest":
      return { availability: -1, createdAt: -1 };
    case "popularity":
    default:
      return { availability: -1, popularity: -1, rating: -1, name: 1 };
  }
};

// GET /api/menu/billing-config
export const getMenuBillingConfig = (_req, res) => {
  return res.status(200).json({
    success: true,
    data: getBillingConfig(),
  });
};

// GET /api/menu/categories
export const getMenuCategories = async (_req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;

    const counts = await MenuItem.aggregate([
      {
        $group: {
          _id: "$category",
          totalCount: { $sum: 1 },
          availableCount: {
            $sum: { $cond: [{ $eq: ["$availability", true] }, 1, 0] },
          },
          minPrice: { $min: "$price" },
          maxPrice: { $max: "$price" },
        },
      },
    ]);

    const countMap = new Map(counts.map((c) => [c._id, c]));
    const data = MENU_CATEGORIES.map((slug) => {
      const entry = countMap.get(slug);
      return {
        slug,
        totalCount: entry?.totalCount || 0,
        availableCount: entry?.availableCount || 0,
        minPrice: entry?.minPrice ?? 0,
        maxPrice: entry?.maxPrice ?? 0,
      };
    });

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/menu
export const getMenuItems = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;

    const {
      search,
      category,
      foodType,
      minPrice,
      maxPrice,
      availability,
      sort = "popularity",
    } = req.query;

    const filter = {};

    if (category && category !== "all") {
      if (!MENU_CATEGORIES.includes(category)) {
        return res.status(400).json({
          success: false,
          message: `Invalid category "${category}".`,
        });
      }
      filter.category = category;
    }

    if (foodType && foodType !== "all") {
      if (!["veg", "non-veg"].includes(foodType)) {
        return res.status(400).json({
          success: false,
          message: `Invalid foodType "${foodType}". Use "veg" or "non-veg".`,
        });
      }
      filter.foodType = foodType;
    }

    if (availability === "true" || availability === "false") {
      filter.availability = availability === "true";
    }

    if (minPrice !== undefined && minPrice !== "") {
      const min = Number(minPrice);
      if (Number.isNaN(min) || min < 0) {
        return res.status(400).json({
          success: false,
          message: "minPrice must be a non-negative number.",
        });
      }
      filter.price = { ...(filter.price || {}), $gte: min };
    }

    if (maxPrice !== undefined && maxPrice !== "") {
      const max = Number(maxPrice);
      if (Number.isNaN(max) || max < 0) {
        return res.status(400).json({
          success: false,
          message: "maxPrice must be a non-negative number.",
        });
      }
      filter.price = { ...(filter.price || {}), $lte: max };
    }

    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [{ name: regex }, { description: regex }, { ingredients: regex }];
    }

    const items = await MenuItem.find(filter).sort(buildSortOption(sort)).lean();

    return res.status(200).json({
      success: true,
      count: items.length,
      availableCount: items.filter((item) => item.availability).length,
      unavailableCount: items.filter((item) => !item.availability).length,
      data: items,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/menu/category/:category
export const getMenuItemsByCategory = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;

    const { category } = req.params;
    if (!MENU_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Invalid category "${category}".`,
      });
    }

    const items = await MenuItem.find({ category })
      .sort(buildSortOption(req.query.sort))
      .lean();

    return res.status(200).json({
      success: true,
      category,
      count: items.length,
      data: items,
    });
  } catch (error) {
    return next(error);
  }
};

// GET /api/menu/:id
export const getMenuItemById = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID format.",
      });
    }

    const item = await MenuItem.findById(id).lean();
    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: item,
    });
  } catch (error) {
    return next(error);
  }
};

// POST /api/menu  (Admin — will attach JWT protect + authorize('admin') in Phase 4)
export const createMenuItem = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;
    if (sendValidationErrors(req, res)) return;

    const {
      name,
      description,
      category,
      image,
      price,
      foodType = "veg",
      ingredients = [],
      rating = 4.5,
      popularity = 50,
      preparationTime,
      availability = true,
      bestseller = false,
    } = req.body;

    const slug = toSlug(name);
    const existing = await MenuItem.findOne({ slug });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `A menu item named "${name}" already exists.`,
      });
    }

    const parsedIngredients = Array.isArray(ingredients)
      ? ingredients.map((i) => String(i).trim()).filter(Boolean)
      : String(ingredients || "")
          .split(",")
          .map((i) => i.trim())
          .filter(Boolean);

    const created = await MenuItem.create({
      name: String(name).trim(),
      slug,
      description: String(description).trim(),
      category,
      image: String(image).trim(),
      price: Number(price),
      foodType,
      ingredients: parsedIngredients,
      rating: Number(rating),
      popularity: Number(popularity),
      preparationTime: Number(preparationTime),
      availability: Boolean(availability),
      bestseller: Boolean(bestseller),
    });

    return res.status(201).json({
      success: true,
      message: "Menu item created successfully.",
      data: created,
    });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/menu/:id  (Admin — will attach JWT protect + authorize('admin') in Phase 4)
export const updateMenuItem = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;
    if (sendValidationErrors(req, res)) return;

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID format.",
      });
    }

    const allowedFields = [
      "name",
      "description",
      "category",
      "image",
      "price",
      "foodType",
      "ingredients",
      "rating",
      "popularity",
      "preparationTime",
      "availability",
      "bestseller",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === "ingredients") {
          updates.ingredients = Array.isArray(req.body.ingredients)
            ? req.body.ingredients.map((i) => String(i).trim()).filter(Boolean)
            : String(req.body.ingredients)
                .split(",")
                .map((i) => i.trim())
                .filter(Boolean);
        } else if (["price", "rating", "popularity", "preparationTime"].includes(field)) {
          updates[field] = Number(req.body[field]);
        } else if (["availability", "bestseller"].includes(field)) {
          updates[field] = Boolean(req.body[field]);
        } else {
          updates[field] = String(req.body[field]).trim();
        }
      }
    }

    if (updates.name) {
      updates.slug = toSlug(updates.name);
    }

    const updated = await MenuItem.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Menu item updated successfully.",
      data: updated,
    });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/menu/:id  (Admin — will attach JWT protect + authorize('admin') in Phase 4)
export const deleteMenuItem = async (req, res, next) => {
  try {
    if (!ensureDbConnected(res)) return;

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid menu item ID format.",
      });
    }

    const deleted = await MenuItem.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Menu item not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Menu item deleted successfully.",
      data: { id: deleted._id, name: deleted.name },
    });
  } catch (error) {
    return next(error);
  }
};
