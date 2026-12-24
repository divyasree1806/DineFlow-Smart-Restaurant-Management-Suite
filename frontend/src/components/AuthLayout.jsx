import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

function AuthLayout({ eyebrow, title, subtitle, children, imageSrc = "/images/north-indian.jpg" }) {
  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-24 pb-16 px-4 sm:px-6 flex items-center">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-gold-500/20 bg-charcoal-900 shadow-2xl">
        {/* Left Editorial Brand Panel */}
        <div className="hidden lg:flex lg:col-span-5 relative flex-col justify-between p-10 overflow-hidden bg-charcoal-950">
          <img
            src={imageSrc}
            alt="DineFlow culinary showcase"
            className="absolute inset-0 w-full h-full object-cover opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-charcoal-950/65 to-charcoal-950/40" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-charcoal-950/75 border border-gold-400/35 text-gold-400 text-[11px] font-semibold uppercase tracking-[0.2em]">
              <Sparkles className="w-3.5 h-3.5" />
              DineFlow
            </span>
          </div>

          <div className="relative z-10">
            <h2 className="font-display text-3xl font-bold text-white leading-snug mb-3">
              {title}
            </h2>
            <p className="text-cream-100/80 text-sm leading-relaxed">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-7 p-6 sm:p-10"
        >
          <div className="mb-7">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-400 mb-2">
              {eyebrow}
            </p>
            <h1 className="font-display text-3xl font-bold text-white lg:hidden mb-2">
              {title}
            </h1>
            <p className="text-cream-200/75 text-sm lg:hidden">{subtitle}</p>
          </div>

          {children}
        </motion.div>
      </div>
    </main>
  );
}

export default AuthLayout;
