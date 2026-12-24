import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { AlertCircle, ArrowLeft, Loader2, LogIn, Mail } from "lucide-react";
import toast from "react-hot-toast";
import PasswordInput from "../../components/PasswordInput.jsx";
import AmbientVideoBackground from "../../components/AmbientVideoBackground.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  getDashboardPathForRole,
  PORTAL_CONFIG,
  PORTAL_LIST,
} from "../../utils/portalConfig.js";

function PortalLoginPage({ portalRole = "customer" }) {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const portal = PORTAL_CONFIG[portalRole] || PORTAL_CONFIG.customer;
  const PortalIcon = portal.icon;

  const [identifier, setIdentifier] = useState(location.state?.email || "");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!identifier.trim()) next.identifier = t("auth.errors.identifierRequired");
    if (!password) next.password = t("auth.errors.passwordRequired");
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    setServerError("");
    try {
      const data = await login({
        identifier: identifier.trim(),
        password,
        rememberMe,
        expectedRole: portalRole === "customer" ? "" : portalRole,
      });

      toast.success(data?.message || t("auth.loginSuccess"), {
        style: {
          background: "#1E1E24",
          color: "#FDFBF7",
          border: "1px solid rgba(244, 201, 93, 0.35)",
        },
      });

      const userRole = data?.user?.role || "customer";
      const fromPath = location.state?.from;
      const destination =
        portalRole === "customer" && userRole === "customer" && fromPath
          ? fromPath
          : getDashboardPathForRole(userRole);

      navigate(destination, { replace: true });
    } catch (err) {
      setServerError(
        err?.response?.data?.message || t("auth.errors.invalidCredentials")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative min-h-screen bg-charcoal-950 text-white pt-28 pb-16 px-4 sm:px-6 flex flex-col items-center justify-center overflow-hidden">
      {/* Subtle Cinematic Background Video / Fallback */}
      <AmbientVideoBackground
        src={portal.videoSrc}
        fallbackImage={portal.fallbackImage}
        lazy={false}
        overlayClassName="bg-gradient-to-b from-charcoal-950/90 via-charcoal-950/78 to-charcoal-950/95"
      />

      <div className="relative z-10 max-w-5xl w-full space-y-6">
        {/* Five Portal Switcher Strip */}
        <div
          className="flex flex-wrap items-center justify-center gap-2"
          aria-label="Login Portals"
        >
          {PORTAL_LIST.map((p) => {
            const Icon = p.icon;
            const active = p.role === portalRole;
            return (
              <Link
                key={p.role}
                to={p.loginPath}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border backdrop-blur-md transition-all ${
                  active
                    ? `bg-gradient-to-r ${p.accent} text-charcoal-950 border-transparent shadow-glow`
                    : "bg-charcoal-950/70 border-white/15 text-cream-100 hover:border-gold-400/60 hover:text-gold-400"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{p.shortLabel}</span>
              </Link>
            );
          })}
        </div>

        {/* Main Portal Auth Card */}
        <motion.div
          key={portalRole}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-gold-500/25 bg-charcoal-900/92 backdrop-blur-xl shadow-2xl"
        >
          {/* Left Info Panel */}
          <div className="hidden lg:flex lg:col-span-5 flex-col justify-between p-10 bg-charcoal-950/75 border-r border-white/10">
            <div>
              <span
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r ${portal.accent} text-charcoal-950 text-[11px] font-bold uppercase tracking-[0.18em] mb-6`}
              >
                <PortalIcon className="w-3.5 h-3.5" />
                {portal.badge}
              </span>
              <h2 className="font-display text-3xl font-bold text-white leading-snug mb-3">
                {portal.title}
              </h2>
              <p className="text-cream-200/80 text-sm leading-relaxed">
                {portal.subtitle}
              </p>
            </div>

            <div className="pt-6 border-t border-white/10 text-xs text-cream-200/60 space-y-2">
              <p>Protected with JWT authentication & bcrypt password hashing.</p>
              {portalRole !== "customer" && (
                <p className="text-amber-300/90">
                  Authorized restaurant staff only. Accounts are provisioned by an Administrator.
                </p>
              )}
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-10">
            <div className="flex items-center justify-between gap-3 mb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-400 mb-1">
                  {portal.badge}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {portal.label}
                </h1>
              </div>
              <Link
                to="/"
                className="inline-flex items-center gap-1 text-xs text-cream-200/70 hover:text-gold-400"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Home
              </Link>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {serverError && (
                <div className="flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-xs sm:text-sm text-red-200">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{serverError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor={`login-id-${portalRole}`}
                  className="block text-xs font-semibold text-cream-100 mb-1.5"
                >
                  {t("auth.emailOrMobile")}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gold-400/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id={`login-id-${portalRole}`}
                    name="identifier"
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (errors.identifier) setErrors((p) => ({ ...p, identifier: "" }));
                      if (serverError) setServerError("");
                    }}
                    placeholder={t("auth.emailOrMobilePlaceholder")}
                    className={`w-full rounded-xl bg-charcoal-950 border pl-11 pr-4 py-3 text-sm text-white placeholder:text-cream-200/40 focus:outline-none ${
                      errors.identifier
                        ? "border-red-500/70"
                        : "border-white/15 focus:border-gold-400"
                    }`}
                  />
                </div>
                {errors.identifier && (
                  <p className="mt-1 text-xs text-red-400">{errors.identifier}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor={`login-pwd-${portalRole}`}
                  className="block text-xs font-semibold text-cream-100 mb-1.5"
                >
                  {t("auth.password")}
                </label>
                <PasswordInput
                  id={`login-pwd-${portalRole}`}
                  name="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((p) => ({ ...p, password: "" }));
                    if (serverError) setServerError("");
                  }}
                  placeholder={t("auth.passwordPlaceholder")}
                  autoComplete="current-password"
                  error={errors.password}
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-red-400">{errors.password}</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                <label className="inline-flex items-center gap-2 text-cream-200/80 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-white/20 bg-charcoal-950 text-gold-400"
                  />
                  {t("auth.rememberMe")}
                </label>

                {portal.showForgot && (
                  <Link
                    to="/forgot-password"
                    className="text-gold-400 hover:underline font-medium"
                  >
                    {t("auth.forgotPassword")}
                  </Link>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-gradient-to-r ${portal.accent} text-charcoal-950 font-bold text-sm shadow-glow hover:brightness-110 disabled:opacity-60 transition-all`}
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                {submitting ? t("auth.signingIn") : portal.label}
              </button>

              {portal.showRegister ? (
                <p className="text-center text-xs sm:text-sm text-cream-200/75 pt-2">
                  {t("auth.newToDineFlow")}{" "}
                  <Link to="/register" className="text-gold-400 font-semibold hover:underline">
                    {t("nav.register")}
                  </Link>
                </p>
              ) : (
                <p className="text-center text-xs text-cream-200/60 pt-2">
                  Customer?{" "}
                  <Link to="/login" className="text-gold-400 font-semibold hover:underline">
                    Switch to Customer Login
                  </Link>
                </p>
              )}
            </form>
          </div>
        </motion.div>
      </div>
    </main>
  );
}

export default PortalLoginPage;
