import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  User,
  UserPlus,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import AuthLayout from "../../components/AuthLayout.jsx";
import PasswordInput from "../../components/PasswordInput.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  evaluatePasswordStrength,
  isValidEmail,
  isValidMobile,
  normalizeMobile,
} from "../../utils/validation.js";

function RegisterPage() {
  const { t } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const strength = evaluatePasswordStrength(form.password);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const nextValue = name === "mobile" ? normalizeMobile(value) : value;
    setForm((prev) => ({ ...prev, [name]: nextValue }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
    if (serverError) setServerError("");
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) {
      next.name = t("auth.errors.nameRequired");
    }
    if (!isValidEmail(form.email)) {
      next.email = t("auth.errors.emailInvalid");
    }
    if (!isValidMobile(form.mobile)) {
      next.mobile = t("auth.errors.mobileInvalid");
    }
    if (!strength.isStrong) {
      next.password = t("auth.errors.passwordWeak");
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = t("auth.errors.passwordMismatch");
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setServerError("");
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        mobile: form.mobile,
        password: form.password,
        confirmPassword: form.confirmPassword,
      });

      setSuccess(true);
      toast.success(t("auth.registerSuccess"), {
        style: {
          background: "#1E1E24",
          color: "#FDFBF7",
          border: "1px solid rgba(244, 201, 93, 0.35)",
        },
      });
    } catch (err) {
      setServerError(
        err?.response?.data?.message || t("auth.errors.genericError")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow={t("auth.registerEyebrow")}
      title={t("auth.registerTitle")}
      subtitle={t("auth.registerSubtitle")}
      imageSrc="/images/south-indian.jpg"
    >
      {success ? (
        <div className="text-center py-8">
          <span className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8" />
          </span>
          <h2 className="font-display text-2xl font-bold text-white mb-2">
            {t("auth.registerSuccessTitle")}
          </h2>
          <p className="text-cream-200/75 text-sm mb-7 max-w-sm mx-auto">
            {t("auth.registerSuccess")}
          </p>
          <button
            type="button"
            onClick={() => navigate("/login", { state: { email: form.email } })}
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-sm shadow-glow hover:brightness-110 transition-all"
          >
            {t("auth.goToLogin")}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {serverError && (
            <div className="flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/35 px-4 py-3 text-xs sm:text-sm text-red-200">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          {/* Full Name */}
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-cream-100 mb-1.5">
              {t("auth.fullName")}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-gold-400/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="reg-name"
                name="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={handleChange}
                placeholder={t("auth.fullNamePlaceholder")}
                className={`w-full rounded-xl bg-charcoal-950 border pl-11 pr-4 py-3 text-sm text-white placeholder:text-cream-200/40 focus:outline-none ${
                  errors.name ? "border-red-500/70" : "border-white/15 focus:border-gold-400"
                }`}
              />
            </div>
            {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name}</p>}
          </div>

          {/* Email & Mobile */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-cream-100 mb-1.5">
                {t("auth.email")}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gold-400/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder={t("auth.emailPlaceholder")}
                  className={`w-full rounded-xl bg-charcoal-950 border pl-11 pr-4 py-3 text-sm text-white placeholder:text-cream-200/40 focus:outline-none ${
                    errors.email ? "border-red-500/70" : "border-white/15 focus:border-gold-400"
                  }`}
                />
              </div>
              {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="reg-mobile" className="block text-xs font-semibold text-cream-100 mb-1.5">
                {t("auth.mobile")}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gold-400/80 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reg-mobile"
                  name="mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={form.mobile}
                  onChange={handleChange}
                  placeholder="9876543210"
                  className={`w-full rounded-xl bg-charcoal-950 border pl-11 pr-4 py-3 text-sm text-white placeholder:text-cream-200/40 focus:outline-none ${
                    errors.mobile ? "border-red-500/70" : "border-white/15 focus:border-gold-400"
                  }`}
                />
              </div>
              {errors.mobile && <p className="mt-1 text-xs text-red-400">{errors.mobile}</p>}
            </div>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="reg-password" className="block text-xs font-semibold text-cream-100 mb-1.5">
              {t("auth.password")}
            </label>
            <PasswordInput
              id="reg-password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder={t("auth.passwordPlaceholder")}
              autoComplete="new-password"
              error={errors.password}
            />

            {/* Password Strength Meter */}
            {form.password && (
              <div className="mt-2.5 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-cream-200/65">{t("auth.passwordStrength")}</span>
                  <span className={`font-semibold ${strength.textClass}`}>
                    {t(strength.levelKey)}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-charcoal-950 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${strength.colorClass}`}
                    style={{ width: `${strength.percent}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-2 gap-y-1 text-[11px]">
                  {[
                    { ok: strength.checks.minLength, label: t("auth.ruleLength") },
                    { ok: strength.checks.hasUpper, label: t("auth.ruleUpper") },
                    { ok: strength.checks.hasLower, label: t("auth.ruleLower") },
                    { ok: strength.checks.hasNumber, label: t("auth.ruleNumber") },
                    { ok: strength.checks.hasSpecial, label: t("auth.ruleSpecial") },
                  ].map((rule) => (
                    <span
                      key={rule.label}
                      className={`inline-flex items-center gap-1 ${
                        rule.ok ? "text-emerald-400" : "text-cream-200/45"
                      }`}
                    >
                      {rule.ok ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                      {rule.label}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password}</p>}
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-semibold text-cream-100 mb-1.5">
              {t("auth.confirmPassword")}
            </label>
            <PasswordInput
              id="reg-confirm"
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder={t("auth.confirmPasswordPlaceholder")}
              autoComplete="new-password"
              error={errors.confirmPassword}
            />
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-red-400">{errors.confirmPassword}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-sm shadow-glow hover:brightness-110 disabled:opacity-60 transition-all"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <UserPlus className="w-4 h-4" />
            )}
            {submitting ? t("auth.creatingAccount") : t("auth.registerButton")}
          </button>

          <p className="text-center text-xs sm:text-sm text-cream-200/75 pt-2">
            {t("auth.alreadyHaveAccount")}{" "}
            <Link to="/login" className="text-gold-400 font-semibold hover:underline">
              {t("nav.login")}
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}

export default RegisterPage;
