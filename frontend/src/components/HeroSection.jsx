import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Clock,
  Flame,
  Star,
  Utensils,
} from "lucide-react";
import AmbientVideoBackground from "./AmbientVideoBackground.jsx";

function HeroSection() {
  const { t } = useTranslation();

  const scrollToCategories = () => {
    const el = document.getElementById("categories");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="hero"
      className="relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-charcoal-950"
    >
      {/* Background Video with Reduced-Motion & Animated Fallback Image */}
      <AmbientVideoBackground
        src="/videos/restaurant-hero.mp4"
        fallbackImage="/images/hero-fallback.jpg"
        alt="Chef cooking over warm golden flames at DineFlow"
        lazy={false}
        overlayClassName="bg-gradient-to-b from-charcoal-950/85 via-charcoal-950/60 to-charcoal-950/95"
      />
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-charcoal-950/80 via-transparent to-charcoal-950/75" />
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_50%_40%,rgba(229,178,58,0.14),transparent_60%)]" />

      {/* Hero Foreground Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-gold-400/35 bg-charcoal-950/60 backdrop-blur-md text-gold-400 text-xs sm:text-sm font-medium mb-7"
        >
          <Flame className="w-4 h-4 text-spice-400" />
          <span>{t("hero.badge")}</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.12, ease: "easeOut" }}
          className="font-display font-bold tracking-tight text-white text-4xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.1] drop-shadow-2xl"
        >
          {t("hero.title")}
        </motion.h1>

        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="w-24 h-1 mx-auto my-7 rounded-full bg-gradient-to-r from-gold-400 via-spice-400 to-gold-400"
        />

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.3, ease: "easeOut" }}
          className="max-w-3xl mx-auto text-base sm:text-lg md:text-xl text-cream-100/90 leading-relaxed font-normal"
        >
          {t("hero.subtitle")}
        </motion.p>

        {/* Primary CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.45, ease: "easeOut" }}
          className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Link
            to="/menu"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-sm sm:text-base shadow-glow hover:scale-[1.03] hover:brightness-110 transition-all"
          >
            <Utensils className="w-4 h-4" />
            {t("hero.exploreMenu")}
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            to="/menu?order=now"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-spice-500 hover:bg-spice-600 text-white font-semibold text-sm sm:text-base border border-spice-400/40 shadow-lg hover:scale-[1.03] transition-all"
          >
            {t("hero.orderNow")}
          </Link>

          <Link
            to="/reservations"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-md text-white font-semibold text-sm sm:text-base border border-gold-400/40 hover:border-gold-400 hover:scale-[1.03] transition-all"
          >
            <CalendarDays className="w-4 h-4 text-gold-400" />
            {t("hero.bookTable")}
          </Link>
        </motion.div>

        {/* Highlight Stats Strip */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.6 }}
          className="mt-14 inline-flex flex-wrap items-center justify-center gap-6 sm:gap-10 px-7 py-4 rounded-2xl bg-charcoal-950/65 backdrop-blur-md border border-white/10 text-xs sm:text-sm text-cream-100/90"
        >
          <span className="inline-flex items-center gap-2">
            <Utensils className="w-4 h-4 text-gold-400" />
            {t("hero.statDishes")}
          </span>
          <span className="hidden sm:block w-px h-4 bg-white/20" />
          <span className="inline-flex items-center gap-2">
            <Star className="w-4 h-4 text-gold-400 fill-gold-400" />
            {t("hero.statRating")}
          </span>
          <span className="hidden sm:block w-px h-4 bg-white/20" />
          <span className="inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-spice-400" />
            {t("hero.statDelivery")}
          </span>
        </motion.div>
      </div>

      {/* Scroll Down Cue */}
      <motion.button
        type="button"
        onClick={scrollToCategories}
        aria-label={t("hero.scroll")}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9 }}
        className="absolute bottom-7 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1 text-cream-200/75 hover:text-gold-400 transition-colors"
      >
        <span className="text-[10px] uppercase tracking-[0.22em]">
          {t("hero.scroll")}
        </span>
        <motion.div
          animate={{ y: [0, 6, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <ChevronDown className="w-5 h-5 text-gold-400" />
        </motion.div>
      </motion.button>
    </section>
  );
}

export default HeroSection;
