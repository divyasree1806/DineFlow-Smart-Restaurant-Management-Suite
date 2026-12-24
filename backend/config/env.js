import dotenv from "dotenv";

dotenv.config();

const parseOrigins = (value) => {
  if (!value) {
    return ["http://localhost:5173"];
  }
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  corsOrigins: parseOrigins(process.env.CORS_ORIGINS || process.env.CLIENT_URL),
  mongoUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "",
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",
  smtpHost: process.env.SMTP_HOST || "",
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpUser: process.env.SMTP_USER || "",
  smtpPass: process.env.SMTP_PASS || "",
  emailFrom: process.env.EMAIL_FROM || "DineFlow <no-reply@dineflow.app>",
  restaurantName:
    process.env.RESTAURANT_NAME || "DineFlow – Smart Restaurant Management Suite",
  gstPercent: Number(process.env.GST_PERCENT ?? 5),
  serviceChargePercent: Number(process.env.SERVICE_CHARGE_PERCENT ?? 0),
  defaultDeliveryCharge: Number(process.env.DEFAULT_DELIVERY_CHARGE ?? 40),
  freeDeliveryMinOrder: Number(process.env.FREE_DELIVERY_MIN_ORDER ?? 500),
};
