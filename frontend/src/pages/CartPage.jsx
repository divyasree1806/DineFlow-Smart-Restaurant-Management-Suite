import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  CheckCircle2,
  Minus,
  Plus,
  Receipt,
  ShoppingBag,
  Trash2,
  Utensils,
} from "lucide-react";
import toast from "react-hot-toast";
import { useCart } from "../context/CartContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import CouponBox from "../components/CouponBox.jsx";
import { getCategoryFallbackImage, getCategoryI18nKey } from "../data/menuCatalog.js";
import { formatINR } from "../utils/billing.js";

function CartPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const {
    items,
    orderType,
    setOrderType,
    coupon,
    bill,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const [confirmClear, setConfirmClear] = useState(false);

  const handleCheckout = () => {
    if (!isAuthenticated) {
      toast(t("auth.loginToCheckout"), {
        icon: "🔐",
        style: {
          background: "#1E1E24",
          color: "#FDFBF7",
          border: "1px solid rgba(244, 201, 93, 0.4)",
        },
      });
      navigate("/login", { state: { from: "/checkout" } });
      return;
    }

    navigate("/checkout");
  };

  const handleClearCart = () => {
    clearCart();
    setConfirmClear(false);
    toast.success(t("cart.clearedToast"), {
      style: {
        background: "#1E1E24",
        color: "#FDFBF7",
        border: "1px solid rgba(244, 201, 93, 0.35)",
      },
    });
  };

  const freeDeliveryPercent =
    bill.freeDeliveryMinOrder > 0
      ? Math.min(100, (bill.subtotal / bill.freeDeliveryMinOrder) * 100)
      : 100;

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-32 sm:pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400 mb-2">
              {t("cart.eyebrow")}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-white">
              {t("cart.title")}
              {bill.totalQuantity > 0 && (
                <span className="ml-3 text-lg font-sans font-semibold text-gold-400">
                  ({bill.totalQuantity}{" "}
                  {bill.totalQuantity === 1 ? t("cart.item") : t("cart.items")})
                </span>
              )}
            </h1>
          </div>

          {items.length > 0 && (
            <div className="flex items-center gap-2">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-red-400/35 text-red-300 hover:bg-red-500/10 text-xs font-semibold transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t("cart.clearCart")}
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/15 border border-red-400/40 text-xs">
                  <span className="text-red-200">{t("cart.confirmClear")}</span>
                  <button
                    type="button"
                    onClick={handleClearCart}
                    className="px-2.5 py-1 rounded-full bg-red-500 text-white font-bold hover:bg-red-600"
                  >
                    {t("cart.yes")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2 py-1 text-cream-100 hover:text-white"
                  >
                    {t("cart.cancel")}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Empty Cart State */}
        {items.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-lg mx-auto text-center rounded-3xl bg-charcoal-900 border border-white/10 px-8 py-16 shadow-2xl"
          >
            <div className="w-20 h-20 rounded-full bg-gold-500/10 border border-gold-400/30 text-gold-400 flex items-center justify-center mx-auto mb-6">
              <ShoppingBag className="w-9 h-9" />
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-3">
              {t("cart.emptyTitle")}
            </h2>
            <p className="text-cream-200/70 text-sm sm:text-base mb-8">
              {t("cart.emptySubtitle")}
            </p>
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-sm shadow-glow hover:brightness-110 transition-all"
            >
              <Utensils className="w-4 h-4" />
              {t("cart.continueShopping")}
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Cart Items */}
            <div className="lg:col-span-8 space-y-4">
              {/* Dine-In / Home Delivery Toggle */}
              <div className="rounded-2xl bg-charcoal-900 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <span className="text-xs font-bold uppercase tracking-[0.18em] text-gold-400">
                  {t("cart.orderTypeLabel")}
                </span>
                <div className="inline-flex rounded-full bg-charcoal-950 p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setOrderType("delivery")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                      orderType === "delivery"
                        ? "bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 shadow"
                        : "text-cream-200/75 hover:text-white"
                    }`}
                  >
                    <Bike className="w-3.5 h-3.5" />
                    {t("cart.homeDelivery")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderType("dine-in")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                      orderType === "dine-in"
                        ? "bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 shadow"
                        : "text-cream-200/75 hover:text-white"
                    }`}
                  >
                    <Utensils className="w-3.5 h-3.5" />
                    {t("cart.dineIn")}
                  </button>
                </div>
              </div>

              {/* Free Delivery Progress Bar */}
              {orderType === "delivery" && bill.freeDeliveryMinOrder > 0 && (
                <div className="rounded-2xl bg-charcoal-900 border border-gold-500/20 p-4">
                  <div className="flex items-center justify-between text-xs mb-2">
                    {bill.isFreeDelivery ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        {t("cart.freeDeliveryUnlocked")}
                      </span>
                    ) : (
                      <span className="text-cream-100/90">
                        {t("cart.addMoreForFreeDelivery", {
                          amount: formatINR(bill.amountForFreeDelivery),
                        })}
                      </span>
                    )}
                    <span className="text-gold-400 font-semibold">
                      {Math.round(freeDeliveryPercent)}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-charcoal-950 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        bill.isFreeDelivery
                          ? "bg-emerald-500"
                          : "bg-gradient-to-r from-gold-400 to-spice-500"
                      }`}
                      style={{ width: `${freeDeliveryPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Cart Item Rows */}
              <AnimatePresence initial={false}>
                {items.map((item) => {
                  const isVeg = item.foodType !== "non-veg";
                  const lineTotal = Number(item.price) * Number(item.quantity);

                  return (
                    <motion.article
                      key={item.cartKey}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -30 }}
                      className="rounded-2xl bg-charcoal-900 border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5 hover:border-gold-400/35 transition-colors"
                    >
                      <div className="w-full sm:w-28 h-40 sm:h-28 rounded-xl overflow-hidden bg-charcoal-950 shrink-0">
                        <img
                          src={item.image || getCategoryFallbackImage(item.category)}
                          alt={item.name}
                          onError={(e) => {
                            e.currentTarget.src = getCategoryFallbackImage(item.category);
                          }}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span
                                className={`w-4 h-4 rounded-sm bg-white border flex items-center justify-center shrink-0 ${
                                  isVeg ? "border-emerald-600" : "border-red-600"
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    isVeg ? "bg-emerald-600" : "bg-red-600"
                                  }`}
                                />
                              </span>
                              <span className="text-[11px] uppercase tracking-wider text-cream-200/60">
                                {t(getCategoryI18nKey(item.category))}
                              </span>
                            </div>
                            <h3 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                              {item.name}
                            </h3>
                            <p className="text-xs text-cream-200/65 mt-0.5">
                              {formatINR(item.price)} {t("cart.each")}
                            </p>
                            {item.specialInstructions && (
                              <p className="mt-2 inline-block px-2.5 py-1 rounded-lg bg-gold-500/10 border border-gold-400/20 text-xs text-gold-300">
                                “{item.specialInstructions}”
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => removeFromCart(item.cartKey)}
                            aria-label={`${t("cart.remove")} ${item.name}`}
                            className="p-2 rounded-full text-cream-200/50 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-white/10">
                          <div className="inline-flex items-center rounded-full bg-charcoal-950 border border-white/15 p-1">
                            <button
                              type="button"
                              aria-label={t("cart.decreaseQty")}
                              onClick={() =>
                                updateQuantity(item.cartKey, item.quantity - 1)
                              }
                              className="w-7 h-7 rounded-full hover:bg-white/10 text-white flex items-center justify-center"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-3 text-sm font-bold text-white">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={t("cart.increaseQty")}
                              onClick={() =>
                                updateQuantity(item.cartKey, item.quantity + 1)
                              }
                              className="w-7 h-7 rounded-full hover:bg-white/10 text-white flex items-center justify-center"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="text-lg font-bold text-gold-400">
                            {formatINR(lineTotal)}
                          </span>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>

              <div className="pt-2">
                <Link
                  to="/menu"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-gold-400 hover:text-gold-300 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {t("cart.continueShopping")}
                </Link>
              </div>
            </div>

            {/* Right Column: Centralized Bill Summary */}
            <aside className="lg:col-span-4 lg:sticky lg:top-28">
              <div className="rounded-3xl bg-charcoal-900 border border-gold-500/25 p-6 shadow-2xl">
                <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-white/10">
                  <Receipt className="w-5 h-5 text-gold-400" />
                  <h2 className="font-display text-2xl font-bold text-white">
                    {t("billing.summaryTitle")}
                  </h2>
                </div>

                <div className="mb-5">
                  <CouponBox />
                </div>

                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between text-cream-200/80">
                    <dt>{t("billing.totalItems")}</dt>
                    <dd className="font-semibold text-white">
                      {bill.totalQuantity}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between text-cream-200/80">
                    <dt>{t("billing.itemTotal")}</dt>
                    <dd className="font-medium text-white">
                      {formatINR(bill.itemTotal, { showDecimals: true })}
                    </dd>
                  </div>

                  {bill.discountAmount > 0 && (
                    <div className="flex items-center justify-between text-emerald-400">
                      <dt>
                        {t("billing.discount")}
                        {coupon?.code ? ` (${coupon.code})` : ""}
                      </dt>
                      <dd className="font-semibold">
                        − {formatINR(bill.discountAmount, { showDecimals: true })}
                      </dd>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-cream-100 pt-2 border-t border-white/10">
                    <dt className="font-semibold">{t("billing.subtotal")}</dt>
                    <dd className="font-semibold">
                      {formatINR(bill.subtotal, { showDecimals: true })}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between text-cream-200/80">
                    <dt>
                      {t("billing.gst")} ({bill.gstPercent}%)
                    </dt>
                    <dd className="font-medium text-white">
                      {formatINR(bill.gstAmount, { showDecimals: true })}
                    </dd>
                  </div>

                  {bill.serviceCharge > 0 && (
                    <div className="flex items-center justify-between text-cream-200/80">
                      <dt>
                        {t("billing.serviceCharge")} ({bill.serviceChargePercent}%)
                      </dt>
                      <dd className="font-medium text-white">
                        {formatINR(bill.serviceCharge, { showDecimals: true })}
                      </dd>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-cream-200/80">
                    <dt>{t("billing.deliveryCharge")}</dt>
                    <dd className="font-semibold">
                      {orderType === "dine-in" || bill.isFreeDelivery ? (
                        <span className="text-emerald-400">{t("billing.free")}</span>
                      ) : (
                        formatINR(bill.deliveryCharge, { showDecimals: true })
                      )}
                    </dd>
                  </div>
                </dl>

                {/* Final Payable Total */}
                <div className="mt-5 pt-5 border-t border-gold-500/30 flex items-center justify-between">
                  <span className="font-display text-lg font-bold text-white">
                    {t("billing.finalAmount")}
                  </span>
                  <span className="text-2xl font-bold text-gold-400">
                    {formatINR(bill.finalTotal, { showDecimals: true })}
                  </span>
                </div>

                <p className="text-[11px] text-cream-200/50 mt-2">
                  {t("billing.gstNote")}
                </p>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="mt-6 w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-sm shadow-glow hover:brightness-110 active:scale-[0.98] transition-all"
                >
                  {t("cart.proceedCheckout")}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <Link
                  to="/menu"
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-white/15 text-cream-100 hover:border-gold-400/50 hover:text-gold-400 text-sm font-semibold transition-colors"
                >
                  {t("cart.continueShopping")}
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

export default CartPage;
