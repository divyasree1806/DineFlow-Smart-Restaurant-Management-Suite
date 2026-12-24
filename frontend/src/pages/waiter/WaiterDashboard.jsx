import { useCallback, useEffect, useState } from "react";
import { CalendarDays, ConciergeBell, Loader2, RefreshCw, Utensils } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api.js";
import { formatINR } from "../../utils/billing.js";
import { useAuth } from "../../context/AuthContext.jsx";

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

const TABLE_COLORS = {
  available: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  occupied: "border-red-500/40 bg-red-500/10 text-red-300",
  reserved: "border-gold-500/40 bg-gold-500/10 text-gold-300",
  cleaning: "border-sky-500/40 bg-sky-500/10 text-sky-300",
};

function WaiterDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState("tables");
  const [tables, setTables] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, rRes, oRes] = await Promise.all([
        api.get("/tables"),
        api.get("/reservations?range=upcoming"),
        api.get("/orders?orderType=dine-in"),
      ]);
      setTables(tRes.data?.data || []);
      setReservations(rRes.data?.data || []);
      setOrders(oRes.data?.data || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load waiter workspace.", {
        style: toastStyle,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const updateTableStatus = async (tableId, status) => {
    try {
      await api.patch(`/tables/${tableId}`, { status });
      toast.success(`Table marked as ${status}.`, { style: toastStyle });
      await loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Update failed.", { style: toastStyle });
    }
  };

  const updateReservationStatus = async (resId, status) => {
    try {
      await api.patch(`/reservations/${resId}`, { status });
      toast.success(`Reservation updated to ${status}.`, { style: toastStyle });
      await loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Update failed.", { style: toastStyle });
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      toast.success(`Order updated to ${status}.`, { style: toastStyle });
      await loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Update failed.", { style: toastStyle });
    }
  };

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-gold-400 mb-1">
              <ConciergeBell className="w-4 h-4" /> Waiter Portal
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold">
              Welcome, {user?.name}
            </h1>
          </div>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 hover:border-gold-400 text-xs font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-charcoal-900 border border-white/10 p-5">
            <p className="text-xs text-cream-200/60">Available Tables</p>
            <p className="text-3xl font-bold text-emerald-400 mt-1">
              {tables.filter((t) => t.status === "available").length}
            </p>
          </div>
          <div className="rounded-2xl bg-charcoal-900 border border-white/10 p-5">
            <p className="text-xs text-cream-200/60">Occupied Tables</p>
            <p className="text-3xl font-bold text-red-400 mt-1">
              {tables.filter((t) => t.status === "occupied").length}
            </p>
          </div>
          <div className="rounded-2xl bg-charcoal-900 border border-white/10 p-5">
            <p className="text-xs text-cream-200/60">Upcoming Reservations</p>
            <p className="text-3xl font-bold text-gold-400 mt-1">{reservations.length}</p>
          </div>
          <div className="rounded-2xl bg-charcoal-900 border border-white/10 p-5">
            <p className="text-xs text-cream-200/60">Dine-In Orders</p>
            <p className="text-3xl font-bold text-spice-400 mt-1">{orders.length}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { id: "tables", label: "Tables", icon: Utensils },
            { id: "reservations", label: "Reservations", icon: CalendarDays },
            { id: "orders", label: "Dine-In Orders", icon: ConciergeBell },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold border transition-all ${
                tab === id
                  ? "bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 border-transparent"
                  : "bg-charcoal-900 border-white/15 text-cream-100 hover:border-gold-400/50"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-gold-400" />
          </div>
        ) : tab === "tables" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {tables.map((tbl) => (
              <div
                key={tbl._id}
                className="rounded-2xl bg-charcoal-900 border border-white/10 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-2xl font-bold">{tbl.tableNumber}</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold uppercase ${
                      TABLE_COLORS[tbl.status] || ""
                    }`}
                  >
                    {tbl.status}
                  </span>
                </div>
                <p className="text-xs text-cream-200/70">
                  {tbl.capacity} seats · {tbl.location}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {["available", "occupied", "reserved", "cleaning"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={tbl.status === st}
                      onClick={() => updateTableStatus(tbl._id, st)}
                      className={`py-1.5 rounded-lg text-[11px] font-semibold capitalize border transition-colors ${
                        tbl.status === st
                          ? "bg-white/10 border-white/20 text-white"
                          : "bg-charcoal-950 border-white/10 text-cream-200/70 hover:border-gold-400"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : tab === "reservations" ? (
          <div className="space-y-3">
            {reservations.length === 0 ? (
              <p className="text-sm text-cream-200/60 py-10 text-center">
                No upcoming reservations.
              </p>
            ) : (
              reservations.map((r) => (
                <div
                  key={r._id}
                  className="rounded-2xl bg-charcoal-900 border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-mono font-bold text-gold-400 text-sm">
                      {r.reservationCode} · Table {r.tableNumber}
                    </p>
                    <p className="font-semibold text-white mt-0.5">
                      {r.name} ({r.guests} guests) · {r.mobile}
                    </p>
                    <p className="text-xs text-cream-200/70">
                      {r.date} at {r.timeSlot} · Status: <strong>{r.status}</strong>
                    </p>
                    {r.specialRequests && (
                      <p className="text-xs text-gold-300 mt-1">Note: {r.specialRequests}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {r.status === "Pending" && (
                      <button
                        type="button"
                        onClick={() => updateReservationStatus(r._id, "Confirmed")}
                        className="px-3.5 py-1.5 rounded-full bg-emerald-500 text-charcoal-950 text-xs font-bold"
                      >
                        Confirm
                      </button>
                    )}
                    {["Pending", "Confirmed"].includes(r.status) && (
                      <button
                        type="button"
                        onClick={() => updateReservationStatus(r._id, "Completed")}
                        className="px-3.5 py-1.5 rounded-full bg-gold-400 text-charcoal-950 text-xs font-bold"
                      >
                        Seat / Complete
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <p className="text-sm text-cream-200/60 py-10 text-center">No dine-in orders yet.</p>
            ) : (
              orders.map((o) => (
                <div
                  key={o._id}
                  className="rounded-2xl bg-charcoal-900 border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="font-mono font-bold text-gold-400 text-sm">
                      {o.orderNumber} · Table {o.tableNumber || "Walk-in"}
                    </p>
                    <p className="text-xs text-cream-200/75 mt-1">
                      {o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                    </p>
                    <p className="text-xs text-gold-300 mt-1">
                      {formatINR(o.billing?.finalTotal || 0, { showDecimals: true })} · Status:{" "}
                      <strong>{o.status}</strong> · Payment: <strong>{o.paymentStatus}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {["Confirmed", "Preparing", "Ready", "Completed"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={o.status === st}
                        onClick={() => updateOrderStatus(o._id, st)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                          o.status === st
                            ? "bg-gold-400 text-charcoal-950 border-gold-400"
                            : "bg-charcoal-950 border-white/15 text-cream-100 hover:border-gold-400"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </main>
  );
}

export default WaiterDashboard;
