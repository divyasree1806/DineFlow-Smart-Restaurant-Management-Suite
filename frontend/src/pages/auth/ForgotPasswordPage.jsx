import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  Send,
} from "lucide-react";
import AuthLayout from "../../components/AuthLayout.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { isValidEmail } from "../../utils/validation.js";

function ForgotPasswordPage() {
  const { t } = useTranslation();
  const { forgotPassword } = useAuth();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [smtpNotice, setSmtpNotice] = useState("");
  const [sentMessage, setSentMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSmtpNotice("");
    setSentMessage("");

    if (!isValidEmail(email)) {
      setError(t("auth.errors.emailInvalid"));
      return;
    }

    setSubmitting(true);
    try {
      const data = await forgotPassword(email.trim().toLowerCase());
      setSentMessage(data?.message || t("auth.resetEmailSent"));
    } catch (err) {
      const payload = err?.response?.data;
      if (payload?.emailConfigured === false) {
        setSmtpNotice(payload.message);
      } else {
        setError(payload?.message || t("auth.errors.genericError"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow={t("auth.forgotEyebrow")}
      title={t("auth.forgotTitle")}
      subtitle={t("auth.forgotSubtitle")}
      imageSrc="/images/tea-coffee.jpg"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {sentMessage && (
          <div className="flex items-start gap-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 px-4 py-3 text-sm text-emerald-200">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <span>{sentMessage}</span>
          </div>
        )}

        {smtpNotice && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/35 px-4 py-4 text-xs sm:text-sm text-amber-200 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {t("auth.emailNotConfiguredTitle")}
            </div>
            <p className="leading-relaxed">{smtpNotice}</p>
            <p className="text-[11px] text-amber-200/80 font-mono bg-charcoal-950/70 rounded-lg p-2.5">
              SMTP_HOST=smtp.gmail.com · SMTP_PORT=587 · SMTP_USER=... · SMTP_PASS=... · EMAIL_FROM=...
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="forgot-email" className="block text-xs font-semibold text-cream-100 mb-1.5">
            {t("auth.email")}
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-gold-400/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              placeholder={t("auth.emailPlaceholder")}
              className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none pl-11 pr-4 py-3 text-sm text-white placeholder:text-cream-200/40"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-sm shadow-glow hover:brightness-110 disabled:opacity-60 transition-all"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          {t("auth.sendResetLink")}
        </button>

        <div className="text-center pt-2">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm text-gold-400 hover:underline font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            {t("auth.backToLogin")}
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}

export default ForgotPasswordPage;
