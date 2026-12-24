import mongoose from "mongoose";
import { env } from "./env.js";

const DB_STATES = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

const RECONNECT_BASE_MS = 5000;
const RECONNECT_MAX_MS = 60000;

let listenersAttached = false;
let connectPromise = null;
let reconnectTimer = null;
let reconnectAttempt = 0;
let isShuttingDown = false;
let lastError = null;
let lastErrorHint = null;

const isUriConfigured = () =>
  Boolean(env.mongoUri && !env.mongoUri.includes("<username>"));

const sanitizeErrorMessage = (message = "") =>
  String(message).replace(/mongodb(\+srv)?:\/\/[^\s"'<>]+/gi, "mongodb://[REDACTED]");

const diagnoseConnectionError = (error) => {
  let msg = sanitizeErrorMessage(error?.message || "Unknown MongoDB error");
  let nestedMsg = "";
  if (error?.reason?.servers instanceof Map) {
    for (const desc of error.reason.servers.values()) {
      if (desc?.error?.message) {
        nestedMsg += ` ${sanitizeErrorMessage(desc.error.message)}`;
      }
    }
  }
  const combined = `${msg} ${nestedMsg}`;

  if (
    combined.includes("SSL alert number 80") ||
    combined.includes("TLSV1_ALERT_INTERNAL_ERROR") ||
    combined.includes("tlsv1 alert internal error")
  ) {
    return {
      code: "TLS_ALERT_INTERNAL_ERROR",
      message: msg,
      hint:
        "MongoDB Atlas terminated the TLS handshake (Alert 80). Your current public IP (especially on Wi-Fi/mobile hotspot switches or dynamic ISP IP rotation) is likely not allowed in Atlas -> Security -> Network Access, or Cluster0 is paused.",
    };
  }
  if (msg.includes("ECONNREFUSED") || msg.includes("querySrv")) {
    return {
      code: "DNS_OR_NETWORK_ERROR",
      message: msg,
      hint:
        "Unable to resolve or reach MongoDB Atlas hosts. Check internet connectivity, DNS, and firewall rules for port 27017.",
    };
  }
  if (msg.includes("Authentication failed") || msg.includes("bad auth")) {
    return {
      code: "AUTH_FAILED",
      message: msg,
      hint: "Database authentication failed. Check the username/password configured in backend/.env.",
    };
  }
  return {
    code: error?.name || "DB_CONNECTION_ERROR",
    message: msg,
    hint: "Database connection failed. Check Atlas cluster status, Network Access IP whitelist, and backend/.env.",
  };
};

const clearReconnectTimer = () => {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
};

const scheduleReconnect = () => {
  if (isShuttingDown || !isUriConfigured() || env.isProd) return;
  if (reconnectTimer || mongoose.connection.readyState === 1 || connectPromise) return;

  const delayMs = Math.min(
    RECONNECT_MAX_MS,
    RECONNECT_BASE_MS * Math.pow(2, reconnectAttempt)
  );
  reconnectAttempt += 1;

  console.warn(
    `[MongoDB] Retrying connection in ${Math.round(delayMs / 1000)}s (attempt ${reconnectAttempt})...`
  );

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectDB({ autoReconnect: true }).catch(() => {
      // Handled inside connectDB
    });
  }, delayMs);

  // Do not prevent process exit if only this timer remains
  if (typeof reconnectTimer.unref === "function") {
    reconnectTimer.unref();
  }
};

export const isDbConnected = () => mongoose.connection.readyState === 1;

export const getDbStatus = () => {
  if (!isUriConfigured()) {
    return {
      configured: false,
      state: "unconfigured",
      host: null,
      name: null,
      lastError: null,
      hint: "Set MONGODB_URI in backend/.env to connect.",
    };
  }

  return {
    configured: true,
    state: DB_STATES[mongoose.connection.readyState] || "unknown",
    host: mongoose.connection.host || null,
    name: mongoose.connection.name || null,
    lastError,
    hint: mongoose.connection.readyState === 1 ? null : lastErrorHint,
  };
};

export const sendDbUnavailable = (res) => {
  const status = getDbStatus();
  return res.status(503).json({
    success: false,
    code: "DB_UNAVAILABLE",
    databaseState: status.state,
    message:
      status.hint ||
      "Database is currently unavailable. Please try again shortly.",
  });
};

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("connecting", () => {
    console.log("[MongoDB] Connecting to database...");
  });

  mongoose.connection.on("connected", () => {
    reconnectAttempt = 0;
    lastError = null;
    lastErrorHint = null;
    clearReconnectTimer();
    console.log(
      `[MongoDB] Connected to database "${mongoose.connection.name}" at ${mongoose.connection.host}`
    );
  });

  mongoose.connection.on("reconnected", () => {
    reconnectAttempt = 0;
    lastError = null;
    lastErrorHint = null;
    clearReconnectTimer();
    console.log(
      `[MongoDB] Reconnected to database "${mongoose.connection.name}" at ${mongoose.connection.host}`
    );
  });

  mongoose.connection.on("error", (err) => {
    const diag = diagnoseConnectionError(err);
    lastError = diag.code;
    lastErrorHint = diag.hint;
    console.error(`[MongoDB] Connection error (${diag.code}): ${diag.message}`);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("[MongoDB] Disconnected from database.");
    if (!isShuttingDown) {
      scheduleReconnect();
    }
  });
};

export const connectDB = async ({ autoReconnect = false } = {}) => {
  attachConnectionListeners();

  if (!isUriConfigured()) {
    console.warn(
      "[MongoDB] MONGODB_URI is not configured yet. Add your MongoDB Atlas or local URI in backend/.env to connect."
    );
    return false;
  }

  // Prevent duplicate connections when already connected
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  // Reuse in-flight connection attempt instead of opening parallel sockets
  if (connectPromise) {
    return connectPromise;
  }

  isShuttingDown = false;
  clearReconnectTimer();

  let shouldRetryAfterFailure = false;

  connectPromise = (async () => {
    try {
      // Safe diagnostic summary (never logs credentials or full URI)
      console.log(
        `[MongoDB] Initializing secure TLS connection (Node ${process.version}, OpenSSL ${process.versions.openssl}, Mongoose ${mongoose.version})...`
      );
      // TLS and certificate validation remain strictly enabled (default secure Atlas behavior)
     await mongoose.connect(env.mongoUri, {
  serverSelectionTimeoutMS: 15000,
});
      return true;
    } catch (error) {
      const diag = diagnoseConnectionError(error);
      lastError = diag.code;
      lastErrorHint = diag.hint;
      console.error(`[MongoDB] Failed to connect (${diag.code}): ${diag.message}`);
      console.error(`[MongoDB] Hint: ${diag.hint}`);

      if (env.isProd && !autoReconnect) {
        throw error;
      }

      if (autoReconnect) {
        shouldRetryAfterFailure = true;
      }
      return false;
    } finally {
      connectPromise = null;
    }
  })();

  const result = await connectPromise;
  if (!result && shouldRetryAfterFailure) {
    scheduleReconnect();
  }
  return result;
};

export const disconnectDB = async () => {
  isShuttingDown = true;
  clearReconnectTimer();

  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};
