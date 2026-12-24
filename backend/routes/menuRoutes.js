import { Router } from "express";
import { body } from "express-validator";
import { MENU_CATEGORIES } from "../models/MenuItem.js";
import {
  createMenuItem,
  deleteMenuItem,
  getMenuBillingConfig,
  getMenuCategories,
  getMenuItemById,
  getMenuItems,
  getMenuItemsByCategory,
  updateMenuItem,
} from "../controllers/menuController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

const createMenuValidation = [
  body("name").trim().isLength({ min: 2, max: 100 }).withMessage("Name must be 2–100 characters."),
  body("description")
    .trim()
    .isLength({ min: 5, max: 600 })
    .withMessage("Description must be 5–600 characters."),
  body("category")
    .isIn(MENU_CATEGORIES)
    .withMessage(`Category must be one of: ${MENU_CATEGORIES.join(", ")}`),
  body("image").trim().notEmpty().withMessage("Image path or URL is required."),
  body("price").isFloat({ min: 1, max: 10000 }).withMessage("Price must be between ₹1 and ₹10,000."),
  body("foodType")
    .optional()
    .isIn(["veg", "non-veg"])
    .withMessage("foodType must be 'veg' or 'non-veg'."),
  body("preparationTime")
    .isInt({ min: 1, max: 180 })
    .withMessage("preparationTime must be between 1 and 180 minutes."),
  body("rating")
    .optional()
    .isFloat({ min: 0, max: 5 })
    .withMessage("Rating must be between 0 and 5."),
  body("availability").optional().isBoolean().withMessage("availability must be boolean."),
];

const updateMenuValidation = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be 2–100 characters."),
  body("description")
    .optional()
    .trim()
    .isLength({ min: 5, max: 600 })
    .withMessage("Description must be 5–600 characters."),
  body("category")
    .optional()
    .isIn(MENU_CATEGORIES)
    .withMessage(`Category must be one of: ${MENU_CATEGORIES.join(", ")}`),
  body("price")
    .optional()
    .isFloat({ min: 1, max: 10000 })
    .withMessage("Price must be between ₹1 and ₹10,000."),
  body("foodType")
    .optional()
    .isIn(["veg", "non-veg"])
    .withMessage("foodType must be 'veg' or 'non-veg'."),
  body("preparationTime")
    .optional()
    .isInt({ min: 1, max: 180 })
    .withMessage("preparationTime must be between 1 and 180 minutes."),
  body("rating")
    .optional()
    .isFloat({ min: 0, max: 5 })
    .withMessage("Rating must be between 0 and 5."),
  body("availability").optional().isBoolean().withMessage("availability must be boolean."),
];

// Public routes
router.get("/billing-config", getMenuBillingConfig);
router.get("/categories", getMenuCategories);
router.get("/category/:category", getMenuItemsByCategory);
router.get("/", getMenuItems);
router.get("/:id", getMenuItemById);

// Admin-only routes (protected with JWT + role authorization)
router.post("/", authenticate, authorize("admin"), createMenuValidation, createMenuItem);
router.put("/:id", authenticate, authorize("admin"), updateMenuValidation, updateMenuItem);
router.delete("/:id", authenticate, authorize("admin"), deleteMenuItem);

export default router;
