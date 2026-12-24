import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Receipt,
  Utensils,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api.js";
import { formatINR } from "../../utils/billing.js";

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

const FLOW_STEPS = ["Placed", "Confirmed", "Preparing", "Ready", "Completed"];

function OrderDetailsPage() {
  const { t } = useTranslation();
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data?.order || null);
      setPayments(Array.isArray(data?.payments) ? data.payments : []);
      setError("");
    } catch (err) {
      setError(err?.response?.data?.message || t("orders.loadError"));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      await api.patch(`/orders/${order._id}/cancel`);
      toast.success(t("orders.cancelledToast"), { style: toastStyle });
      await loadOrder();
    } catch (err) {
      toast.error(err?.response?.data?.message || t("auth.errors.genericError"), {
        style: toastStyle,
      });
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[80vh] bg-charcoal-950 flex items-center justify-center pt-24">
        <Loader2 className="w-7 h-7 animate-spin text-gold-400" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-[80vh] bg-charcoal-950 text-white pt-32 px-4">
        <div className="max-w-lg mx-auto rounded-3xl bg-charcoal-900 border border-white/10 p-10 text-center">
          <p className="text-red-300 mb-6">{error || t("orders.notFound")}</p>
          <Link to="/orders" className="text-gold-400 font-semibold hover:underline">
            {t("orders.title")}
          </Link>
        </div>
      </main>
    );
  }

  const currentStepIdx = FLOW_STEPS.indexOf(order.status);
  const canCancel = ["Placed", "Confirmed"].includes(order.status);

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link
              to="/orders"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-400 hover:underline mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t("orders.title")}
            </Link>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              <span className="font-mono text-gold-400">{order.orderNumber}</span>
            </h1>
            <p className="text-xs text-cream-200/70 mt-1">
              {new Date(order.createdAt).toLocaleString("en-IN")} ·{" "}
              <span className="capitalize">{order.orderType}</span>
              {order.tableNumber ? ` · Table ${order.tableNumber}` : ""}
            </p>
          </div>

          {canCancel && (
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-red-400/40 text-red-300 hover:bg-red-500/10 text-xs font-bold transition-colors disabled:opacity-60"
            >
              {cancelling ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <XCircle className="w-4 h-4" />
              )}
              {t("orders.cancelOrder")}
            </button>
          )}
        </div>

        {/* Status Progress Bar */}
        <section className="rounded-3xl bg-charcoal-900 border border-white/10 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-xl font-bold">{t("orders.orderStatus")}</h2>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                order.status === "Cancelled"
                  ? "bg-red-500/15 text-red-300"
                  : "bg-gold-500/15 text-gold-300"
              }`}
            >
              {order.status}
            </span>
          </div>

          {order.status === "Cancelled" ? (
            <p className="text-sm text-red-300">{t("orders.cancelledBanner")}</p>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {FLOW_STEPS.map((step, idx) => {
                const reached = idx <= currentStepIdx;
                return (
                  <div key={step} className="text-center">
                    <div
                      className={`h-2 rounded-full mb-2 transition-colors ${
                        reached ? "bg-gradient-to-r from-gold-400 to-spice-500" : "bg-charcoal-800"
                      }`}
                    />
                    <span
                      className={`text-[11px] font-semibold ${
                        reached ? "text-gold-400" : "text-cream-200/40"
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Items & Address */}
          <div className="lg:col-span-7 space-y-6">
            <section className="rounded-3xl bg-charcoal-900 border border-white/10 p-6">
              <h2 className="font-display text-xl font-bold mb-4 flex items-center gap-2">
                <Utensils className="w-5 h-5 text-gold-400" />
                {t("orders.orderedItems")}
              </h2>
              <ul className="divide-y divide-white/10">
                {order.items.map((item, idx) => (
                  <li key={`${item.slug}-${idx}`} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-12 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-white truncate">{item.name}</p>
                        <p className="text-xs text-cream-200/65">
                          {item.quantity} × {formatINR(item.price)}
                        </p>
                        {item.specialInstructions && (
                          <p className="text-[11px] text-gold-300 mt-0.5">
                            “{item.specialInstructions}”
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="font-bold text-gold-400 shrink-0">
                      {formatINR(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-3xl bg-charcoal-900 border border-white/10 p-6">
              <h2 className="font-display text-xl font-bold mb-3 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-spice-400" />
                {order.orderType === "delivery"
                  ? t("checkout.deliveryAddress")
                  : t("checkout.tableSelection")}
              </h2>
              {order.orderType === "delivery" && order.deliveryAddress ? (
                <div className="text-sm text-cream-200/85 space-y-1">
                  <p className="font-bold text-white">{order.deliveryAddress.fullName}</p>
                  <p>
                    {order.deliveryAddress.houseNo}, {order.deliveryAddress.street},{" "}
                    {order.deliveryAddress.city}, {order.deliveryAddress.district},{" "}
                    {order.deliveryAddress.state} — {order.deliveryAddress.pinCode}
                  </p>
                  <p className="text-xs text-gold-400">{order.deliveryAddress.mobile}</p>
                </div>
              ) : (
                <p className="text-sm text-cream-100">
                  Table: <span className="font-bold text-gold-400">{order.tableNumber || "Walk-in"}</span>
                </p>
              )}
              {order.specialInstructions && (
                <p className="mt-3 pt-3 border-t border-white/10 text-xs text-gold-300">
                  Note: {order.specialInstructions}
                </p>
              )}
            </section>
          </div>

          {/* Billing & Payment History */}
          <div className="lg:col-span-5 space-y-6">
            <section className="rounded-3xl bg-charcoal-900 border border-gold-500/25 p-6 space-y-3 text-sm">
              <h2 className="font-display text-xl font-bold pb-3 border-b border-white/10 flex items-center gap-2">
                <Receipt className="w-5 h-5 text-gold-400" />
                {t("billing.summaryTitle")}
              </h2>
              <div className="flex justify-between text-cream-200/80">
                <span>{t("billing.itemTotal")}</span>
                <span>{formatINR(order.billing.itemTotal, { showDecimals: true })}</span>
              </div>
              {order.billing.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-400 font-semibold">
                  <span>
                    {t("billing.discount")} ({order.billing.couponCode})
                  </span>
                  <span>− {formatINR(order.billing.discountAmount, { showDecimals: true })}</span>
                </div>
              )}
              <div className="flex justify-between text-white font-semibold pt-2 border-t border-white/10">
                <span>{t("billing.subtotal")}</span>
                <span>{formatINR(order.billing.subtotal, { showDecimals: true })}</span>
              </div>
              <div className="flex justify-between text-cream-200/80">
                <span>
                  {t("billing.gst")} ({order.billing.gstPercent}%)
                </span>
                <span>{formatINR(order.billing.gstAmount, { showDecimals: true })}</span>
              </div>
              <div className="flex justify-between text-cream-200/80">
                <span>{t("billing.deliveryCharge")}</span>
                <span>
                  {order.billing.deliveryCharge === 0
                    ? t("billing.free")
                    : formatINR(order.billing.deliveryCharge, { showDecimals: true })}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-gold-500/30 text-lg font-bold">
                <span>{t("billing.finalAmount")}</span>
                <span className="text-gold-400">
                  {formatINR(order.billing.finalTotal, { showDecimals: true })}
                </span>
              </div>
            </section>

            <section className="rounded-3xl bg-charcoal-900 border border-white/10 p-6 space-y-3">
              <h2 className="font-display text-xl font-bold flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-gold-400" />
                {t("orders.paymentDetails")}
              </h2>
              <p className="text-xs text-cream-200/75">
                Method: <span className="uppercase font-semibold text-white">{order.paymentMethod.replace(/_/g, " ")}</span> · Status:{" "}
                <span className="uppercase font-bold text-emerald-400">{order.paymentStatus}</span>
              </p>

              {payments.map((p) => (
                <div
                  key={p._id}
                  className="rounded-xl bg-charcoal-950 border border-white/10 p-3.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-gold-300">{p.transactionRef}</span>
                    <span className="uppercase font-bold text-cream-100">{p.status}</span>
                  </div>
                  <p className="text-cream-200/60">
                    {formatINR(p.amount, { showDecimals: true })}
                    {p.signatureVerified && (
                      <span className="ml-2 inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" /> Verified
                      </span>
                    )}
                  </p>
                  {p.failureReason && (
                    <p className="text-red-300">{p.failureReason}</p>
                  )}
                </div>
              ))}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

export default OrderDetailsPage;
