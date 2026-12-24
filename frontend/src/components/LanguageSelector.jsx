import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import { Globe, Check, ChevronDown } from "lucide-react";
import { LANGUAGES } from "../data/homepageData.js";

function LanguageSelector({ compact = false, dropUp = false }) {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const currentLang =
    LANGUAGES.find((lang) => i18n.resolvedLanguage?.startsWith(lang.code)) ||
    LANGUAGES[0];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  const handleSelect = (code) => {
    i18n.changeLanguage(code);
    try {
      localStorage.setItem("dineflow_lang", code);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t("nav.language")}
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 hover:border-gold-400/50 text-cream-100 transition-all duration-200 ${
          compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-1.5 text-xs font-medium"
        }`}
      >
        <Globe className="w-3.5 h-3.5 text-gold-400 shrink-0" />
        <span className={compact ? "inline" : "hidden xl:inline"}>
          {currentLang.native}
        </span>
        <span className={compact ? "hidden" : "inline xl:hidden"}>
          {currentLang.short}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-cream-200/70 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: dropUp ? 8 : -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: dropUp ? 8 : -8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className={`absolute right-0 z-50 w-48 rounded-2xl border border-gold-500/25 bg-charcoal-900/95 backdrop-blur-xl shadow-2xl overflow-hidden py-1.5 ${
              dropUp ? "bottom-full mb-2" : "top-full mt-2"
            }`}
          >
            <p className="px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-400/80 border-b border-white/10 mb-1">
              {t("nav.language")}
            </p>
            {LANGUAGES.map((lang) => {
              const active = currentLang.code === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleSelect(lang.code)}
                  className={`w-full flex items-center justify-between px-3.5 py-2 text-sm text-left transition-colors ${
                    active
                      ? "bg-gold-500/15 text-gold-400 font-semibold"
                      : "text-cream-100 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <span className="flex flex-col">
                    <span>{lang.native}</span>
                    {lang.code !== "en" && (
                      <span className="text-[10px] text-cream-200/50">
                        {lang.label}
                      </span>
                    )}
                  </span>
                  {active && <Check className="w-4 h-4 text-gold-400 shrink-0" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default LanguageSelector;
