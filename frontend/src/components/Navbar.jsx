import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";
import LanguageSelector from "./LanguageSelector.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getDashboardPathForRole, PORTAL_LIST } from "../utils/portalConfig.js";

function Navbar({ cartCount = 0 }) {
  const { t } = useTranslation();
  const { user, isAuthenticated, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [portalsOpen, setPortalsOpen] = useState(false);
  const accountRef = useRef(null);
  const portalsRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
    setPortalsOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
      if (portalsRef.current && !portalsRef.current.contains(e.target)) {
        setPortalsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const scrollToSection = (sectionId) => {
    setMobileOpen(false);
    if (isHome) {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    navigate(`/#${sectionId}`);
  };

  const handleLogout = async () => {
    setAccountOpen(false);
    setMobileOpen(false);
    await logout();
    navigate("/");
  };

  const navLinks = [
    { key: "home", label: t("nav.home"), to: "/" },
    { key: "menu", label: t("nav.menu"), to: "/menu" },
    { key: "about", label: t("nav.about"), section: "about" },
    { key: "reservations", label: t("nav.reservations"), to: "/reservations" },
    { key: "contact", label: t("nav.contact"), to: "/contact" },
  ];

  const solidHeader = scrolled || !isHome || mobileOpen;
  const userInitial = (user?.name || "U").charAt(0).toUpperCase();
  const dashboardPath = getDashboardPathForRole(user?.role);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        solidHeader
          ? "bg-charcoal-950/92 backdrop-blur-xl border-b border-gold-500/15 shadow-lg shadow-black/40"
          : "bg-gradient-to-b from-black/75 via-black/35 to-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <BrandLogo />

          {/* Desktop Navigation Links */}
          <nav
            className="hidden lg:flex items-center gap-1 xl:gap-1.5"
            aria-label="Primary navigation"
          >
            {navLinks.map((item) => {
              const isActive =
                item.to === "/"
                  ? isHome && !location.hash
                  : item.to && location.pathname.startsWith(item.to);

              if (item.section) {
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => scrollToSection(item.section)}
                    className="px-3 py-2 rounded-full text-sm font-medium text-cream-100/90 hover:text-gold-400 transition-colors"
                  >
                    {item.label}
                  </button>
                );
              }

              return (
                <Link
                  key={item.key}
                  to={item.to}
                  className={`px-3 py-2 rounded-full text-sm font-medium transition-colors ${
                    isActive
                      ? "text-gold-400 bg-gold-500/10"
                      : "text-cream-100/90 hover:text-gold-400"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2">
            <LanguageSelector />

            <Link
              to="/cart"
              aria-label={t("nav.cart")}
              className="relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 hover:border-gold-400/50 text-cream-100 text-xs font-medium transition-all"
            >
              <ShoppingBag className="w-4 h-4 text-gold-400" />
              <span className="hidden xl:inline">{t("nav.cart")}</span>
              {cartCount > 0 && (
                <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-spice-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <div ref={accountRef} className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
                  className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-gold-400/35 bg-charcoal-900/90 hover:border-gold-400 transition-all"
                >
                  {user?.avatar ? (
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-7 h-7 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-gradient-to-br from-gold-400 to-spice-500 text-charcoal-950 text-xs font-bold flex items-center justify-center">
                      {userInitial}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-white max-w-[96px] truncate">
                    {user?.name?.split(" ")[0]}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-cream-200/70 transition-transform ${
                      accountOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {accountOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.96 }}
                      transition={{ duration: 0.16 }}
                      className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-gold-500/25 bg-charcoal-900/95 backdrop-blur-xl shadow-2xl overflow-hidden py-1.5"
                    >
                      <div className="px-4 py-2.5 border-b border-white/10">
                        <p className="text-sm font-bold text-white truncate">{user?.name}</p>
                        <p className="text-[11px] text-gold-400 uppercase font-semibold tracking-wider">
                          {user?.role}
                        </p>
                      </div>

                      <Link
                        to={dashboardPath}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-cream-100 hover:bg-white/5 hover:text-gold-400"
                      >
                        <LayoutDashboard className="w-4 h-4 text-gold-400" />
                        {t("nav.dashboard")}
                      </Link>
                      {user?.role === "customer" && (
                        <>
                          <Link
                            to="/orders"
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-cream-100 hover:bg-white/5 hover:text-gold-400"
                          >
                            <ClipboardList className="w-4 h-4 text-emerald-400" />
                            {t("nav.orders")}
                          </Link>
                          <Link
                            to="/profile"
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-cream-100 hover:bg-white/5 hover:text-gold-400"
                          >
                            <User className="w-4 h-4 text-gold-400" />
                            {t("nav.profile")}
                          </Link>
                          <Link
                            to="/addresses"
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-cream-100 hover:bg-white/5 hover:text-gold-400"
                          >
                            <MapPin className="w-4 h-4 text-spice-400" />
                            {t("nav.addresses")}
                          </Link>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-300 hover:bg-red-500/10 border-t border-white/10 mt-1"
                      >
                        <LogOut className="w-4 h-4" />
                        {t("auth.logout")}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <>
                {/* Five Login Portals Dropdown */}
                <div ref={portalsRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setPortalsOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/15 bg-white/5 hover:border-gold-400/50 text-sm font-medium text-cream-100 hover:text-gold-400 transition-all"
                  >
                    <User className="w-4 h-4" />
                    <span>{t("nav.login")}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        portalsOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  <AnimatePresence>
                    {portalsOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.96 }}
                        transition={{ duration: 0.16 }}
                        className="absolute right-0 top-full mt-2 w-60 rounded-2xl border border-gold-500/25 bg-charcoal-900/95 backdrop-blur-xl shadow-2xl overflow-hidden py-1.5"
                      >
                        <p className="px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-gold-400/90 border-b border-white/10 mb-1">
                          Login Portals
                        </p>
                        {PORTAL_LIST.map((p) => {
                          const Icon = p.icon;
                          return (
                            <Link
                              key={p.role}
                              to={p.loginPath}
                              className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-cream-100 hover:bg-white/5 hover:text-gold-400 transition-colors"
                            >
                              <Icon className="w-4 h-4 text-gold-400 shrink-0" />
                              <span>{p.label}</span>
                            </Link>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-semibold text-sm shadow-glow hover:brightness-110 transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {t("nav.register")}
                </Link>
              </>
            )}
          </div>

          {/* Mobile Right Controls */}
          <div className="flex lg:hidden items-center gap-2">
            <LanguageSelector compact />

            <Link
              to="/cart"
              aria-label={t("nav.cart")}
              className="relative p-2 rounded-full border border-white/15 bg-white/5 text-cream-100"
            >
              <ShoppingBag className="w-4 h-4 text-gold-400" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-spice-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? t("nav.closeMenu") : t("nav.openMenu")}
              aria-expanded={mobileOpen}
              className="p-2 rounded-full border border-white/15 bg-white/5 text-white hover:border-gold-400/50 transition-colors"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: "easeInOut" }}
            className="lg:hidden overflow-hidden bg-charcoal-950/98 border-b border-gold-500/20 max-h-[82vh] overflow-y-auto"
          >
            <div className="px-5 pt-3 pb-6 space-y-1.5">
              {navLinks.map((item) =>
                item.section ? (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => scrollToSection(item.section)}
                    className="block w-full text-left px-4 py-3 rounded-xl text-base font-medium text-cream-100 hover:bg-white/5 hover:text-gold-400 transition-colors"
                  >
                    {item.label}
                  </button>
                ) : (
                  <Link
                    key={item.key}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="block px-4 py-3 rounded-xl text-base font-medium text-cream-100 hover:bg-white/5 hover:text-gold-400 transition-colors"
                  >
                    {item.label}
                  </Link>
                )
              )}

              <div className="pt-4 mt-3 border-t border-white/10">
                {isAuthenticated ? (
                  <div className="space-y-2">
                    <Link
                      to={dashboardPath}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 px-4 py-3 rounded-xl bg-white/5 text-sm font-semibold text-gold-400"
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      {t("nav.dashboard")} ({user?.name?.split(" ")[0]} · {user?.role})
                    </Link>
                    {user?.role === "customer" && (
                      <>
                        <Link
                          to="/orders"
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/15 text-xs font-semibold text-cream-100"
                        >
                          <ClipboardList className="w-3.5 h-3.5 text-emerald-400" />
                          {t("nav.orders")}
                        </Link>
                        <div className="grid grid-cols-2 gap-2">
                          <Link
                            to="/profile"
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-white/15 text-xs font-semibold text-cream-100"
                          >
                            <User className="w-3.5 h-3.5" />
                            {t("nav.profile")}
                          </Link>
                          <Link
                            to="/addresses"
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-white/15 text-xs font-semibold text-cream-100"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            {t("nav.addresses")}
                          </Link>
                        </div>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-red-400/40 text-red-300 text-sm font-semibold"
                    >
                      <LogOut className="w-4 h-4" />
                      {t("auth.logout")}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-400 px-1">
                      Login Portals
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {PORTAL_LIST.map((p) => {
                        const Icon = p.icon;
                        return (
                          <Link
                            key={p.role}
                            to={p.loginPath}
                            onClick={() => setMobileOpen(false)}
                            className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-cream-100 hover:border-gold-400/50"
                          >
                            <Icon className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                            <span className="truncate">{p.shortLabel}</span>
                          </Link>
                        );
                      })}
                    </div>
                    <Link
                      to="/register"
                      onClick={() => setMobileOpen(false)}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 text-sm font-bold"
                    >
                      <Sparkles className="w-4 h-4" />
                      Customer {t("nav.register")}
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default Navbar;
