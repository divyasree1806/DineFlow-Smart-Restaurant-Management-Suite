import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";
import { GUEST_REVIEWS } from "../data/homepageData.js";

function ReviewsSection() {
  const { t } = useTranslation();

  return (
    <section className="bg-cream-50 text-charcoal-950 py-20 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-14"
        >
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-spice-600 mb-3">
            {t("reviews.eyebrow")}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-charcoal-950 mb-4">
            {t("reviews.title")}
          </h2>
          <p className="text-charcoal-700 text-base sm:text-lg">
            {t("reviews.subtitle")}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          {GUEST_REVIEWS.map((review, index) => (
            <motion.article
              key={review.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: index * 0.08 }}
              className="flex flex-col p-7 rounded-3xl bg-white border border-cream-200 shadow-lg shadow-charcoal-950/5 hover:border-gold-500/60 transition-all"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-0.5 text-gold-500">
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-gold-500" />
                  ))}
                </div>
                <Quote className="w-6 h-6 text-gold-500/50" />
              </div>

              <p className="text-charcoal-700 text-sm sm:text-base leading-relaxed flex-1 mb-6">
                “{review.comment}”
              </p>

              <div className="flex items-center justify-between pt-4 border-t border-cream-200">
                <div>
                  <p className="font-display font-bold text-charcoal-950">
                    {review.name}
                  </p>
                  <p className="text-xs text-charcoal-700/80">{review.location}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-cream-100 text-spice-600 text-xs font-semibold">
                  {review.tag}
                </span>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ReviewsSection;
