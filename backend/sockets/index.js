import { Server } from "socket.io";
import { env } from "../config/env.js";

let ioInstance = null;

export const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      credentials: true,
    },
  });

  ioInstance.on("connection", (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    socket.on("join:order", (orderId) => {
      if (typeof orderId === "string" && orderId.trim()) {
        socket.join(`order:${orderId.trim()}`);
      }
    });

    socket.on("leave:order", (orderId) => {
      if (typeof orderId === "string" && orderId.trim()) {
        socket.leave(`order:${orderId.trim()}`);
      }
    });

    socket.on("join:role", (role) => {
      if (["admin", "waiter", "kitchen", "delivery"].includes(role)) {
        socket.join(`role:${role}`);
      }
    });

    socket.on("disconnect", (reason) => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id} (${reason})`);
    });
  });

  return ioInstance;
};

export const getIO = () => {
  if (!ioInstance) {
    throw new Error("Socket.IO has not been initialized yet.");
  }
  return ioInstance;
};

export const safeEmit = (room, event, payload) => {
  if (!ioInstance) return;
  try {
    if (room) {
      ioInstance.to(room).emit(event, payload);
    } else {
      ioInstance.emit(event, payload);
    }
  } catch {
    // Non-fatal emit failure
  }
};
