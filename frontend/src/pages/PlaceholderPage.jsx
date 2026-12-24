import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Sparkles } from "lucide-react";

function PlaceholderPage({ titleKey, phaseLabel = "Phase 3+" }) {
  const { t } = useTranslation();

  return (
    <div className="min-h-[75vh] bg-charcoal-950 text-white flex items-center justify-center px-4 pt-28 pb-20">
      <div className="max-w-lg w-full text-center bg-charcoal-900 border border-gold-500/25 rounded-3xl p-10 shadow-2xl">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold-500/15 border border-gold-400/35 text-gold-400 text-xs font-semibold uppercase tracking-widest mb-5">
          <Sparkles className="w-3.5 h-3.5" />
          {phaseLabel}
        </span>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-3">
          {t(titleKey)}
        </h1>
        <p className="text-cream-200/75 text-sm sm:text-base mb-8">
          {t("placeholder.comingSoon")}
        </p>

        <Link
          to="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm hover:brightness-110 transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          {t("placeholder.backHome")}
        </Link>
      </div>
    </div>
  );
}

export default PlaceholderPage;
