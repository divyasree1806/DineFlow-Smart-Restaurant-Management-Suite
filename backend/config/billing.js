import { env } from "./env.js";

/**
 * Centralized billing configuration for DineFlow.
 * Single source of truth used by both backend endpoints and frontend preview.
 */
export const getBillingConfig = () => ({
  gstPercent: Number.isFinite(env.gstPercent) ? env.gstPercent : 5,
  serviceChargePercent: Number.isFinite(env.serviceChargePercent)
    ? env.serviceChargePercent
    : 0,
  defaultDeliveryCharge: Number.isFinite(env.defaultDeliveryCharge)
    ? env.defaultDeliveryCharge
    : 40,
  freeDeliveryMinOrder: Number.isFinite(env.freeDeliveryMinOrder)
    ? env.freeDeliveryMinOrder
    : 500,
  currency: "INR",
});
