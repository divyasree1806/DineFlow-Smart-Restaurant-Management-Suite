import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { Clock, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { RESTAURANT_INFO } from "../data/homepageData.js";

function ContactSection() {
  const { t } = useTranslation();

  const details = [
    {
      key: "address",
      icon: MapPin,
      title: t("contact.addressTitle"),
      value: RESTAURANT_INFO.address,
      href: RESTAURANT_INFO.mapExternalUrl,
      external: true,
    },
    {
      key: "phone",
      icon: Phone,
      title: t("contact.phoneTitle"),
      value: RESTAURANT_INFO.phone,
      href: `tel:${RESTAURANT_INFO.phone.replace(/\s+/g, "")}`,
    },
    {
      key: "email",
      icon: Mail,
      title: t("contact.emailTitle"),
      value: RESTAURANT_INFO.email,
      href: `mailto:${RESTAURANT_INFO.email}`,
    },
    {
      key: "hours",
      icon: Clock,
      title: t("contact.hoursTitle"),
      value: t("contact.hoursValue"),
    },
  ];

  return (
    <section id="contact" className="bg-charcoal-900 text-white py-20 sm:py-24 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-2xl mx-auto mb-14"
        >
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400 mb-3">
            {t("contact.eyebrow")}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">
            {t("contact.title")}
          </h2>
          <p className="text-cream-200/75 text-base sm:text-lg">
            {t("contact.subtitle")}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            {details.map(({ key, icon: Icon, title, value, href, external }) => (
              <div
                key={key}
                className="flex items-start gap-4 p-5 rounded-2xl bg-charcoal-800 border border-white/10 hover:border-gold-400/40 transition-colors"
              >
                <span className="shrink-0 w-11 h-11 rounded-xl bg-gold-500/15 text-gold-400 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-[0.16em] text-gold-400/90 font-semibold mb-1">
                    {title}
                  </p>
                  {href ? (
                    <a
                      href={href}
                      target={external ? "_blank" : undefined}
                      rel={external ? "noreferrer" : undefined}
                      className="text-sm sm:text-base text-cream-100 hover:text-gold-400 transition-colors inline-flex items-center gap-1.5 break-words"
                    >
                      <span>{value}</span>
                      {external && <ExternalLink className="w-3.5 h-3.5 shrink-0" />}
                    </a>
                  ) : (
                    <p className="text-sm sm:text-base text-cream-100">{value}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 rounded-3xl overflow-hidden border border-white/10 bg-charcoal-800 min-h-[300px] shadow-2xl">
            <iframe
              title="DineFlow Restaurant Location"
              src={RESTAURANT_INFO.mapEmbedUrl}
              className="w-full h-full min-h-[320px] border-0 grayscale-[30%] contrast-[1.05]"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default ContactSection;
