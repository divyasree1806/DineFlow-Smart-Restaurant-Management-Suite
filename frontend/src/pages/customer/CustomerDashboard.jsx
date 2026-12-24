import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  CalendarDays,
  ClipboardList,
  LogOut,
  MapPin,
  ShoppingBag,
  User,
  Utensils,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";

function CustomerDashboard() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const { totalQuantity } = useCart();
  const navigate = useNavigate();

  const initial = (user?.name || "U").charAt(0).toUpperCase();
  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "—";

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const quickCards = [
    {
      to: "/profile",
      icon: User,
      title: t("dashboard.profileCard"),
      desc: t("dashboard.profileCardDesc"),
      meta: user?.email,
      accent: "text-gold-400 bg-gold-500/15",
    },
    {
      to: "/addresses",
      icon: MapPin,
      title: t("dashboard.addressesCard"),
      desc: t("dashboard.addressesCardDesc"),
      meta: `${user?.addresses?.length || 0} ${t("addresses.savedCount")}`,
      accent: "text-spice-400 bg-spice-500/15",
    },
    {
      to: "/cart",
      icon: ShoppingBag,
      title: t("dashboard.cartCard"),
      desc: t("dashboard.cartCardDesc"),
      meta: `${totalQuantity} ${totalQuantity === 1 ? t("cart.item") : t("cart.items")}`,
      accent: "text-emerald-400 bg-emerald-500/15",
    },
    {
      to: "/menu",
      icon: Utensils,
      title: t("nav.menu"),
      desc: t("dashboard.menuCardDesc"),
      meta: "54 Dishes",
      accent: "text-amber-300 bg-amber-500/15",
    },
    {
      to: "/reservations",
      icon: CalendarDays,
      title: t("nav.reservations"),
      desc: t("dashboard.reservationsSoon"),
      meta: "Phase 7",
      accent: "text-cream-200 bg-white/10",
    },
    {
      to: "/orders",
      icon: ClipboardList,
      title: t("orders.title"),
      desc: t("dashboard.ordersCardDesc"),
      meta: t("dashboard.liveBadge"),
      accent: "text-emerald-400 bg-emerald-500/15",
    },
  ];

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Account Hero Banner */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl bg-gradient-to-br from-charcoal-900 via-charcoal-900 to-charcoal-800 border border-gold-500/25 p-6 sm:p-8 mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-2xl"
        >
          <div className="flex items-center gap-5">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-20 h-20 rounded-2xl object-cover border-2 border-gold-400/60"
              />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-gold-400 to-spice-500 text-charcoal-950 font-display text-3xl font-bold flex items-center justify-center shadow-glow shrink-0">
                {initial}
              </div>
            )}

            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-gold-500/15 border border-gold-400/35 text-gold-400 text-[11px] font-bold uppercase tracking-widest mb-2">
                <ShieldCheck className="w-3 h-3" />
                {user?.role}
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-bold text-white">
                {t("dashboard.welcome", { name: user?.name || "" })}
              </h1>
              <p className="text-cream-200/70 text-xs sm:text-sm mt-1">
                {user?.email} · {user?.mobile} · {t("profile.memberSince")}: {joinedDate}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-red-400/40 text-red-300 hover:bg-red-500/10 text-sm font-semibold transition-colors"
          >
            <LogOut className="w-4 h-4" />
            {t("auth.logout")}
          </button>
        </motion.div>

        {/* Quick Access Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {quickCards.map(({ to, icon: Icon, title, desc, meta, accent }, idx) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
            >
              <Link
                to={to}
                className="group flex flex-col h-full p-6 rounded-2xl bg-charcoal-900 border border-white/10 hover:border-gold-400/45 transition-all hover:-translate-y-1 shadow-xl"
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <span className={`w-12 h-12 rounded-xl flex items-center justify-center ${accent}`}>
                    <Icon className="w-6 h-6" />
                  </span>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-white/5 text-cream-200/75">
                    {meta}
                  </span>
                </div>

                <h2 className="font-display text-xl font-bold text-white group-hover:text-gold-400 transition-colors mb-1.5">
                  {title}
                </h2>
                <p className="text-cream-200/70 text-sm leading-relaxed flex-1 mb-4">
                  {desc}
                </p>

                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-400">
                  {t("dashboard.open")}
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </main>
  );
}

export default CustomerDashboard;
