import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertCircle, Loader2, LogIn, Mail } from "lucide-react";
import toast from "react-hot-toast";
import AuthLayout from "../../components/AuthLayout.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState(location.state?.email || "");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from || "/";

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
      });
      toast.success(data?.message || t("auth.loginSuccess"), {
        style: {
          background: "#1E1E24",
          color: "#FDFBF7",
          border: "1px solid rgba(244, 201, 93, 0.35)",
        },
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(
        err?.response?.data?.message || t("auth.errors.invalidCredentials")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow={t("auth.loginEyebrow")}
      title={t("auth.loginTitle")}
      subtitle={t("auth.loginSubtitle")}
      imageSrc="/images/north-indian.jpg"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {serverError && (
          <div className="flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-xs sm:text-sm text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <div>
          <label htmlFor="login-id" className="block text-xs font-semibold text-cream-100 mb-1.5">
            {t("auth.emailOrMobile")}
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-gold-400/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="login-id"
              name="identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (errors.identifier) setErrors((prev) => ({ ...prev, identifier: "" }));
                if (serverError) setServerError("");
              }}
              placeholder={t("auth.emailOrMobilePlaceholder")}
              className={`w-full rounded-xl bg-charcoal-950 border pl-11 pr-4 py-3 text-sm text-white placeholder:text-cream-200/40 focus:outline-none ${
                errors.identifier ? "border-red-500/70" : "border-white/15 focus:border-gold-400"
              }`}
            />
          </div>
          {errors.identifier && (
            <p className="mt-1 text-xs text-red-400">{errors.identifier}</p>
          )}
        </div>

        <div>
          <label htmlFor="login-password" className="block text-xs font-semibold text-cream-100 mb-1.5">
            {t("auth.password")}
          </label>
          <PasswordInput
            id="login-password"
            name="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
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
              className="rounded border-white/20 bg-charcoal-950 text-gold-400 focus:ring-gold-400"
            />
            {t("auth.rememberMe")}
          </label>

          <Link
            to="/forgot-password"
            className="text-gold-400 hover:underline font-medium"
          >
            {t("auth.forgotPassword")}
          </Link>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-sm shadow-glow hover:brightness-110 disabled:opacity-60 transition-all"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LogIn className="w-4 h-4" />
          )}
          {submitting ? t("auth.signingIn") : t("auth.loginButton")}
        </button>

        <p className="text-center text-xs sm:text-sm text-cream-200/75 pt-2">
          {t("auth.newToDineFlow")}{" "}
          <Link to="/register" className="text-gold-400 font-semibold hover:underline">
            {t("nav.register")}
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export default LoginPage;
