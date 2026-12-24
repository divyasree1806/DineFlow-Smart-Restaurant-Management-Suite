import { Router } from "express";
import {
  cancelReservation,
  createReservation,
  getAvailability,
  getMyReservations,
  lookupReservation,
  listReservations,
  updateReservation,
} from "../controllers/reservationController.js";
import { authenticate, authorize, optionalAuthenticate } from "../middleware/authMiddleware.js";

const router = Router();

// Public availability & lookup
router.get("/availability", getAvailability);
router.get("/lookup/:code", lookupReservation);

// Create reservation (supports logged-in customers or guests)
router.post("/", optionalAuthenticate, createReservation);

// Authenticated customer reservations
router.get("/my-reservations", authenticate, getMyReservations);
router.patch("/:id/cancel", authenticate, cancelReservation);

// Admin & Waiter reservation management
router.get("/", authenticate, authorize("admin", "waiter"), listReservations);
router.patch("/:id", authenticate, authorize("admin", "waiter"), updateReservation);

export default router;
