import Razorpay from "razorpay";
import { env } from "./env.js";

export const isRazorpayConfigured = () =>
  Boolean(
    env.razorpayKeyId &&
      env.razorpayKeySecret &&
      !env.razorpayKeyId.includes("your_key_id") &&
      !env.razorpayKeySecret.includes("your_razorpay_key_secret")
  );

export const getRazorpayInstance = () => {
  if (!isRazorpayConfigured()) {
    return null;
  }

  return new Razorpay({
    key_id: env.razorpayKeyId,
    key_secret: env.razorpayKeySecret,
  });
};
