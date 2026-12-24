import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Star, Clock, ShoppingCart, ArrowRight, Flame } from "lucide-react";
import { FEATURED_DISHES, formatINR } from "../data/homepageData.js";
import { useCart } from "../context/CartContext.jsx";

function FeaturedDishes() {
  const { t } = useTranslation();
  const { addToCart } = useCart();

  const handleAdd = (dish) => {
    addToCart(
      {
        id: dish.id,
        slug: dish.id,
        name: t(`${dish.i18nKey}.name`),
        category: dish.category,
        image: dish.image,
        price: dish.price,
        foodType: dish.veg === false ? "non-veg" : "veg",
        preparationTime: dish.prepTime,
        availability: true,
      },
      1
    );
  };

  return (
    <section id="featured" className="bg-charcoal-900 text-white py-20 sm:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl"
          >
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400 mb-3">
              {t("featured.eyebrow")}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
              {t("featured.title")}
            </h2>
            <p className="text-cream-200/75 text-base sm:text-lg leading-relaxed">
              {t("featured.subtitle")}
            </p>
          </motion.div>

          <Link
            to="/menu"
            className="inline-flex items-center gap-2 self-start md:self-auto px-6 py-3 rounded-full border border-gold-400/50 text-gold-400 hover:bg-gold-400 hover:text-charcoal-950 font-semibold text-sm transition-all"
          >
            {t("featured.allCategories")}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Food Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURED_DISHES.map((dish, index) => (
            <motion.article
              key={dish.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, delay: (index % 4) * 0.06 }}
              className="group flex flex-col rounded-2xl bg-charcoal-800 border border-white/10 hover:border-gold-400/45 overflow-hidden shadow-xl transition-all duration-300 hover:-translate-y-1.5"
            >
              {/* Image */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-charcoal-950">
                <img
                  src={dish.image}
                  alt={t(`${dish.i18nKey}.name`)}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/60 via-transparent to-transparent" />

                {/* Veg Badge */}
                <span
                  title={t("featured.veg")}
                  className="absolute top-3 left-3 w-5 h-5 rounded-sm bg-white/95 border border-emerald-600 flex items-center justify-center shadow"
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                </span>

                {/* Bestseller Badge */}
                {dish.bestseller && (
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-spice-500/95 text-white text-[10px] font-bold uppercase tracking-wider shadow">
                    <Flame className="w-3 h-3" />
                    {t("featured.bestseller")}
                  </span>
                )}

                {/* Rating Pill */}
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-charcoal-950/85 backdrop-blur-md border border-white/10 text-xs font-semibold text-gold-400">
                  <Star className="w-3.5 h-3.5 fill-gold-400" />
                  {dish.rating.toFixed(1)}
                </span>
              </div>

              {/* Card Body */}
              <div className="flex flex-col flex-1 p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-display text-lg font-bold text-white leading-snug group-hover:text-gold-400 transition-colors">
                    {t(`${dish.i18nKey}.name`)}
                  </h3>
                </div>

                <p className="text-cream-200/70 text-xs sm:text-sm leading-relaxed line-clamp-2 mb-4 flex-1">
                  {t(`${dish.i18nKey}.desc`)}
                </p>

                {/* Meta Row */}
                <div className="flex items-center justify-between text-xs text-cream-200/60 mb-4">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-spice-400" />
                    {dish.prepTime} {t("featured.mins")}
                  </span>
                  <span className="text-emerald-400 font-medium">
                    ● {t("featured.available")}
                  </span>
                </div>

                {/* Price & Add Button */}
                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="text-xl font-bold text-gold-400 tracking-tight">
                    {formatINR(dish.price)}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleAdd(dish)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 text-xs font-bold hover:brightness-110 active:scale-95 transition-all"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    {t("featured.addToCart")}
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeaturedDishes;
