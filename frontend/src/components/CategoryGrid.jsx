import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { FOOD_CATEGORIES } from "../data/homepageData.js";

function CategoryGrid() {
  const { t } = useTranslation();

  return (
    <section id="categories" className="bg-cream-50 text-charcoal-950 py-20 sm:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-14"
        >
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-spice-600 mb-3">
            {t("categories.eyebrow")}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-charcoal-950 mb-4">
            {t("categories.title")}
          </h2>
          <p className="text-charcoal-700 text-base sm:text-lg leading-relaxed">
            {t("categories.subtitle")}
          </p>
        </motion.div>

        {/* Six Category Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {FOOD_CATEGORIES.map((category, index) => (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: index * 0.07 }}
            >
              <Link
                to={`/menu?category=${category.slug}`}
                className="group relative block rounded-3xl overflow-hidden bg-charcoal-900 shadow-xl shadow-charcoal-950/10 hover:shadow-2xl hover:shadow-charcoal-950/20 transition-all duration-300"
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={category.image}
                    alt={t(`${category.i18nKey}.name`)}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                </div>

                {/* Gradient Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-charcoal-950/40 to-transparent opacity-90 group-hover:opacity-95 transition-opacity" />

                {/* Top Right Item Badge */}
                <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-charcoal-950/75 backdrop-blur-md border border-gold-400/35 text-gold-400 text-xs font-semibold">
                  {category.itemCount} {t("categories.itemsLabel")}
                </span>

                {/* Bottom Content */}
                <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-white group-hover:text-gold-400 transition-colors">
                      {t(`${category.i18nKey}.name`)}
                    </h3>
                    <p className="text-cream-100/80 text-sm mt-1.5 line-clamp-2">
                      {t(`${category.i18nKey}.desc`)}
                    </p>
                  </div>

                  <span className="shrink-0 w-10 h-10 rounded-full bg-gold-400 text-charcoal-950 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight className="w-5 h-5" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default CategoryGrid;
