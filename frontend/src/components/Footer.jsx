import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Twitter,
  Youtube,
} from "lucide-react";
import BrandLogo from "./BrandLogo.jsx";
import LanguageSelector from "./LanguageSelector.jsx";
import { FOOD_CATEGORIES, RESTAURANT_INFO } from "../data/homepageData.js";

function Footer() {
  const { t } = useTranslation();
  const year = new Date().getFullYear();

  const socialLinks = [
    { name: "Instagram", href: "https://instagram.com", icon: Instagram },
    { name: "Facebook", href: "https://facebook.com", icon: Facebook },
    { name: "YouTube", href: "https://youtube.com", icon: Youtube },
    { name: "Twitter", href: "https://x.com", icon: Twitter },
  ];

  return (
    <footer className="bg-charcoal-950 text-cream-100 border-t border-gold-500/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <BrandLogo size="lg" />
            <p className="text-cream-200/70 text-sm leading-relaxed max-w-sm">
              {t("footer.description")}
            </p>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-gold-400 font-semibold mb-3">
                {t("footer.followUs")}
              </p>
              <div className="flex items-center gap-3">
                {socialLinks.map(({ name, href, icon: Icon }) => (
                  <a
                    key={name}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={name}
                    className="w-10 h-10 rounded-full bg-charcoal-800 border border-white/10 hover:border-gold-400 hover:bg-gold-400 hover:text-charcoal-950 text-cream-100 flex items-center justify-center transition-all duration-200"
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-lg font-bold text-white mb-4">
              {t("footer.quickLinks")}
            </h3>
            <ul className="space-y-2.5 text-sm text-cream-200/75">
              <li>
                <Link to="/" className="hover:text-gold-400 transition-colors">
                  {t("nav.home")}
                </Link>
              </li>
              <li>
                <Link to="/menu" className="hover:text-gold-400 transition-colors">
                  {t("nav.menu")}
                </Link>
              </li>
              <li>
                <Link to="/#about" className="hover:text-gold-400 transition-colors">
                  {t("nav.about")}
                </Link>
              </li>
              <li>
                <Link to="/reservations" className="hover:text-gold-400 transition-colors">
                  {t("nav.reservations")}
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-gold-400 transition-colors">
                  {t("nav.login")}
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-gold-400 transition-colors">
                  {t("nav.register")}
                </Link>
              </li>
              <li>
                <Link to="/status" className="hover:text-gold-400 transition-colors">
                  {t("footer.systemStatus")}
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-gold-400 transition-colors text-xs text-cream-200/55">
                  Staff & Admin Portals
                </Link>
              </li>
            </ul>
          </div>

          {/* Food Categories */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-lg font-bold text-white mb-4">
              {t("footer.categories")}
            </h3>
            <ul className="space-y-2.5 text-sm text-cream-200/75">
              {FOOD_CATEGORIES.map((category) => (
                <li key={category.id}>
                  <Link
                    to={`/menu?category=${category.slug}`}
                    className="hover:text-gold-400 transition-colors"
                  >
                    {t(`${category.i18nKey}.name`)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-lg font-bold text-white mb-4">
              {t("footer.contactTitle")}
            </h3>
            <ul className="space-y-3.5 text-sm text-cream-200/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
                <span>{RESTAURANT_INFO.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-gold-400 shrink-0" />
                <a
                  href={`tel:${RESTAURANT_INFO.phone.replace(/\s+/g, "")}`}
                  className="hover:text-gold-400 transition-colors"
                >
                  {RESTAURANT_INFO.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-gold-400 shrink-0" />
                <a
                  href={`mailto:${RESTAURANT_INFO.email}`}
                  className="hover:text-gold-400 transition-colors"
                >
                  {RESTAURANT_INFO.email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-spice-400 shrink-0" />
                <span>{t("contact.hoursValue")}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-14 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cream-200/60">
          <p>
            © {year} <span className="text-gold-400 font-semibold">DineFlow</span>.{" "}
            {t("footer.rights")} · {t("footer.madeWith")}
          </p>
          <LanguageSelector compact dropUp />
        </div>
      </div>
    </footer>
  );
}

export default Footer;
