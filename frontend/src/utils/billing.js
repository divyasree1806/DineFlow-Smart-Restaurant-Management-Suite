/**
 * Centralized bill calculation utility for DineFlow.
 *
 * Rules:
 * - Item Total = sum(item.price * item.quantity)
 * - Discount is subtracted from Item Total (clamped so Subtotal >= 0)
 * - GST is applied ONCE on the discounted Subtotal (never double-counted)
 * - Delivery Charge applies only to Home Delivery orders when Subtotal > 0
 *   and below freeDeliveryMinOrder; Dine-in orders always have ₹0 delivery fee.
 * - All monetary figures are rounded to 2 decimal places (INR).
 */

export const DEFAULT_BILLING_CONFIG = {
  gstPercent: 5,
  serviceChargePercent: 0,
  defaultDeliveryCharge: 40,
  freeDeliveryMinOrder: 500,
  currency: "INR",
};

const roundCurrency = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const formatINR = (amount, { showDecimals = false } = {}) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(Number.isFinite(Number(amount)) ? Number(amount) : 0);

export const calculateBill = ({
  items = [],
  orderType = "delivery",
  discountAmount = 0,
  config = DEFAULT_BILLING_CONFIG,
} = {}) => {
  const safeConfig = { ...DEFAULT_BILLING_CONFIG, ...(config || {}) };

  const totalQuantity = items.reduce(
    (sum, item) => sum + Math.max(0, Number(item.quantity) || 0),
    0
  );

  const itemTotal = roundCurrency(
    items.reduce(
      (sum, item) =>
        sum + Math.max(0, Number(item.price) || 0) * Math.max(0, Number(item.quantity) || 0),
      0
    )
  );

  const appliedDiscount = roundCurrency(
    Math.min(itemTotal, Math.max(0, Number(discountAmount) || 0))
  );

  // Discounted subtotal before tax
  const subtotal = roundCurrency(Math.max(0, itemTotal - appliedDiscount));

  // GST applied ONCE on discounted subtotal
  const gstPercent = Math.max(0, Number(safeConfig.gstPercent) || 0);
  const gstAmount = subtotal > 0 ? roundCurrency((subtotal * gstPercent) / 100) : 0;

  // Optional service charge (default 0%)
  const serviceChargePercent = Math.max(0, Number(safeConfig.serviceChargePercent) || 0);
  const serviceCharge =
    subtotal > 0 ? roundCurrency((subtotal * serviceChargePercent) / 100) : 0;

  // Delivery charge logic
  const isDelivery = orderType === "delivery";
  const freeThreshold = Math.max(0, Number(safeConfig.freeDeliveryMinOrder) || 0);
  const baseDeliveryFee = Math.max(0, Number(safeConfig.defaultDeliveryCharge) || 0);

  let deliveryCharge = 0;
  let isFreeDelivery = false;
  let amountForFreeDelivery = 0;

  if (isDelivery && subtotal > 0) {
    if (freeThreshold > 0 && subtotal >= freeThreshold) {
      deliveryCharge = 0;
      isFreeDelivery = true;
    } else {
      deliveryCharge = roundCurrency(baseDeliveryFee);
      amountForFreeDelivery = roundCurrency(Math.max(0, freeThreshold - subtotal));
    }
  }

  const finalTotal = roundCurrency(subtotal + gstAmount + serviceCharge + deliveryCharge);

  return {
    totalQuantity,
    itemTotal,
    discountAmount: appliedDiscount,
    subtotal,
    gstPercent,
    gstAmount,
    serviceChargePercent,
    serviceCharge,
    deliveryCharge,
    isFreeDelivery,
    freeDeliveryMinOrder: freeThreshold,
    amountForFreeDelivery,
    finalTotal,
    orderType,
    currency: safeConfig.currency || "INR",
  };
};
