import { useCallback, useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  CalendarDays,
  ClipboardList,
  Download,
  LayoutDashboard,
  Loader2,
  Package,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Tag,
  Trash2,
  UserPlus,
  Users,
  Utensils,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api.js";
import { formatINR } from "../../utils/billing.js";
import { useAuth } from "../../context/AuthContext.jsx";

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "reservations", label: "Reservations", icon: CalendarDays },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "tables", label: "Tables & QR", icon: QrCode },
  { id: "staff", label: "Users & Staff", icon: Users },
  { id: "inventory", label: "Inventory", icon: Package },
  { id: "coupons", label: "Coupons", icon: Tag },
  { id: "menu", label: "Menu", icon: Utensils },
];

function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");
  const [loading, setLoading] = useState(true);

  const [overview, setOverview] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [qrPreview, setQrPreview] = useState(null);

  const [staffForm, setStaffForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    role: "waiter",
  });
  const [tableForm, setTableForm] = useState({
    tableNumber: "",
    capacity: 4,
    location: "Main Hall",
  });

  const loadTab = useCallback(async () => {
    setLoading(true);
    try {
      const ovRes = await api.get("/admin/overview");
      setOverview(ovRes.data);

      if (tab === "reservations") {
        const r = await api.get("/reservations");
        setReservations(r.data?.data || []);
      } else if (tab === "orders") {
        const o = await api.get("/orders");
        setOrders(o.data?.data || []);
      } else if (tab === "tables") {
        const t = await api.get("/tables");
        setTables(t.data?.data || []);
      } else if (tab === "staff") {
        const u = await api.get("/users/admin/all");
        setUsersList(u.data?.data || []);
      } else if (tab === "inventory") {
        const i = await api.get("/inventory");
        setInventory(i.data?.data || []);
      } else if (tab === "coupons") {
        const c = await api.get("/coupons/active");
        setCoupons(c.data?.data || []);
      } else if (tab === "menu") {
        const m = await api.get("/menu");
        setMenuItems(m.data?.data || []);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to load admin data.", {
        style: toastStyle,
      });
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    loadTab();
  }, [loadTab]);

  const handleExportCsv = async () => {
    try {
      const res = await api.get("/admin/reports/orders.csv", { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = "dineflow-orders-report.csv";
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV report downloaded!", { style: toastStyle });
    } catch {
      toast.error("Could not export CSV report.", { style: toastStyle });
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/admin/staff", staffForm);
      toast.success(data?.message || "Staff account created!", { style: toastStyle });
      setStaffForm({ name: "", email: "", mobile: "", password: "", role: "waiter" });
      await loadTab();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not create staff.", {
        style: toastStyle,
      });
    }
  };

  const handleChangeRole = async (userId, role) => {
    try {
      await api.patch(`/users/admin/${userId}/role`, { role });
      toast.success(`Role updated to ${role}.`, { style: toastStyle });
      await loadTab();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Role update failed.", { style: toastStyle });
    }
  };

  const handleReservationAction = async (id, status) => {
    try {
      await api.patch(`/reservations/${id}`, { status });
      toast.success(`Reservation marked as ${status}.`, { style: toastStyle });
      await loadTab();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Action failed.", { style: toastStyle });
    }
  };

  const handleCreateTable = async (e) => {
    e.preventDefault();
    try {
      await api.post("/tables", tableForm);
      toast.success(`Table ${tableForm.tableNumber.toUpperCase()} added!`, { style: toastStyle });
      setTableForm({ tableNumber: "", capacity: 4, location: "Main Hall" });
      await loadTab();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to add table.", { style: toastStyle });
    }
  };

  const handleGenerateQr = async (tableId) => {
    try {
      const { data } = await api.get(`/tables/${tableId}/qr`);
      setQrPreview(data);
    } catch {
      toast.error("Could not generate QR code.", { style: toastStyle });
    }
  };

  const handleOrderStatus = async (id, status) => {
    try {
      await api.patch(`/orders/${id}/status`, { status });
      toast.success(`Order updated to ${status}.`, { style: toastStyle });
      await loadTab();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update order.", { style: toastStyle });
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      await api.put(`/menu/${item._id}`, { availability: !item.availability });
      toast.success(`${item.name} availability updated.`, { style: toastStyle });
      await loadTab();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to update item.", { style: toastStyle });
    }
  };

  const kpis = overview?.kpis || {};

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.22em] text-gold-400 mb-1">
              <ShieldCheck className="w-4 h-4" /> Administrator Portal
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold">
              DineFlow Control Center — {user?.name}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gold-400 text-charcoal-950 text-xs font-bold hover:bg-gold-500"
            >
              <Download className="w-3.5 h-3.5" /> Export Orders CSV
            </button>
            <button
              type="button"
              onClick={loadTab}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 hover:border-gold-400 text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold border transition-all ${
                tab === id
                  ? "bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 border-transparent"
                  : "bg-charcoal-900 border-white/15 text-cream-100 hover:border-gold-400/50"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-gold-400" />
          </div>
        ) : tab === "overview" ? (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Total Revenue", val: formatINR(kpis.totalRevenue || 0), color: "text-gold-400" },
                { label: "Total Orders", val: kpis.totalOrders ?? 0, color: "text-white" },
                { label: "Pending Orders", val: kpis.pendingOrders ?? 0, color: "text-spice-400" },
                { label: "Completed Orders", val: kpis.completedOrders ?? 0, color: "text-emerald-400" },
                { label: "Customers", val: kpis.totalCustomers ?? 0, color: "text-sky-300" },
                { label: "Staff Accounts", val: kpis.totalStaff ?? 0, color: "text-amber-300" },
                { label: "Reservations (Pending)", val: `${kpis.totalReservations ?? 0} (${kpis.pendingReservations ?? 0})`, color: "text-gold-300" },
                { label: "Low-Stock Alerts", val: kpis.lowStockCount ?? 0, color: kpis.lowStockCount > 0 ? "text-red-400" : "text-emerald-400" },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl bg-charcoal-900 border border-white/10 p-5"
                >
                  <p className="text-xs text-cream-200/65">{card.label}</p>
                  <p className={`text-2xl font-bold mt-1.5 ${card.color}`}>{card.val}</p>
                </div>
              ))}
            </div>

            <div className="rounded-3xl bg-charcoal-900 border border-white/10 p-6">
              <h2 className="font-display text-xl font-bold mb-4">Daily Sales Revenue (INR)</h2>
              {overview?.charts?.dailySales?.length ? (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.charts.dailySales}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2A2A32" />
                      <XAxis dataKey="date" stroke="#ECE1CD" fontSize={12} />
                      <YAxis stroke="#ECE1CD" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          background: "#141417",
                          border: "1px solid #C9951F",
                          borderRadius: "12px",
                        }}
                      />
                      <Bar dataKey="revenue" fill="#E5B23A" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-sm text-cream-200/60 py-10 text-center">
                  Sales chart populates automatically as orders are placed.
                </p>
              )}
            </div>
          </div>
        ) : tab === "reservations" ? (
          <div className="space-y-3">
            {reservations.map((r) => (
              <div
                key={r._id}
                className="rounded-2xl bg-charcoal-900 border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="font-mono font-bold text-gold-400 text-sm">
                    {r.reservationCode} · Table {r.tableNumber}
                  </p>
                  <p className="text-sm font-semibold text-white">
                    {r.name} · {r.mobile} · {r.email}
                  </p>
                  <p className="text-xs text-cream-200/70">
                    {r.date} at {r.timeSlot} · {r.guests} guests · Status: <strong>{r.status}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {["Confirmed", "Rejected", "Completed", "Cancelled"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={r.status === st}
                      onClick={() => handleReservationAction(r._id, st)}
                      className="px-3 py-1.5 rounded-full text-xs font-bold border border-white/15 bg-charcoal-950 hover:border-gold-400 disabled:opacity-40"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : tab === "orders" ? (
          <div className="space-y-3">
            {orders.map((o) => (
              <div
                key={o._id}
                className="rounded-2xl bg-charcoal-900 border border-white/10 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div>
                  <p className="font-mono font-bold text-gold-400 text-sm">
                    {o.orderNumber} · {o.orderType.toUpperCase()}
                  </p>
                  <p className="text-sm text-white">
                    {o.customerInfo?.name} · {formatINR(o.billing?.finalTotal || 0, { showDecimals: true })} ·{" "}
                    <span className="text-emerald-400 uppercase text-xs font-bold">
                      {o.paymentStatus}
                    </span>
                  </p>
                  <p className="text-xs text-cream-200/70">
                    Status: <strong>{o.status}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {["Confirmed", "Preparing", "Ready", "Completed", "Cancelled"].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={o.status === st}
                      onClick={() => handleOrderStatus(o._id, st)}
                      className="px-3 py-1 rounded-full text-xs font-semibold border border-white/15 bg-charcoal-950 hover:border-gold-400 disabled:opacity-40"
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : tab === "tables" ? (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateTable}
              className="rounded-2xl bg-charcoal-900 border border-white/10 p-5 flex flex-wrap gap-3 items-end"
            >
              <input
                type="text"
                required
                placeholder="Table # (e.g., T11)"
                value={tableForm.tableNumber}
                onChange={(e) => setTableForm((p) => ({ ...p, tableNumber: e.target.value }))}
                className="rounded-xl bg-charcoal-950 border border-white/15 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="number"
                min={1}
                max={20}
                value={tableForm.capacity}
                onChange={(e) => setTableForm((p) => ({ ...p, capacity: Number(e.target.value) }))}
                className="w-24 rounded-xl bg-charcoal-950 border border-white/15 px-3.5 py-2 text-sm text-white"
              />
              <input
                type="text"
                placeholder="Location"
                value={tableForm.location}
                onChange={(e) => setTableForm((p) => ({ ...p, location: e.target.value }))}
                className="rounded-xl bg-charcoal-950 border border-white/15 px-3.5 py-2 text-sm text-white"
              />
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-gold-400 text-charcoal-950 text-xs font-bold"
              >
                Add Table
              </button>
            </form>

            {qrPreview && (
              <div className="rounded-2xl bg-charcoal-900 border border-gold-400/40 p-6 flex flex-col sm:flex-row items-center gap-6">
                <img src={qrPreview.qrDataUrl} alt={qrPreview.tableNumber} className="w-40 h-40 rounded-xl" />
                <div className="space-y-2 text-xs">
                  <h3 className="font-display text-xl font-bold text-gold-400">
                    Table {qrPreview.tableNumber} QR Menu
                  </h3>
                  <p className="text-cream-200/75 break-all">{qrPreview.qrUrl}</p>
                  <a
                    href={qrPreview.qrDataUrl}
                    download={`dineflow-table-${qrPreview.tableNumber}.png`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-400 text-charcoal-950 font-bold"
                  >
                    <Download className="w-3.5 h-3.5" /> Download QR PNG
                  </a>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {tables.map((t) => (
                <div key={t._id} className="rounded-2xl bg-charcoal-900 border border-white/10 p-4 space-y-2">
                  <p className="font-display text-xl font-bold">{t.tableNumber}</p>
                  <p className="text-xs text-cream-200/70">
                    {t.capacity} seats · {t.location} · {t.status}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleGenerateQr(t._id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-gold-400 hover:underline"
                  >
                    <QrCode className="w-3.5 h-3.5" /> View QR Code
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : tab === "staff" ? (
          <div className="space-y-6">
            <form
              onSubmit={handleCreateStaff}
              className="rounded-2xl bg-charcoal-900 border border-gold-500/25 p-6 space-y-4"
            >
              <h2 className="font-display text-xl font-bold flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-gold-400" />
                Create Staff or Admin Account
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={staffForm.name}
                  onChange={(e) => setStaffForm((p) => ({ ...p, name: e.target.value }))}
                  className="rounded-xl bg-charcoal-950 border border-white/15 px-3 py-2 text-sm text-white"
                />
                <input
                  type="email"
                  required
                  placeholder="Email"
                  value={staffForm.email}
                  onChange={(e) => setStaffForm((p) => ({ ...p, email: e.target.value }))}
                  className="rounded-xl bg-charcoal-950 border border-white/15 px-3 py-2 text-sm text-white"
                />
                <input
                  type="tel"
                  required
                  placeholder="10-digit Mobile"
                  value={staffForm.mobile}
                  onChange={(e) => setStaffForm((p) => ({ ...p, mobile: e.target.value }))}
                  className="rounded-xl bg-charcoal-950 border border-white/15 px-3 py-2 text-sm text-white"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Password (8+)"
                  value={staffForm.password}
                  onChange={(e) => setStaffForm((p) => ({ ...p, password: e.target.value }))}
                  className="rounded-xl bg-charcoal-950 border border-white/15 px-3 py-2 text-sm text-white"
                />
                <select
                  value={staffForm.role}
                  onChange={(e) => setStaffForm((p) => ({ ...p, role: e.target.value }))}
                  className="rounded-xl bg-charcoal-950 border border-white/15 px-3 py-2 text-sm text-white"
                >
                  <option value="waiter">Waiter</option>
                  <option value="kitchen">Kitchen Staff</option>
                  <option value="delivery">Delivery Staff</option>
                  <option value="admin">Administrator</option>
                  <option value="customer">Customer</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-gold-400 text-charcoal-950 text-xs font-bold"
              >
                Create Account
              </button>
            </form>

            <div className="space-y-2">
              {usersList.map((u) => (
                <div
                  key={u.id}
                  className="rounded-2xl bg-charcoal-900 border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-white">{u.name}</p>
                    <p className="text-xs text-cream-200/70">
                      {u.email} · {u.mobile}
                    </p>
                  </div>
                  <select
                    value={u.role}
                    onChange={(e) => handleChangeRole(u.id, e.target.value)}
                    className="rounded-full bg-charcoal-950 border border-white/15 px-3 py-1.5 text-xs font-bold text-gold-400 uppercase"
                  >
                    {["customer", "waiter", "kitchen", "delivery", "admin"].map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>
        ) : tab === "inventory" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {inventory.map((i) => (
              <div
                key={i._id}
                className={`rounded-2xl bg-charcoal-900 border p-5 space-y-1.5 ${
                  i.isLowStock ? "border-red-500/50" : "border-white/10"
                }`}
              >
                <div className="flex justify-between items-center">
                  <p className="font-bold text-white">{i.name}</p>
                  {i.isLowStock && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-400">
                      <AlertTriangle className="w-3 h-3" /> LOW STOCK
                    </span>
                  )}
                </div>
                <p className="text-sm text-gold-400 font-semibold">
                  {i.quantity} {i.unit} <span className="text-xs text-cream-200/60">(min {i.minStockLevel})</span>
                </p>
                <p className="text-xs text-cream-200/60">Supplier: {i.supplier || "—"}</p>
              </div>
            ))}
          </div>
        ) : tab === "coupons" ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {coupons.map((c) => (
              <div key={c.code} className="rounded-2xl bg-charcoal-900 border border-emerald-500/30 p-5 space-y-1">
                <p className="font-mono font-bold text-emerald-400 text-lg">{c.code}</p>
                <p className="text-xs text-cream-200/80">{c.description}</p>
                <p className="text-[11px] text-gold-400">
                  Min Order: {formatINR(c.minOrderAmount || 0)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {menuItems.map((m) => (
              <div key={m._id} className="rounded-2xl bg-charcoal-900 border border-white/10 p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-white truncate">{m.name}</p>
                  <p className="text-xs text-gold-400">{formatINR(m.price)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleAvailability(m)}
                  className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold ${
                    m.availability
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-red-500/15 text-red-300"
                  }`}
                >
                  {m.availability ? "Available" : "Unavailable"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default AdminDashboard;
