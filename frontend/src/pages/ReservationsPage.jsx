import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  Search,
  Users,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import AmbientVideoBackground from "../components/AmbientVideoBackground.jsx";
import { isValidEmail, isValidMobile, normalizeMobile } from "../utils/validation.js";

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

const getTodayStr = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
};

const STATUS_BADGE = {
  Pending: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  Confirmed: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  Rejected: "bg-red-500/15 text-red-300 border-red-500/30",
  Cancelled: "bg-red-500/15 text-red-200 border-red-400/25",
  Completed: "bg-sky-500/15 text-sky-300 border-sky-500/30",
};

function ReservationsPage() {
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const today = getTodayStr();

  const [form, setForm] = useState({
    name: user?.name || "",
    mobile: user?.mobile || "",
    email: user?.email || "",
    date: today,
    timeSlot: "18:30",
    guests: 2,
    tableId: "",
    specialRequests: "",
  });

  const [slots, setSlots] = useState([]);
  const [tables, setTables] = useState([]);
  const [availLoading, setAvailLoading] = useState(false);
  const [availError, setAvailError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [confirmed, setConfirmed] = useState(null);

  const [myReservations, setMyReservations] = useState([]);
  const [myLoading, setMyLoading] = useState(false);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupError, setLookupError] = useState("");

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || user.name || "",
        mobile: prev.mobile || user.mobile || "",
        email: prev.email || user.email || "",
      }));
    }
  }, [user]);

  const loadAvailability = useCallback(async () => {
    if (!form.date || form.date < today) return;
    setAvailLoading(true);
    setAvailError("");
    try {
      const { data } = await api.get("/reservations/availability", {
        params: { date: form.date, timeSlot: form.timeSlot, guests: form.guests },
      });
      setSlots(data?.slots || []);
      setTables(data?.tables || []);
      setForm((prev) => {
        const stillOk = (data?.tables || []).some(
          (tbl) => tbl._id === prev.tableId && tbl.isSelectable
        );
        return stillOk ? prev : { ...prev, tableId: "" };
      });
    } catch (err) {
      setAvailError(err?.response?.data?.message || "Could not load table availability.");
    } finally {
      setAvailLoading(false);
    }
  }, [form.date, form.timeSlot, form.guests, today]);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  const loadMyReservations = useCallback(async () => {
    if (!isAuthenticated) {
      setMyReservations([]);
      return;
    }
    setMyLoading(true);
    try {
      const { data } = await api.get("/reservations/my-reservations");
      setMyReservations(Array.isArray(data?.data) ? data.data : []);
    } catch {
      // Non-blocking
    } finally {
      setMyLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadMyReservations();
  }, [loadMyReservations]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setConfirmed(null);

    if (form.name.trim().length < 2) {
      setFormError(t("auth.errors.nameRequired"));
      return;
    }
    if (!isValidMobile(form.mobile)) {
      setFormError(t("auth.errors.mobileInvalid"));
      return;
    }
    if (!isValidEmail(form.email)) {
      setFormError(t("auth.errors.emailInvalid"));
      return;
    }
    if (form.date < today) {
      setFormError("Please choose today or a future date.");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post("/reservations", {
        ...form,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        guests: Number(form.guests),
        tableId: form.tableId || undefined,
      });
      setConfirmed(data?.reservation);
      toast.success(data?.message || "Table reservation requested!", { style: toastStyle });
      await loadAvailability();
      await loadMyReservations();
    } catch (err) {
      setFormError(err?.response?.data?.message || "Could not submit reservation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    try {
      await api.patch(`/reservations/${id}/cancel`);
      toast.success("Reservation cancelled.", { style: toastStyle });
      await loadAvailability();
      await loadMyReservations();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to cancel reservation.", {
        style: toastStyle,
      });
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    setLookupError("");
    setLookupResult(null);
    if (!lookupCode.trim()) return;
    try {
      const { data } = await api.get(`/reservations/lookup/${encodeURIComponent(lookupCode.trim())}`);
      setLookupResult(data?.reservation || null);
    } catch (err) {
      setLookupError(err?.response?.data?.message || "Reservation not found.");
    }
  };

  return (
    <main className="relative min-h-screen bg-charcoal-950 text-white pt-28 pb-24 overflow-hidden">
      {/* Cinematic Dining Atmosphere Background */}
      <AmbientVideoBackground
        src="/videos/dining-atmosphere.mp4"
        fallbackImage="/images/about-chef.jpg"
        lazy={true}
        overlayClassName="bg-gradient-to-b from-charcoal-950/90 via-charcoal-950/84 to-charcoal-950/96"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-2xl mx-auto"
        >
          <p className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold-500/15 border border-gold-400/35 text-gold-400 text-xs font-semibold uppercase tracking-[0.22em] mb-4">
            <CalendarDays className="w-3.5 h-3.5" />
            Table Reservations
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white mb-3">
            Reserve Your Perfect Table
          </h1>
          <p className="text-cream-200/80 text-sm sm:text-base">
            Pick your preferred date, time slot, and table with live double-booking protection.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Booking Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 rounded-3xl bg-charcoal-900/92 backdrop-blur-xl border border-gold-500/25 p-6 sm:p-8 shadow-2xl space-y-6"
          >
            {confirmed && (
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/40 p-5 text-sm text-emerald-100 space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-emerald-300 text-base">
                  <CheckCircle2 className="w-5 h-5" />
                  Booking Received! Code: <span className="font-mono text-gold-400">{confirmed.reservationCode}</span>
                </div>
                <p>
                  {confirmed.date} at <strong>{confirmed.timeSlot}</strong> ·{" "}
                  <strong>{confirmed.guests}</strong> guests · Table{" "}
                  <strong>{confirmed.tableNumber}</strong> · Status:{" "}
                  <strong>{confirmed.status}</strong>
                </p>
              </div>
            )}

            {formError && (
              <div className="flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/40 px-4 py-3 text-sm text-red-200">
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {/* Contact Info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-cream-100 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Your Name"
                  className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-cream-100 mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  inputMode="numeric"
                  value={form.mobile}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, mobile: normalizeMobile(e.target.value) }))
                  }
                  placeholder="9876543210"
                  className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-cream-100 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="you@example.com"
                  className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            {/* Date & Guests */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-cream-100 mb-1.5">
                  Reservation Date
                </label>
                <input
                  type="date"
                  min={today}
                  required
                  value={form.date}
                  onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                  className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-4 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-cream-100 mb-1.5">
                  Number of Guests
                </label>
                <div className="relative">
                  <Users className="w-4 h-4 text-gold-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={form.guests}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, guests: Number(e.target.value) }))
                    }
                    className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none pl-10 pr-4 py-2.5 text-sm text-white"
                  >
                    {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                      <option key={n} value={n} className="bg-charcoal-900">
                        {n} {n === 1 ? "Guest" : "Guests"}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Time Slots */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-cream-100 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-gold-400" />
                  Available Time Slots
                </label>
                {availLoading && <Loader2 className="w-4 h-4 animate-spin text-gold-400" />}
              </div>

              {availError && <p className="text-xs text-amber-300 mb-2">{availError}</p>}

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {slots.map((slot) => {
                  const active = form.timeSlot === slot.timeSlot;
                  return (
                    <button
                      key={slot.timeSlot}
                      type="button"
                      disabled={!slot.isAvailable}
                      onClick={() => setForm((p) => ({ ...p, timeSlot: slot.timeSlot }))}
                      className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition-all ${
                        active
                          ? "bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 border-transparent"
                          : slot.isAvailable
                          ? "bg-charcoal-950 border-white/15 text-cream-100 hover:border-gold-400/60"
                          : "bg-charcoal-950/40 border-white/5 text-cream-200/30 cursor-not-allowed line-through"
                      }`}
                    >
                      <div>{slot.timeSlot}</div>
                      <div className={`text-[10px] font-normal ${active ? "text-charcoal-900" : "text-cream-200/50"}`}>
                        {slot.availableTablesCount} left
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Table Picker */}
            <div>
              <label className="block text-xs font-semibold text-cream-100 mb-2">
                Select a Table (optional — auto-assigned if left empty)
              </label>
              {tables.length === 0 ? (
                <p className="text-xs text-cream-200/60">
                  Tables will appear once loaded from the database.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {tables.map((tbl) => {
                    const active = form.tableId === tbl._id;
                    return (
                      <button
                        key={tbl._id}
                        type="button"
                        disabled={!tbl.isSelectable}
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            tableId: active ? "" : tbl._id,
                          }))
                        }
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          active
                            ? "bg-gold-500/20 border-gold-400 text-gold-300"
                            : tbl.isSelectable
                            ? "bg-charcoal-950 border-white/15 text-cream-100 hover:border-gold-400/50"
                            : "bg-charcoal-950/40 border-white/5 text-cream-200/30 cursor-not-allowed"
                        }`}
                      >
                        <p className="font-bold text-sm">{tbl.tableNumber}</p>
                        <p className="text-[10px]">{tbl.capacity} seats</p>
                        <p className="text-[9px] uppercase">
                          {tbl.isBooked ? "Booked" : !tbl.fitsGuests ? "Too small" : tbl.location}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Special Requests */}
            <div>
              <label className="block text-xs font-semibold text-cream-100 mb-1.5">
                Special Requests (optional)
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={form.specialRequests}
                onChange={(e) =>
                  setForm((p) => ({ ...p, specialRequests: e.target.value }))
                }
                placeholder="Birthday celebration, high chair, window seating..."
                className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-4 py-2.5 text-sm text-white resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-sm shadow-glow hover:brightness-110 disabled:opacity-60 transition-all"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? "Booking Table..." : "Confirm Table Reservation"}
            </button>
          </form>

          {/* Right Column: Lookup + Customer History */}
          <div className="lg:col-span-5 space-y-6">
            {/* Search by Reservation Code */}
            <form
              onSubmit={handleLookup}
              className="rounded-3xl bg-charcoal-900/92 backdrop-blur-xl border border-white/10 p-6 space-y-4"
            >
              <h2 className="font-display text-xl font-bold flex items-center gap-2">
                <Search className="w-5 h-5 text-gold-400" />
                Find Reservation
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value.toUpperCase())}
                  placeholder="RES-20261223-XXXX"
                  className="flex-1 min-w-0 rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-3.5 py-2.5 text-sm text-white uppercase font-mono"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-gold-400 text-charcoal-950 font-bold text-xs hover:bg-gold-500"
                >
                  Search
                </button>
              </div>
              {lookupError && <p className="text-xs text-red-400">{lookupError}</p>}
              {lookupResult && (
                <div className="rounded-xl bg-charcoal-950 border border-gold-400/30 p-4 text-xs space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-gold-400">
                      {lookupResult.reservationCode}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border font-semibold ${
                        STATUS_BADGE[lookupResult.status] || "bg-white/10"
                      }`}
                    >
                      {lookupResult.status}
                    </span>
                  </div>
                  <p className="text-cream-100 font-semibold">{lookupResult.name}</p>
                  <p className="text-cream-200/75">
                    {lookupResult.date} at {lookupResult.timeSlot} · {lookupResult.guests} guests ·
                    Table {lookupResult.tableNumber}
                  </p>
                </div>
              )}
            </form>

            {/* My Reservations */}
            {isAuthenticated && (
              <div className="rounded-3xl bg-charcoal-900/92 backdrop-blur-xl border border-white/10 p-6 space-y-4">
                <h2 className="font-display text-xl font-bold">My Reservations</h2>
                {myLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-gold-400" />
                ) : myReservations.length === 0 ? (
                  <p className="text-xs text-cream-200/65">
                    You have no reservations yet. Book a table using the form!
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {myReservations.map((r) => (
                      <div
                        key={r._id}
                        className="rounded-2xl bg-charcoal-950 border border-white/10 p-4 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-gold-400">
                            {r.reservationCode}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full border font-semibold text-[10px] ${
                              STATUS_BADGE[r.status] || "bg-white/10"
                            }`}
                          >
                            {r.status}
                          </span>
                        </div>
                        <p className="text-cream-100">
                          {r.date} · {r.timeSlot} · {r.guests} guests · Table{" "}
                          <strong>{r.tableNumber}</strong>
                        </p>
                        {["Pending", "Confirmed"].includes(r.status) && (
                          <button
                            type="button"
                            onClick={() => handleCancel(r._id)}
                            className="inline-flex items-center gap-1 text-[11px] text-red-300 hover:text-red-200 font-semibold pt-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel Reservation
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

export default ReservationsPage;
