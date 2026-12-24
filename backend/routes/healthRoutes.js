import { Router } from "express";
import { getDbStatus } from "../config/db.js";
import { isCloudinaryConfigured } from "../config/cloudinary.js";
import { isRazorpayConfigured } from "../config/razorpay.js";
import { env } from "../config/env.js";

const router = Router();

router.get("/", (_req, res) => {
  const db = getDbStatus();
  const isHealthy = db.state === "connected";

  res.status(200).json({
    success: true,
    status: isHealthy ? "ok" : "degraded",
    service: env.restaurantName,
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: db,
    integrations: {
      razorpay: isRazorpayConfigured() ? "configured" : "pending",
      cloudinary: isCloudinaryConfigured() ? "configured" : "pending",
    },
  });
});

export default router;
