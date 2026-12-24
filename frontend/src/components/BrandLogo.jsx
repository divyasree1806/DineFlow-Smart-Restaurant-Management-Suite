import { Link } from "react-router-dom";
import { UtensilsCrossed } from "lucide-react";

function BrandLogo({ size = "md", onClick }) {
  const iconBox =
    size === "sm"
      ? "w-9 h-9 rounded-lg"
      : size === "lg"
      ? "w-12 h-12 rounded-2xl"
      : "w-10 h-10 rounded-xl";

  const textSize =
    size === "sm" ? "text-xl" : size === "lg" ? "text-3xl" : "text-2xl";

  return (
    <Link
      to="/"
      onClick={onClick}
      className="inline-flex items-center gap-2.5 group focus:outline-none"
      aria-label="DineFlow Home"
    >
      <span
        className={`${iconBox} bg-gradient-to-br from-gold-400 via-gold-500 to-spice-500 flex items-center justify-center text-charcoal-950 shadow-glow transition-transform duration-300 group-hover:scale-105`}
      >
        <UtensilsCrossed className={size === "sm" ? "w-4 h-4" : "w-5 h-5"} strokeWidth={2.4} />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display ${textSize} font-bold tracking-wide text-white group-hover:text-gold-400 transition-colors`}
        >
          Dine<span className="text-gold-400">Flow</span>
        </span>
        <span className="text-[9px] uppercase tracking-[0.22em] text-cream-200/70 mt-0.5 hidden sm:block">
          Smart Dining Suite
        </span>
      </span>
    </Link>
  );
}

export default BrandLogo;
