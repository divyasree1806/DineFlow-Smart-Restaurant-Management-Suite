import { useCallback, useEffect, useState } from "react";
import { ChefHat, Flame, Loader2, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

const KOT_BADGE = {
  Pending: "bg-amber-500/15 text-amber-300 border-amber-500/35",
  Preparing: "bg-orange-500/15 text-orange-300 border-orange-500/35",
  Ready: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
  Completed: "bg-sky-500/15 text-sky-300 border-sky-500/35",
};

function KitchenDashboard() {
  const { user } = useAuth();
  const [kots, setKots] = useState([]);
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadKots = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/kot", {
        params: filterStatus !== "all" ? { status: filterStatus } : {},
      });
      setKots(data?.data || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load Kitchen Order Tickets.", {
        style: toastStyle,
      });
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    loadKots();
  }, [loadKots]);

  const updateKot = async (id, status) => {
    try {
      await api.patch(`/kot/${id}/status`, { status });
      toast.success(`KOT marked as ${status}. Customer order updated!`, { style: toastStyle });
      await loadKots();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not update KOT.", { style: toastStyle });
    }
  };

  const pendingCount = kots.filter((k) => k.status === "Pending").length;
  const urgentCount = kots.filter((k) => k.priority === "urgent" && k.status !== "Completed").length;

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-spice-400 mb-1">
              <ChefHat className="w-4 h-4" /> Kitchen Staff Portal (KDS & KOT)
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold">
              Kitchen Queue — {user?.name}
            </h1>
          </div>
          <button
            type="button"
            onClick={loadKots}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 hover:border-gold-400 text-xs font-semibold"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh KOTs
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {["all", "Pending", "Preparing", "Ready", "Completed"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-4 py-2 rounded-full text-xs font-bold border capitalize transition-all ${
                  filterStatus === st
                    ? "bg-gradient-to-r from-orange-400 to-red-500 text-white border-transparent"
                    : "bg-charcoal-900 border-white/15 text-cream-100 hover:border-spice-400"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-300">
              Pending: {pendingCount}
            </span>
            <span className="px-3 py-1 rounded-full bg-red-500/15 text-red-300 inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" /> Urgent: {urgentCount}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-spice-400" />
          </div>
        ) : kots.length === 0 ? (
          <div className="rounded-3xl bg-charcoal-900 border border-white/10 p-14 text-center text-cream-200/70">
            No Kitchen Order Tickets in this queue right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {kots.map((kot) => (
              <article
                key={kot._id}
                className={`rounded-2xl bg-charcoal-900 border p-5 flex flex-col justify-between space-y-4 ${
                  kot.priority === "urgent" && kot.status !== "Completed"
                    ? "border-red-500/60 shadow-lg shadow-red-900/20"
                    : "border-white/10"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-gold-400">{kot.kotNumber}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold uppercase ${
                        KOT_BADGE[kot.status] || ""
                      }`}
                    >
                      {kot.status}
                    </span>
                  </div>

                  <p className="text-xs text-cream-200/75">
                    Order <strong className="text-white">{kot.orderNumber}</strong> ·{" "}
                    {kot.orderType === "dine-in"
                      ? `Table ${kot.tableNumber || "Walk-in"}`
                      : "Home Delivery"}
                    {kot.priority === "urgent" && (
                      <span className="ml-2 text-red-400 font-bold uppercase">● URGENT</span>
                    )}
                  </p>

                  <ul className="space-y-1.5 border-y border-white/10 py-3 text-sm">
                    {kot.items.map((item, idx) => (
                      <li key={idx} className="flex flex-col">
                        <span className="font-semibold text-white">
                          {item.quantity}× {item.name}
                        </span>
                        {item.specialInstructions && (
                          <span className="text-[11px] text-amber-300">
                            Note: {item.specialInstructions}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>

                  {kot.specialInstructions && (
                    <p className="text-xs text-amber-300 bg-amber-500/10 rounded-lg px-3 py-2">
                      Kitchen Note: {kot.specialInstructions}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {["Preparing", "Ready", "Completed"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={kot.status === st}
                      onClick={() => updateKot(kot._id, st)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-colors ${
                        kot.status === st
                          ? "bg-gold-400 text-charcoal-950 border-gold-400"
                          : "bg-charcoal-950 border-white/15 text-cream-100 hover:border-spice-400"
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

export default KitchenDashboard;
