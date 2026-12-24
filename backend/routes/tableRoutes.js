import { Router } from "express";
import {
  createTable,
  deleteTable,
  generateTableQr,
  listTables,
  updateTable,
  verifyTableQr,
} from "../controllers/tableController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", listTables);
router.get("/qr/verify/:token", verifyTableQr);
router.get("/:id/qr", authenticate, authorize("admin"), generateTableQr);
router.post("/", authenticate, authorize("admin"), createTable);
router.patch("/:id", authenticate, authorize("admin", "waiter"), updateTable);
router.delete("/:id", authenticate, authorize("admin"), deleteTable);

export default router;
