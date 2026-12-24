import { Router } from "express";
import { listKots, updateKotStatus } from "../controllers/kotController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.use(authenticate);
router.get("/", authorize("kitchen", "waiter", "admin"), listKots);
router.patch("/:id/status", authorize("kitchen", "admin"), updateKotStatus);

export default router;
