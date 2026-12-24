import { Router } from "express";
import rateLimit from "express-rate-limit";
import { handleChatMessage } from "../controllers/chatController.js";
import { optionalAuthenticate } from "../middleware/authMiddleware.js";

const router = Router();

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many messages sent quickly. Please wait a moment and try again.",
  },
});

router.post("/", chatLimiter, optionalAuthenticate, handleChatMessage);

export default router;
