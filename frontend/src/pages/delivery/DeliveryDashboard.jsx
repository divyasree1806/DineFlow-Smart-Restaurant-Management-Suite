import { useCallback, useEffect, useState } from "react";
import { Bike, Loader2, MapPin, Phone, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api.js";
import { formatINR } from "../../utils/billing.js";
import { useAuth } from "../../context/AuthContext.jsx";

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

function DeliveryDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/delivery/orders");
      setOrders(data?.data || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not load deliveries.", {
        style: toastStyle,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const updateStatus = async (orderId, deliveryStatus) => {
    try {
      await api.patch(`/admin/delivery/${orderId}/status`, { deliveryStatus });
      toast.success(`Delivery updated to "${deliveryStatus}".`, { style: toastStyle });
      await loadDeliveries();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Status update failed.", { style: toastStyle });
    }
  };

  const active = orders.filter((o) => o.deliveryStatus !== "Delivered");
  const history = orders.filter((o) => o.deliveryStatus === "Delivered");

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-emerald-400 mb-1">
              <Bike className="w-4 h-4" /> Delivery Staff Portal
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold">
              Delivery Dispatch — {user?.name}
            </h1>
          </div>
          <button
            type="button"
            onClick={loadDeliveries}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 hover:border-emerald-400 text-xs font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 max-w-md">
          <div className="rounded-2xl bg-charcoal-900 border border-white/10 p-5">
            <p className="text-xs text-cream-200/60">Active Deliveries</p>
            <p className="text-3xl font-bold text-gold-400 mt-1">{active.length}</p>
          </div>
          <div className="rounded-2xl bg-charcoal-900 border border-white/10 p-5">
            <p className="text-xs text-cream-200/60">Delivered</p>
            <p className="text-3xl font-bold text-emerald-400 mt-1">{history.length}</p>
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl bg-charcoal-900 border border-white/10 p-14 text-center text-cream-200/70">
            No delivery orders available right now.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <article
                key={order._id}
                className="rounded-2xl bg-charcoal-900 border border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-bold text-gold-400">{order.orderNumber}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-bold">
                      {order.deliveryStatus || "Unassigned"}
                    </span>
                    <span className="text-xs text-cream-200/65">
                      {formatINR(order.billing?.finalTotal || 0, { showDecimals: true })} ·{" "}
                      {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-white flex items-center gap-2">
                    {order.customerInfo?.name}
                    <a
                      href={`tel:${order.customerInfo?.mobile}`}
                      className="inline-flex items-center gap-1 text-xs text-gold-400 hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" /> {order.customerInfo?.mobile}
                    </a>
                  </p>

                  {order.deliveryAddress && (
                    <p className="text-xs text-cream-200/80 flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-spice-400 shrink-0 mt-0.5" />
                      <span>
                        {order.deliveryAddress.houseNo}, {order.deliveryAddress.street},{" "}
                        {order.deliveryAddress.city}, {order.deliveryAddress.district},{" "}
                        {order.deliveryAddress.state} — {order.deliveryAddress.pinCode}
                      </span>
                    </p>
                  )}

                  <p className="text-xs text-cream-200/60">
                    Items: {order.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {["Picked Up", "Out for Delivery", "Delivered"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={order.deliveryStatus === st || order.deliveryStatus === "Delivered"}
                      onClick={() => updateStatus(order._id, st)}
                      className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${
                        order.deliveryStatus === st
                          ? "bg-emerald-500 text-charcoal-950 border-emerald-500"
                          : "bg-charcoal-950 border-white/15 text-cream-100 hover:border-emerald-400 disabled:opacity-40"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default DeliveryDashboard;
