import { Router } from "express";
import {
  assignDeliveryStaff,
  createStaffAccount,
  exportOrdersCsv,
  getAdminOverview,
  getDeliveryOrders,
  updateDeliveryStatus,
} from "../controllers/adminController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.use(authenticate);

// Admin Analytics, Staff & Reports
router.get("/overview", authorize("admin"), getAdminOverview);
router.post("/staff", authorize("admin"), createStaffAccount);
router.get("/reports/orders.csv", authorize("admin"), exportOrdersCsv);
router.patch("/orders/:id/assign-delivery", authorize("admin"), assignDeliveryStaff);

// Delivery Staff Dashboard Endpoints
router.get("/delivery/orders", authorize("delivery", "admin"), getDeliveryOrders);
router.patch("/delivery/:id/status", authorize("delivery", "admin"), updateDeliveryStatus);

export default router;
