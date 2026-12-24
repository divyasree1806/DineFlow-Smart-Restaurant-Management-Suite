import http from "node:http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";

import { env } from "./config/env.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { initSocket } from "./sockets/index.js";
import healthRoutes from "./routes/healthRoutes.js";
import menuRoutes from "./routes/menuRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import tableRoutes from "./routes/tableRoutes.js";
import reservationRoutes from "./routes/reservationRoutes.js";
import kotRoutes from "./routes/kotRoutes.js";
import inventoryRoutes from "./routes/inventoryRoutes.js";
import feedbackRoutes from "./routes/feedbackRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { notFoundMiddleware } from "./middleware/notFoundMiddleware.js";
import { errorMiddleware } from "./middleware/errorMiddleware.js";

const app = express();
const server = http.createServer(app);

// Trust reverse proxy headers in production (Render, Railway, etc.)
if (env.isProd) {
  app.set("trust proxy", 1);
}

// Security headers
app.use(helmet());

// Secure CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  })
);

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isProd ? 300 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests from this IP. Please try again shortly.",
  },
});
app.use("/api", apiLimiter);

// Body parsing & cookies
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

// Logging
if (!env.isProd) {
  app.use(morgan("dev"));
}

// Root welcome route
app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: `Welcome to ${env.restaurantName} API`,
    health: "/api/health",
  });
});

// API routes
app.use("/api/health", healthRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/tables", tableRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/kot", kotRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/admin", adminRoutes);

// Error handlers
app.use(notFoundMiddleware);
app.use(errorMiddleware);

// Initialize Socket.IO
initSocket(server);

// Handle server bind errors cleanly instead of uncaught crashes
server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(
      `[Server] Port ${env.port} is already in use. Stop the other process before starting another instance.`
    );
  } else {
    console.error("[Server] HTTP server error:", err.message);
  }
  process.exit(1);
});

const startServer = async () => {
  // Start HTTP + Socket.IO server immediately so /api/health always responds
  server.listen(env.port, () => {
    console.log(
      `[Server] DineFlow API listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
  });

  // Single managed MongoDB connection with automatic backoff retry
  await connectDB({ autoReconnect: true });
};

// Graceful shutdown
let shuttingDown = false;
const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[Server] Received ${signal}. Shutting down gracefully...`);

  server.close(async () => {
    try {
      await disconnectDB();
    } catch (err) {
      console.error("[Server] Error closing MongoDB connection:", err.message);
    }
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer().catch((err) => {
  console.error("[Server] Fatal startup error:", err);
  process.exit(1);
});
