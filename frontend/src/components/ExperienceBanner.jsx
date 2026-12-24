import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { CalendarDays, ArrowRight } from "lucide-react";

function ExperienceBanner() {
  const { t } = useTranslation();

  return (
    <section className="relative py-24 sm:py-32 bg-charcoal-950 overflow-hidden">
      {/* Subtle Background Image Layer */}
      <img
        src="/images/hero-fallback.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-20"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-charcoal-950 via-charcoal-950/90 to-charcoal-950" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(229,178,58,0.16),transparent_65%)]" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65 }}
        >
          <p className="text-xs font-bold uppercase tracking-[0.26em] text-gold-400 mb-4">
            {t("cta.eyebrow")}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight mb-6">
            {t("cta.title")}
          </h2>
          <p className="text-cream-100/80 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed mb-10">
            {t("cta.subtitle")}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/reservations"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-sm sm:text-base shadow-glow hover:scale-[1.03] transition-all"
            >
              <CalendarDays className="w-4 h-4" />
              {t("cta.primary")}
            </Link>
            <Link
              to="/menu"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full border border-gold-400/45 text-white hover:bg-white/10 font-semibold text-sm sm:text-base transition-all"
            >
              {t("cta.secondary")}
              <ArrowRight className="w-4 h-4 text-gold-400" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default ExperienceBanner;
