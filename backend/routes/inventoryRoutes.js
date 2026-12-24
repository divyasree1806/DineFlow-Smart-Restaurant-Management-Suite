import { Router } from "express";
import {
  createInventoryItem,
  deleteInventoryItem,
  listInventory,
  updateInventoryItem,
} from "../controllers/inventoryController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.use(authenticate);
router.get("/", authorize("admin", "kitchen"), listInventory);
router.post("/", authorize("admin"), createInventoryItem);
router.put("/:id", authorize("admin"), updateInventoryItem);
router.delete("/:id", authorize("admin"), deleteInventoryItem);

export default router;
