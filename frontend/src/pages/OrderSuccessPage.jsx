import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ClipboardList,
  Loader2,
  Receipt,
  Utensils,
} from "lucide-react";
import api from "../services/api.js";
import { formatINR } from "../utils/billing.js";

function OrderSuccessPage() {
  const { t } = useTranslation();
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadOrder = async () => {
      try {
        const { data } = await api.get(`/orders/${orderId}`);
        if (active && data?.order) setOrder(data.order);
      } catch (err) {
        if (active) setError(err?.response?.data?.message || t("orders.loadError"));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOrder();
    return () => {
      active = false;
    };
  }, [orderId, t]);

  if (loading) {
    return (
      <div className="min-h-[80vh] bg-charcoal-950 flex items-center justify-center pt-20">
        <Loader2 className="w-7 h-7 animate-spin text-gold-400" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-[80vh] bg-charcoal-950 text-white flex items-center justify-center px-4 pt-24">
        <div className="max-w-md w-full text-center bg-charcoal-900 border border-white/10 rounded-3xl p-8">
          <p className="text-red-300 mb-6">{error || t("orders.notFound")}</p>
          <Link to="/orders" className="text-gold-400 font-semibold hover:underline">
            {t("orders.title")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-24 px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="max-w-2xl mx-auto rounded-3xl bg-charcoal-900 border border-gold-500/30 p-8 sm:p-10 shadow-2xl text-center"
      >
        <span className="w-20 h-20 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-10 h-10" />
        </span>

        <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400 mb-2">
          {t("orderSuccess.eyebrow")}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-2">
          {t("orderSuccess.title")}
        </h1>
        <p className="text-cream-200/75 text-sm mb-6">{t("orderSuccess.subtitle")}</p>

        <div className="inline-flex flex-col sm:flex-row items-center gap-3 px-6 py-3.5 rounded-2xl bg-charcoal-950 border border-gold-400/35 mb-8">
          <span className="text-xs uppercase tracking-widest text-cream-200/60">
            {t("orders.orderId")}
          </span>
          <span className="font-mono text-lg font-bold text-gold-400">
            {order.orderNumber}
          </span>
        </div>

        <div className="text-left rounded-2xl bg-charcoal-950/70 border border-white/10 p-5 mb-8 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-cream-200/70">{t("cart.orderTypeLabel")}</span>
            <span className="font-semibold capitalize">{order.orderType}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-cream-200/70">{t("orders.orderStatus")}</span>
            <span className="font-semibold text-gold-400">{order.status}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-cream-200/70">{t("orders.paymentStatus")}</span>
            <span className="font-semibold capitalize text-emerald-400">
              {order.paymentStatus}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-white/10 text-base font-bold">
            <span>{t("billing.finalAmount")}</span>
            <span className="text-gold-400">
              {formatINR(order.billing.finalTotal, { showDecimals: true })}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to={`/orders/${order._id}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm"
          >
            <Receipt className="w-4 h-4" />
            {t("orders.viewDetails")}
          </Link>
          <Link
            to="/orders"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-white/15 hover:border-gold-400/50 text-sm font-semibold"
          >
            <ClipboardList className="w-4 h-4 text-gold-400" />
            {t("orders.title")}
          </Link>
          <Link
            to="/menu"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-white/15 hover:border-gold-400/50 text-sm font-semibold"
          >
            <Utensils className="w-4 h-4 text-spice-400" />
            {t("cart.continueShopping")}
          </Link>
        </div>
      </motion.div>
    </main>
  );
}

export default OrderSuccessPage;
