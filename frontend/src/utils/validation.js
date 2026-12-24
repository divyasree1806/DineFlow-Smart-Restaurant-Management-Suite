export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const MOBILE_REGEX = /^[6-9]\d{9}$/;
export const PIN_REGEX = /^\d{6}$/;

export const isValidEmail = (value) => EMAIL_REGEX.test(String(value || "").trim());

export const normalizeMobile = (value) => String(value || "").replace(/\D/g, "").slice(0, 10);

export const isValidMobile = (value) => MOBILE_REGEX.test(normalizeMobile(value));

export const isValidPinCode = (value) => PIN_REGEX.test(String(value || "").trim());

export const evaluatePasswordStrength = (password) => {
  const value = String(password || "");
  const checks = {
    minLength: value.length >= 8,
    hasLower: /[a-z]/.test(value),
    hasUpper: /[A-Z]/.test(value),
    hasNumber: /\d/.test(value),
    hasSpecial: /[^A-Za-z0-9]/.test(value),
  };

  const score = Object.values(checks).filter(Boolean).length; // 0..5
  const isStrong = score === 5;

  let levelKey = "auth.strengthWeak";
  let colorClass = "bg-red-500";
  let textClass = "text-red-400";

  if (score >= 5) {
    levelKey = "auth.strengthStrong";
    colorClass = "bg-emerald-500";
    textClass = "text-emerald-400";
  } else if (score >= 3) {
    levelKey = "auth.strengthMedium";
    colorClass = "bg-amber-400";
    textClass = "text-amber-300";
  }

  return {
    checks,
    score,
    isStrong,
    levelKey,
    colorClass,
    textClass,
    percent: (score / 5) * 100,
  };
};
