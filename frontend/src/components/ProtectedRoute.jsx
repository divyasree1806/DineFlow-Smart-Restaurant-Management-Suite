import { Link, Navigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Loader2, ShieldAlert, ArrowLeft } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

function ProtectedRoute({ children, allowedRoles }) {
  const { t } = useTranslation();
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-charcoal-950 flex items-center justify-center pt-20">
        <div className="flex items-center gap-3 text-gold-400 text-sm">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>{t("auth.checkingSession")}</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    let loginPath = "/login";
    if (location.pathname.startsWith("/admin")) loginPath = "/admin/login";
    else if (location.pathname.startsWith("/waiter")) loginPath = "/waiter/login";
    else if (location.pathname.startsWith("/kitchen")) loginPath = "/kitchen/login";
    else if (location.pathname.startsWith("/delivery")) loginPath = "/delivery/login";
    return <Navigate to={loginPath} replace state={{ from: location.pathname + location.search }} />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return (
      <main className="min-h-[80vh] bg-charcoal-950 flex items-center justify-center px-4 pt-28 pb-20">
        <div className="max-w-md w-full text-center bg-charcoal-900 border border-red-500/30 rounded-3xl p-8 shadow-2xl">
          <span className="w-14 h-14 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-7 h-7" />
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mb-2">
            {t("auth.accessDeniedTitle")}
          </h1>
          <p className="text-cream-200/75 text-sm leading-relaxed mb-6">
            {t("auth.accessDeniedDesc")}
          </p>
          <p className="text-xs text-cream-200/50 mb-6">
            {t("auth.currentRole")}:{" "}
            <span className="text-gold-400 font-semibold uppercase">{user?.role}</span>
          </p>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("dashboard.goToDashboard")}
          </Link>
        </div>
      </main>
    );
  }

  return children;
}

export default ProtectedRoute;
