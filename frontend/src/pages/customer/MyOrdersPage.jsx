import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bike,
  ClipboardList,
  Loader2,
  Utensils,
} from "lucide-react";
import api from "../../services/api.js";
import { formatINR } from "../../utils/billing.js";

const STATUS_STYLE = {
  Placed: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  Confirmed: "bg-gold-500/15 text-gold-300 border-gold-500/30",
  Preparing: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  Ready: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  Completed: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  Cancelled: "bg-red-500/15 text-red-300 border-red-500/30",
};

const PAY_STATUS_STYLE = {
  paid: "text-emerald-400",
  pending: "text-amber-300",
  failed: "text-red-400",
  cancelled: "text-red-300",
  refunded: "text-sky-300",
};

function MyOrdersPage() {
  const { t } = useTranslation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadOrders = async () => {
      try {
        const { data } = await api.get("/orders/my-orders");
        if (active) setOrders(Array.isArray(data?.data) ? data.data : []);
      } catch (err) {
        if (active) setError(err?.response?.data?.message || t("orders.loadError"));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOrders();
    return () => {
      active = false;
    };
  }, [t]);

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400 mb-2">
              {t("orders.eyebrow")}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-white">
              {t("orders.title")}
            </h1>
          </div>

          <Link
            to="/menu"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm"
          >
            <Utensils className="w-4 h-4" />
            {t("orders.orderAgain")}
          </Link>
        </div>

        {loading ? (
          <div className="py-20 flex items-center justify-center gap-2 text-gold-400">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>{t("orders.loading")}</span>
          </div>
        ) : error ? (
          <div className="rounded-3xl bg-red-500/10 border border-red-500/35 p-8 text-center text-red-200">
            {error}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl bg-charcoal-900 border border-white/10 p-14 text-center">
            <ClipboardList className="w-12 h-12 text-gold-400/50 mx-auto mb-4" />
            <h2 className="font-display text-2xl font-bold mb-2">{t("orders.emptyTitle")}</h2>
            <p className="text-cream-200/70 text-sm mb-6">{t("orders.emptySubtitle")}</p>
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm"
            >
              {t("cart.continueShopping")}
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order, idx) => {
              const Icon = order.orderType === "delivery" ? Bike : Utensils;
              const dateText = new Date(order.createdAt).toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              });

              return (
                <motion.article
                  key={order._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="rounded-2xl bg-charcoal-900 border border-white/10 hover:border-gold-400/40 p-5 sm:p-6 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono font-bold text-gold-400 text-sm sm:text-base">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            STATUS_STYLE[order.status] || "bg-white/10 text-white"
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>

                      <p className="text-xs text-cream-200/70 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 capitalize">
                          <Icon className="w-3.5 h-3.5 text-spice-400" />
                          {order.orderType}
                        </span>
                        <span>• {dateText}</span>
                        <span>
                          • {order.items?.length || 0} {t("cart.items")}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5">
                      <div className="sm:text-right">
                        <p className="text-xl font-bold text-white">
                          {formatINR(order.billing?.finalTotal || 0, { showDecimals: true })}
                        </p>
                        <p
                          className={`text-[11px] font-semibold uppercase ${
                            PAY_STATUS_STYLE[order.paymentStatus] || "text-cream-200"
                          }`}
                        >
                          {t("orders.payment")}: {order.paymentStatus}
                        </p>
                      </div>

                      <Link
                        to={`/orders/${order._id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-gold-400/45 text-gold-400 hover:bg-gold-400 hover:text-charcoal-950 text-xs font-bold transition-colors shrink-0"
                      >
                        {t("orders.viewDetails")}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default MyOrdersPage;
