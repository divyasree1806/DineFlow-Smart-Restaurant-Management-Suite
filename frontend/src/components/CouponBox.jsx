import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Loader2, Tag, X } from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api.js";
import { useCart } from "../context/CartContext.jsx";
import { formatINR } from "../utils/billing.js";

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

function CouponBox({ onCouponChanged }) {
  const { t } = useTranslation();
  const { items, coupon, applyCoupon, removeCoupon, bill } = useCart();

  const [codeInput, setCodeInput] = useState("");
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState("");
  const [activeCoupons, setActiveCoupons] = useState([]);

  useEffect(() => {
    let active = true;
    const loadCoupons = async () => {
      try {
        const { data } = await api.get("/coupons/active");
        if (active && Array.isArray(data?.data)) {
          setActiveCoupons(data.data);
        }
      } catch {
        // Non-blocking
      }
    };
    loadCoupons();
    return () => {
      active = false;
    };
  }, []);

  const handleValidate = async (codeToTry) => {
    const code = String(codeToTry ?? codeInput).trim().toUpperCase();
    if (!code) {
      setError(t("coupon.enterCode"));
      return;
    }

    setValidating(true);
    setError("");
    try {
      const { data } = await api.post("/coupons/validate", {
        code,
        items: items.map((i) => ({
          id: i.id,
          slug: i.slug,
          name: i.name,
          quantity: i.quantity,
        })),
        itemTotal: bill.itemTotal,
      });

      if (data?.valid && data?.coupon) {
        applyCoupon(data.coupon);
        setCodeInput("");
        if (onCouponChanged) onCouponChanged(data.coupon.code);
        toast.success(data.message, { style: toastStyle });
      }
    } catch (err) {
      setError(err?.response?.data?.message || t("coupon.invalidError"));
    } finally {
      setValidating(false);
    }
  };

  const handleRemove = () => {
    removeCoupon();
    setError("");
    if (onCouponChanged) onCouponChanged("");
  };

  return (
    <div className="rounded-2xl bg-charcoal-950/70 border border-white/10 p-4 space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-gold-400">
        <Tag className="w-3.5 h-3.5" />
        <span>{t("coupon.title")}</span>
      </div>

      {coupon ? (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/35 px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{coupon.code}</span>
            </p>
            <p className="text-[11px] text-emerald-200/80 truncate">
              {t("coupon.saving", {
                amount: formatINR(bill.discountAmount || coupon.discountAmount),
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            aria-label={t("coupon.remove")}
            className="p-1.5 rounded-full hover:bg-white/10 text-emerald-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value.toUpperCase());
                setError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleValidate();
                }
              }}
              placeholder={t("coupon.placeholder")}
              className="flex-1 min-w-0 rounded-xl bg-charcoal-900 border border-white/15 focus:border-gold-400 focus:outline-none px-3.5 py-2 text-xs sm:text-sm text-white uppercase placeholder:normal-case placeholder:text-cream-200/40"
            />
            <button
              type="button"
              disabled={validating}
              onClick={() => handleValidate()}
              className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold-400 hover:bg-gold-500 text-charcoal-950 font-bold text-xs transition-colors disabled:opacity-60"
            >
              {validating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {t("coupon.apply")}
            </button>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          {activeCoupons.length > 0 && (
            <div className="pt-1 space-y-1.5">
              <p className="text-[11px] text-cream-200/55">{t("coupon.availableOffers")}:</p>
              <div className="flex flex-wrap gap-1.5">
                {activeCoupons.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleValidate(c.code)}
                    title={c.description}
                    className="px-2.5 py-1 rounded-lg bg-charcoal-900 border border-dashed border-gold-400/45 hover:border-gold-400 text-[11px] font-bold text-gold-300 transition-colors"
                  >
                    {c.code}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default CouponBox;
