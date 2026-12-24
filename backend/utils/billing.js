import { getBillingConfig } from "../config/billing.js";

export const roundCurrency = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

/**
 * Authoritative server-side bill calculation.
 * NEVER trusts prices, subtotals, discounts, or totals sent by the frontend.
 *
 * Rules:
 * - itemTotal = sum(dbPrice * quantity)
 * - discountAmount = evaluated strictly from MongoDB Coupon rules (clamped <= itemTotal)
 * - subtotal = max(0, itemTotal - discountAmount)
 * - gstAmount = rounded(subtotal * gstPercent / 100) — applied ONCE on discounted subtotal
 * - serviceCharge = rounded(subtotal * serviceChargePercent / 100)
 * - deliveryCharge = 0 for dine-in OR when subtotal >= freeDeliveryMinOrder; else defaultDeliveryCharge
 * - finalTotal = subtotal + gstAmount + serviceCharge + deliveryCharge
 */
export const calculateServerBill = ({
  verifiedItems = [],
  orderType = "delivery",
  discountAmount = 0,
  couponCode = null,
  config = getBillingConfig(),
}) => {
  const safeConfig = { ...getBillingConfig(), ...(config || {}) };

  const itemTotal = roundCurrency(
    verifiedItems.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    )
  );

  const appliedDiscount = roundCurrency(
    Math.min(itemTotal, Math.max(0, Number(discountAmount) || 0))
  );

  const subtotal = roundCurrency(Math.max(0, itemTotal - appliedDiscount));

  const gstPercent = Math.max(0, Number(safeConfig.gstPercent) || 0);
  const gstAmount = subtotal > 0 ? roundCurrency((subtotal * gstPercent) / 100) : 0;

  const serviceChargePercent = Math.max(0, Number(safeConfig.serviceChargePercent) || 0);
  const serviceCharge =
    subtotal > 0 ? roundCurrency((subtotal * serviceChargePercent) / 100) : 0;

  const isDelivery = orderType === "delivery";
  const freeThreshold = Math.max(0, Number(safeConfig.freeDeliveryMinOrder) || 0);
  const baseDeliveryFee = Math.max(0, Number(safeConfig.defaultDeliveryCharge) || 0);

  let deliveryCharge = 0;
  let isFreeDelivery = false;

  if (isDelivery && subtotal > 0) {
    if (freeThreshold > 0 && subtotal >= freeThreshold) {
      deliveryCharge = 0;
      isFreeDelivery = true;
    } else {
      deliveryCharge = roundCurrency(baseDeliveryFee);
    }
  }

  const finalTotal = roundCurrency(subtotal + gstAmount + serviceCharge + deliveryCharge);

  return {
    itemTotal,
    discountAmount: appliedDiscount,
    couponCode: appliedDiscount > 0 ? couponCode : null,
    subtotal,
    gstPercent,
    gstAmount,
    serviceChargePercent,
    serviceCharge,
    deliveryCharge,
    isFreeDelivery,
    freeDeliveryMinOrder: freeThreshold,
    finalTotal,
    amountInPaise: Math.round(finalTotal * 100),
    currency: "INR",
  };
};
