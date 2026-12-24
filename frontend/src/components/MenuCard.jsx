import { useState } from "react";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Clock, Eye, Flame, ShoppingCart, Star, Ban } from "lucide-react";
import { getCategoryFallbackImage, getCategoryI18nKey } from "../data/menuCatalog.js";
import { formatINR } from "../utils/billing.js";

function MenuCard({ item, onViewDetails, onAddToCart, index = 0 }) {
  const { t } = useTranslation();
  const [imgSrc, setImgSrc] = useState(
    item.image || getCategoryFallbackImage(item.category)
  );

  const isAvailable = item.availability !== false;
  const isVeg = item.foodType !== "non-veg";

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, delay: (index % 4) * 0.05 }}
      className={`group flex flex-col rounded-2xl bg-charcoal-800 border overflow-hidden shadow-xl transition-all duration-300 ${
        isAvailable
          ? "border-white/10 hover:border-gold-400/45 hover:-translate-y-1"
          : "border-white/5 opacity-80"
      }`}
    >
      {/* Food Photograph */}
      <button
        type="button"
        onClick={() => onViewDetails(item)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-charcoal-950 text-left focus:outline-none"
      >
        <img
          src={imgSrc}
          alt={item.name}
          loading="lazy"
          onError={() => setImgSrc(getCategoryFallbackImage(item.category))}
          className={`w-full h-full object-cover transition-transform duration-700 ease-out ${
            isAvailable ? "group-hover:scale-110" : "grayscale-[60%]"
          }`}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/75 via-transparent to-transparent" />

        {/* Veg / Non-Veg Badge */}
        <span
          title={isVeg ? t("menu.veg") : t("menu.nonVeg")}
          className={`absolute top-3 left-3 w-5 h-5 rounded-sm bg-white/95 border flex items-center justify-center shadow ${
            isVeg ? "border-emerald-600" : "border-red-600"
          }`}
        >
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              isVeg ? "bg-emerald-600" : "bg-red-600"
            }`}
          />
        </span>

        {/* Bestseller or Unavailable Badge */}
        {!isAvailable ? (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-charcoal-950/90 border border-red-400/40 text-red-300 text-[10px] font-bold uppercase tracking-wider shadow">
            <Ban className="w-3 h-3" />
            {t("menu.unavailable")}
          </span>
        ) : item.bestseller ? (
          <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-spice-500/95 text-white text-[10px] font-bold uppercase tracking-wider shadow">
            <Flame className="w-3 h-3" />
            {t("featured.bestseller")}
          </span>
        ) : null}

        {/* Rating & Category Pill */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-charcoal-950/85 backdrop-blur-md border border-white/10 text-xs font-semibold text-gold-400">
            <Star className="w-3.5 h-3.5 fill-gold-400" />
            {Number(item.rating || 4.5).toFixed(1)}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-charcoal-950/75 backdrop-blur-md text-[10px] font-medium text-cream-100/90 truncate">
            {t(getCategoryI18nKey(item.category))}
          </span>
        </div>
      </button>

      {/* Card Content */}
      <div className="flex flex-col flex-1 p-5">
        <button
          type="button"
          onClick={() => onViewDetails(item)}
          className="text-left focus:outline-none"
        >
          <h3 className="font-display text-lg font-bold text-white leading-snug group-hover:text-gold-400 transition-colors">
            {item.name}
          </h3>
        </button>

        <p className="text-cream-200/70 text-xs sm:text-sm leading-relaxed line-clamp-2 mt-2 mb-4 flex-1">
          {item.description}
        </p>

        {/* Meta Row */}
        <div className="flex items-center justify-between text-xs text-cream-200/65 mb-4">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-spice-400" />
            {item.preparationTime} {t("featured.mins")}
          </span>
          <span
            className={`font-medium ${
              isAvailable ? "text-emerald-400" : "text-red-400"
            }`}
          >
            ● {isAvailable ? t("menu.available") : t("menu.unavailable")}
          </span>
        </div>

        {/* Price Row */}
        <div className="flex items-center justify-between pt-3 border-t border-white/10 mb-3">
          <span className="text-xl font-bold text-gold-400 tracking-tight">
            {formatINR(item.price)}
          </span>
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
              isVeg
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-red-500/15 text-red-300"
            }`}
          >
            {isVeg ? t("menu.veg") : t("menu.nonVeg")}
          </span>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(item)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full border border-white/15 bg-white/5 hover:border-gold-400/50 hover:text-gold-400 text-xs font-semibold text-cream-100 transition-all"
          >
            <Eye className="w-3.5 h-3.5" />
            {t("menu.viewDetails")}
          </button>

          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => onAddToCart(item)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full text-xs font-bold transition-all ${
              isAvailable
                ? "bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 hover:brightness-110 active:scale-95"
                : "bg-charcoal-700 text-cream-200/40 cursor-not-allowed"
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            {isAvailable ? t("menu.addToCart") : t("menu.outOfStock")}
          </button>
        </div>
      </div>
    </motion.article>
  );
}

export default MenuCard;
