import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import AuthLayout from "../../components/AuthLayout.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { evaluatePasswordStrength } from "../../utils/validation.js";

function ResetPasswordPage() {
  const { t } = useTranslation();
  const { token } = useParams();
  const navigate = useNavigate();
  const { resetPassword } = useAuth();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const strength = evaluatePasswordStrength(password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!strength.isStrong) {
      setError(t("auth.errors.passwordWeak"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("auth.errors.passwordMismatch"));
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(token, password, confirmPassword);
      setDone(true);
      toast.success(t("auth.resetSuccess"), {
        style: {
          background: "#1E1E24",
          color: "#FDFBF7",
          border: "1px solid rgba(244, 201, 93, 0.35)",
        },
      });
    } catch (err) {
      setError(err?.response?.data?.message || t("auth.errors.genericError"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow={t("auth.resetEyebrow")}
      title={t("auth.resetTitle")}
      subtitle={t("auth.resetSubtitle")}
      imageSrc="/images/chinese-food.jpg"
    >
      {done ? (
        <div className="text-center py-8">
          <span className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8" />
          </span>
          <h2 className="font-display text-2xl font-bold text-white mb-2">
            {t("auth.resetSuccessTitle")}
          </h2>
          <p className="text-cream-200/75 text-sm mb-7">{t("auth.resetSuccess")}</p>
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm"
          >
            {t("auth.goToLogin")}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="reset-password" className="block text-xs font-semibold text-cream-100 mb-1.5">
              {t("auth.newPassword")}
            </label>
            <PasswordInput
              id="reset-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("auth.passwordPlaceholder")}
              autoComplete="new-password"
            />
            {password && (
              <div className="mt-2 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-charcoal-950 overflow-hidden">
                  <div
                    className={`h-full transition-all ${strength.colorClass}`}
                    style={{ width: `${strength.percent}%` }}
                  />
                </div>
                <span className={`text-[11px] font-semibold ${strength.textClass}`}>
                  {t(strength.levelKey)}
                </span>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="reset-confirm" className="block text-xs font-semibold text-cream-100 mb-1.5">
              {t("auth.confirmPassword")}
            </label>
            <PasswordInput
              id="reset-confirm"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t("auth.confirmPasswordPlaceholder")}
              autoComplete="new-password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-sm shadow-glow hover:brightness-110 disabled:opacity-60 transition-all"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <KeyRound className="w-4 h-4" />
            )}
            {t("auth.resetButton")}
          </button>

          <p className="text-center text-xs text-cream-200/70">
            <Link to="/login" className="text-gold-400 hover:underline font-medium">
              {t("auth.backToLogin")}
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}

export default ResetPasswordPage;
