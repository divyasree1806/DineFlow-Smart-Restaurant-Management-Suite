import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  Loader2,
  MessageSquareText,
  PackageCheck,
  Send,
  ShoppingCart,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useChat } from "../context/ChatContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { getCategoryFallbackImage } from "../data/menuCatalog.js";
import { formatINR } from "../utils/billing.js";

const STAFF_ROUTE_PREFIXES = ["/admin", "/waiter", "/kitchen", "/delivery"];

function ChatbotWidget() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { isOpen, sending, messages, toggleChat, closeChat, sendMessage, clearChat } = useChat();
  const { addToCart } = useCart();

  const [input, setInput] = useState("");
  const endRef = useRef(null);
  const inputRef = useRef(null);

  const isStaffRoute = STAFF_ROUTE_PREFIXES.some((prefix) =>
    location.pathname.startsWith(prefix)
  );
  const isCheckoutFlow =
    location.pathname.startsWith("/checkout") || location.pathname.startsWith("/cart");

  // Auto-scroll to latest message when opened or updated
  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
      const timer = setTimeout(() => inputRef.current?.focus(), 180);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isOpen, messages, sending]);

  // Escape key closes panel
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") closeChat();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, closeChat]);

  // Only render on customer-facing pages
  if (isStaffRoute) return null;

  const quickPrompts = [
    { key: "rec", label: t("chatbot.promptRecommend"), text: "Recommend your best dishes" },
    { key: "budget", label: t("chatbot.promptBudget"), text: "Show dishes under ₹150" },
    { key: "coupons", label: t("chatbot.promptCoupons"), text: "Active coupons and offers" },
    { key: "track", label: t("chatbot.promptTrack"), text: "Track my latest order" },
    { key: "reserve", label: t("chatbot.promptReserve"), text: "How do I book a table?" },
    { key: "contact", label: t("chatbot.promptContact"), text: "Restaurant timings and contact details" },
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setInput("");
    sendMessage(trimmed);
  };

  const handleNavigate = (to) => {
    navigate(to);
    if (window.innerWidth < 640) {
      closeChat();
    }
  };

  // Shift button slightly higher on mobile Cart/Checkout so it never covers bottom actions
  const launcherPositionClass = isCheckoutFlow
    ? "bottom-20 right-4 sm:bottom-6 sm:right-6"
    : "bottom-4 right-4 sm:bottom-6 sm:right-6";

  const panelPositionClass = isCheckoutFlow
    ? "bottom-36 right-4 sm:bottom-24 sm:right-6"
    : "bottom-20 right-4 sm:bottom-24 sm:right-6";

  return (
    <>
      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            role="dialog"
            aria-label={t("chatbot.title")}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.95 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className={`fixed ${panelPositionClass} z-[60] w-[calc(100vw-2rem)] sm:w-[390px] h-[min(560px,calc(100vh-8rem))] flex flex-col rounded-3xl bg-charcoal-950/95 backdrop-blur-xl border border-gold-500/35 shadow-2xl shadow-black/60 overflow-hidden`}
          >
            {/* Header */}
            <header className="px-4 py-3.5 bg-charcoal-900 border-b border-gold-500/20 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-gold-400 to-spice-500 text-charcoal-950 flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-white truncate">
                    {t("chatbot.title")}
                  </h2>
                  <p className="text-[11px] text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                    {t("chatbot.subtitle")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={clearChat}
                  title={t("chatbot.clearHistory")}
                  aria-label={t("chatbot.clearHistory")}
                  className="p-2 rounded-full text-cream-200/60 hover:text-gold-400 hover:bg-white/5 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={closeChat}
                  title={t("chatbot.close")}
                  aria-label={t("chatbot.close")}
                  className="p-2 rounded-full text-cream-200/70 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Message Thread */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                        isUser
                          ? "bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-medium rounded-br-md"
                          : msg.offline
                          ? "bg-amber-500/10 border border-amber-400/30 text-amber-100 rounded-bl-md"
                          : "bg-charcoal-800 border border-white/10 text-cream-100 rounded-bl-md"
                      }`}
                    >
                      {msg.text}
                    </div>

                    {/* Dish Recommendation Cards (Real photos & INR prices) */}
                    {Array.isArray(msg.items) && msg.items.length > 0 && (
                      <div className="mt-2 w-full space-y-2">
                        {msg.items.map((item) => (
                          <div
                            key={`${msg.id}-${item.slug || item.id}`}
                            className="flex items-center gap-3 p-2.5 rounded-2xl bg-charcoal-900 border border-white/10 hover:border-gold-400/40 transition-colors"
                          >
                            <img
                              src={item.image || getCategoryFallbackImage(item.category)}
                              alt={item.name}
                              onError={(e) => {
                                e.currentTarget.src = getCategoryFallbackImage(item.category);
                              }}
                              className="w-14 h-14 rounded-xl object-cover shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-gold-400 font-semibold mt-0.5">
                                {formatINR(item.price)}
                                {item.rating ? ` · ★ ${Number(item.rating).toFixed(1)}` : ""}
                              </p>
                              <p className="text-[10px] text-cream-200/55">
                                {item.preparationTime || 15} {t("featured.mins")}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={item.availability === false}
                              onClick={() => addToCart(item, 1)}
                              aria-label={`${t("menu.addToCart")} ${item.name}`}
                              className="shrink-0 w-9 h-9 rounded-full bg-gold-400 hover:bg-gold-500 text-charcoal-950 flex items-center justify-center disabled:opacity-40 transition-colors"
                            >
                              <ShoppingCart className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Verified Real Order / Payment Card */}
                    {Array.isArray(msg.orders) && msg.orders.length > 0 && (
                      <div className="mt-2 w-full space-y-2">
                        {msg.orders.map((ord) => (
                          <div
                            key={ord.id}
                            className="p-3.5 rounded-2xl bg-charcoal-900 border border-gold-400/35 space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-mono font-bold text-gold-400">
                                <PackageCheck className="w-4 h-4" />
                                {ord.orderNumber}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-gold-500/15 text-gold-300 font-semibold text-[10px]">
                                {ord.status}
                              </span>
                            </div>
                            <div className="flex justify-between text-cream-200/80">
                              <span>
                                {ord.itemCount} {t("cart.items")} · {ord.orderType}
                              </span>
                              <span className="font-bold text-white">
                                {formatINR(ord.total, { showDecimals: true })}
                              </span>
                            </div>
                            <div className="flex justify-between text-[11px]">
                              <span className="text-cream-200/60">
                                {t("orders.paymentStatus")}:
                              </span>
                              <span className="uppercase font-semibold text-emerald-400">
                                {ord.paymentStatus}
                              </span>
                            </div>
                            {ord.transactionRef && (
                              <p className="text-[10px] text-cream-200/50 font-mono truncate">
                                Ref: {ord.transactionRef}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Coupon Chips */}
                    {Array.isArray(msg.coupons) && msg.coupons.length > 0 && (
                      <div className="mt-2 w-full space-y-1.5">
                        {msg.coupons.map((c) => (
                          <div
                            key={c.code}
                            className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs"
                          >
                            <Tag className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <p className="font-bold text-emerald-300 font-mono">{c.code}</p>
                              <p className="text-[11px] text-cream-200/75">{c.description}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Navigation Action Chips */}
                    {Array.isArray(msg.actions) && msg.actions.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {msg.actions.map((act) => (
                          <button
                            key={`${msg.id}-${act.to}-${act.label}`}
                            type="button"
                            onClick={() => handleNavigate(act.to)}
                            className="px-3 py-1 rounded-full bg-charcoal-900 border border-gold-400/35 hover:bg-gold-400 hover:text-charcoal-950 text-[11px] font-semibold text-gold-300 transition-colors"
                          >
                            {act.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-center gap-2 text-xs text-gold-400 px-3 py-2 rounded-2xl bg-charcoal-800/80 border border-white/10 w-fit">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t("chatbot.thinking")}</span>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Quick Prompt Strip */}
            <div className="px-3 py-2 border-t border-white/10 bg-charcoal-900/70 flex items-center gap-1.5 overflow-x-auto shrink-0">
              {quickPrompts.map((qp) => (
                <button
                  key={qp.key}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(qp.text)}
                  className="shrink-0 px-3 py-1 rounded-full bg-charcoal-950 border border-white/15 hover:border-gold-400/60 text-[11px] font-medium text-cream-100 whitespace-nowrap transition-colors disabled:opacity-50"
                >
                  {qp.label}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSubmit}
              className="p-3 bg-charcoal-900 border-t border-white/10 flex items-center gap-2 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                maxLength={500}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("chatbot.placeholder")}
                aria-label={t("chatbot.placeholder")}
                className="flex-1 min-w-0 rounded-full bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-cream-200/40"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label={t("chatbot.send")}
                className="w-10 h-10 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 flex items-center justify-center shrink-0 hover:brightness-110 disabled:opacity-45 transition-all"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Single Global Floating Launcher Button */}
      <motion.button
        type="button"
        onClick={toggleChat}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        aria-label={isOpen ? t("chatbot.close") : t("chatbot.open")}
        aria-expanded={isOpen}
        className={`fixed ${launcherPositionClass} z-[60] inline-flex items-center gap-2 h-13 sm:h-14 px-4 sm:px-5 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-xs sm:text-sm shadow-2xl shadow-gold-500/30 border border-white/30 transition-all`}
        style={{ minHeight: "3rem" }}
      >
        {isOpen ? (
          <X className="w-5 h-5" />
        ) : (
          <>
            <span className="relative flex items-center justify-center">
              <MessageSquareText className="w-5 h-5" />
              <Sparkles className="w-3 h-3 absolute -top-1.5 -right-1.5 text-charcoal-950" />
            </span>
            <span className="hidden sm:inline">{t("chatbot.launcherLabel")}</span>
          </>
        )}
      </motion.button>
    </>
  );
}

export default ChatbotWidget;
