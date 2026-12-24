import { Router } from "express";
import {
  deleteFeedback,
  getFeaturedFeedback,
  getMyFeedback,
  listAllFeedback,
  submitFeedback,
  toggleFeatureFeedback,
} from "../controllers/feedbackController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/featured", getFeaturedFeedback);
router.post("/", authenticate, submitFeedback);
router.get("/my", authenticate, getMyFeedback);
router.get("/", authenticate, authorize("admin"), listAllFeedback);
router.patch("/:id/feature", authenticate, authorize("admin"), toggleFeatureFeedback);
router.delete("/:id", authenticate, authorize("admin"), deleteFeedback);

export default router;
