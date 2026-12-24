import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ChefHat, HeartHandshake, Leaf, ShieldCheck } from "lucide-react";
import AmbientVideoBackground from "./AmbientVideoBackground.jsx";

function AboutSection() {
  const { t } = useTranslation();

  const pillars = [
    {
      key: "fresh",
      icon: Leaf,
      title: t("about.pillars.freshTitle"),
      desc: t("about.pillars.freshDesc"),
    },
    {
      key: "chefs",
      icon: ChefHat,
      title: t("about.pillars.chefsTitle"),
      desc: t("about.pillars.chefsDesc"),
    },
    {
      key: "hygiene",
      icon: ShieldCheck,
      title: t("about.pillars.hygieneTitle"),
      desc: t("about.pillars.hygieneDesc"),
    },
    {
      key: "service",
      icon: HeartHandshake,
      title: t("about.pillars.serviceTitle"),
      desc: t("about.pillars.serviceDesc"),
    },
  ];

  return (
    <section id="about" className="bg-cream-100 text-charcoal-950 py-20 sm:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Editorial Chef Image */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-6 relative"
          >
            <div className="relative rounded-3xl overflow-hidden shadow-2xl shadow-charcoal-950/20 aspect-[4/3] bg-charcoal-950">
              <AmbientVideoBackground
                src="/videos/restaurant-interior.mp4"
                fallbackImage="/images/about-chef.jpg"
                alt="Master chef plating a dish inside DineFlow kitchen"
                lazy={true}
                overlayClassName="bg-gradient-to-tr from-charcoal-950/45 via-transparent to-transparent"
              />
            </div>

            {/* Decorative Experience Card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, delay: 0.25 }}
              className="mt-4 sm:mt-0 sm:absolute sm:-bottom-6 sm:-right-6 bg-charcoal-950 text-white rounded-2xl px-6 py-5 shadow-2xl border border-gold-400/35"
            >
              <p className="font-display text-4xl font-bold text-gold-400 leading-none">
                {t("about.yearsExp")}
              </p>
              <p className="text-xs uppercase tracking-[0.16em] text-cream-200/80 mt-2">
                {t("about.yearsLabel")}
              </p>
            </motion.div>
          </motion.div>

          {/* Content & Quality Pillars */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.7 }}
            className="lg:col-span-6"
          >
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-spice-600 mb-3">
              {t("about.eyebrow")}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-charcoal-950 leading-tight mb-6">
              {t("about.title")}
            </h2>
            <p className="text-charcoal-700 text-base leading-relaxed mb-4">
              {t("about.paragraph1")}
            </p>
            <p className="text-charcoal-700 text-base leading-relaxed mb-8">
              {t("about.paragraph2")}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {pillars.map(({ key, icon: Icon, title, desc }) => (
                <div
                  key={key}
                  className="p-5 rounded-2xl bg-cream-50 border border-cream-200 hover:border-gold-500/60 hover:shadow-lg transition-all duration-300"
                >
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-charcoal-950 text-gold-400 mb-3">
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3 className="font-display text-lg font-bold text-charcoal-950 mb-1">
                    {title}
                  </h3>
                  <p className="text-sm text-charcoal-700 leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default AboutSection;
