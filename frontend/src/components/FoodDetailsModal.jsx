import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import {
  Ban,
  Clock,
  Minus,
  Plus,
  ShoppingCart,
  Star,
  Utensils,
  X,
} from "lucide-react";
import { getCategoryFallbackImage, getCategoryI18nKey } from "../data/menuCatalog.js";
import { formatINR } from "../utils/billing.js";

function FoodDetailsModal({ item, onClose, onAddToCart }) {
  const { t } = useTranslation();
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState("");
  const [imgSrc, setImgSrc] = useState("");

  useEffect(() => {
    if (item) {
      setQuantity(1);
      setInstructions("");
      setImgSrc(item.image || getCategoryFallbackImage(item.category));
    }
  }, [item]);

  useEffect(() => {
    if (!item) return undefined;
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleEsc);
    };
  }, [item, onClose]);

  const handleAdd = () => {
    if (!item || item.availability === false) return;
    const added = onAddToCart(item, quantity, instructions);
    if (added) onClose();
  };

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="food-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />

          {/* Modal Sheet */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
            className="relative z-10 w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl bg-charcoal-900 border border-gold-500/25 shadow-2xl grid grid-cols-1 md:grid-cols-12"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label={t("foodDetails.close")}
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-charcoal-950/85 border border-white/15 hover:border-gold-400 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left Image Column */}
            <div className="md:col-span-5 relative bg-charcoal-950 min-h-[240px] md:min-h-full">
              <img
                src={imgSrc || getCategoryFallbackImage(item.category)}
                alt={item.name}
                onError={() => setImgSrc(getCategoryFallbackImage(item.category))}
                className={`w-full h-full object-cover ${
                  item.availability === false ? "grayscale-[60%]" : ""
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/80 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-charcoal-950/85 border border-gold-400/35 text-xs font-semibold text-gold-400">
                  <Star className="w-3.5 h-3.5 fill-gold-400" />
                  {Number(item.rating || 4.5).toFixed(1)}
                </span>
                <span className="px-3 py-1 rounded-full bg-charcoal-950/85 text-xs text-cream-100">
                  {t(getCategoryI18nKey(item.category))}
                </span>
              </div>
            </div>

            {/* Right Details Column */}
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    item.foodType !== "non-veg"
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "bg-red-500/15 text-red-300 border border-red-500/30"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      item.foodType !== "non-veg" ? "bg-emerald-400" : "bg-red-400"
                    }`}
                  />
                  {item.foodType !== "non-veg" ? t("menu.veg") : t("menu.nonVeg")}
                </span>

                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-cream-200/80">
                  <Clock className="w-3.5 h-3.5 text-spice-400" />
                  {item.preparationTime} {t("featured.mins")}
                </span>

                {item.availability === false && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-500/15 text-red-300 text-xs font-semibold">
                    <Ban className="w-3.5 h-3.5" />
                    {t("menu.unavailable")}
                  </span>
                )}
              </div>

              <h2
                id="food-modal-title"
                className="font-display text-2xl sm:text-3xl font-bold text-white mb-2 pr-8"
              >
                {item.name}
              </h2>

              <p className="text-2xl font-bold text-gold-400 mb-4">
                {formatINR(item.price)}
              </p>

              <p className="text-cream-100/85 text-sm sm:text-base leading-relaxed mb-5">
                {item.description}
              </p>

              {/* Ingredients */}
              {Array.isArray(item.ingredients) && item.ingredients.length > 0 && (
                <div className="mb-5">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-gold-400 mb-2.5">
                    <Utensils className="w-3.5 h-3.5" />
                    {t("foodDetails.ingredients")}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {item.ingredients.map((ingredient) => (
                      <span
                        key={ingredient}
                        className="px-3 py-1 rounded-full bg-charcoal-800 border border-white/10 text-xs text-cream-100"
                      >
                        {ingredient}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Special Instructions */}
              <div className="mb-6">
                <label
                  htmlFor="special-instructions"
                  className="block text-xs font-bold uppercase tracking-[0.16em] text-cream-200/80 mb-2"
                >
                  {t("foodDetails.specialInstructions")}
                </label>
                <textarea
                  id="special-instructions"
                  rows={2}
                  maxLength={200}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  disabled={item.availability === false}
                  placeholder={t("foodDetails.instructionsPlaceholder")}
                  className="w-full rounded-xl bg-charcoal-800 border border-white/15 focus:border-gold-400 focus:outline-none px-4 py-2.5 text-sm text-white placeholder:text-cream-200/40 resize-none disabled:opacity-50"
                />
              </div>

              {/* Quantity & Add to Cart Row */}
              <div className="mt-auto pt-4 border-t border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <div className="inline-flex items-center justify-between rounded-full bg-charcoal-800 border border-white/15 px-2 py-1.5 sm:w-36">
                  <button
                    type="button"
                    aria-label={t("cart.decreaseQty")}
                    disabled={item.availability === false || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 rounded-full hover:bg-white/10 disabled:opacity-40 flex items-center justify-center text-white"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-bold text-base text-white px-2">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={t("cart.increaseQty")}
                    disabled={item.availability === false || quantity >= 25}
                    onClick={() => setQuantity((q) => Math.min(25, q + 1))}
                    className="w-8 h-8 rounded-full hover:bg-white/10 disabled:opacity-40 flex items-center justify-center text-white"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={item.availability === false}
                  onClick={handleAdd}
                  className={`flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full font-bold text-sm transition-all ${
                    item.availability !== false
                      ? "bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 shadow-glow hover:brightness-110 active:scale-[0.98]"
                      : "bg-charcoal-700 text-cream-200/40 cursor-not-allowed"
                  }`}
                >
                  <ShoppingCart className="w-4 h-4" />
                  {item.availability !== false
                    ? `${t("foodDetails.addToCart")} • ${formatINR(
                        item.price * quantity
                      )}`
                    : t("menu.outOfStock")}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export default FoodDetailsModal;
