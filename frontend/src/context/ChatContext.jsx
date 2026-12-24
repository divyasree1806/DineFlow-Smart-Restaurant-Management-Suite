import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import api from "../services/api.js";
import { FALLBACK_MENU_ITEMS } from "../data/menuCatalog.js";
import { useAuth } from "./AuthContext.jsx";

const CHAT_STORAGE_KEY = "dineflow_chat_history_v1";

const ChatContext = createContext(null);

const readStoredMessages = () => {
  try {
    const raw = sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-40) : [];
  } catch {
    return [];
  }
};

const createWelcomeMessage = (t) => ({
  id: "welcome",
  role: "bot",
  isWelcome: true,
  text: t("chatbot.welcome"),
  timestamp: new Date().toISOString(),
  actions: [
    { label: t("nav.menu"), to: "/menu" },
    { label: t("nav.cart"), to: "/cart" },
    { label: t("nav.reservations"), to: "/reservations" },
  ],
});

// Safe local fallback when backend/AI is unreachable — NEVER fabricates order or payment info!
const buildOfflineFallback = (text, t) => {
  const q = String(text || "").toLowerCase();

  if (/(order|track|payment|invoice|df-\d)/i.test(q)) {
    return {
      text: t("chatbot.offlineOrderGuard"),
      offline: true,
      actions: [
        { label: t("orders.title"), to: "/orders" },
        { label: t("nav.contact"), to: "/contact" },
      ],
    };
  }

  if (/(recommend|suggest|best|popular|dosa|paneer|biryani|tea|coffee|snack|chinese|noodles|samosa|under|price)/i.test(q)) {
    const picks = FALLBACK_MENU_ITEMS.filter((i) => i.availability !== false)
      .filter((i) => {
        if (q.includes("dosa") || q.includes("south")) return i.category === "south-indian";
        if (q.includes("paneer") || q.includes("north") || q.includes("biryani")) return i.category === "north-indian";
        if (q.includes("tea") || q.includes("coffee")) return i.category === "tea-coffee";
        if (q.includes("juice") || q.includes("lassi") || q.includes("drink")) return i.category === "cold-drinks";
        if (q.includes("samosa") || q.includes("snack") || q.includes("pav")) return i.category === "indian-snacks";
        if (q.includes("noodle") || q.includes("chinese") || q.includes("manchurian")) return i.category === "chinese";
        return i.bestseller;
      })
      .slice(0, 3)
      .map((item) => ({
        id: item._id,
        slug: item.slug,
        name: item.name,
        category: item.category,
        image: item.image,
        price: item.price,
        rating: item.rating,
        preparationTime: item.preparationTime,
        foodType: item.foodType,
        availability: item.availability,
      }));

    return {
      text: t("chatbot.offlineMenuNotice"),
      offline: true,
      items: picks,
      actions: [{ label: t("nav.menu"), to: "/menu" }],
    };
  }

  return {
    text: t("chatbot.offlineFallback"),
    offline: true,
    actions: [
      { label: t("nav.menu"), to: "/menu" },
      { label: t("nav.contact"), to: "/contact" },
    ],
  };
};

export function ChatProvider({ children }) {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const prevAuthRef = useRef(isAuthenticated);

  const [isOpen, setIsOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState(() => {
    const stored = readStoredMessages();
    return stored.length > 0 ? stored : [createWelcomeMessage(t)];
  });

  // Update welcome text smoothly if user switches language before chatting
  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.isWelcome
          ? {
              ...m,
              text: t("chatbot.welcome"),
              actions: [
                { label: t("nav.menu"), to: "/menu" },
                { label: t("nav.cart"), to: "/cart" },
                { label: t("nav.reservations"), to: "/reservations" },
              ],
            }
          : m
      )
    );
  }, [i18n.resolvedLanguage, t]);

  // Persist chat history across page navigation & reloads
  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // Ignore storage quota errors
    }
  }, [messages]);

  // Privacy guard: strip private order/payment cards when customer logs out
  useEffect(() => {
    if (prevAuthRef.current && !isAuthenticated) {
      setMessages((prev) => prev.filter((m) => !Array.isArray(m.orders) || m.orders.length === 0));
    }
    prevAuthRef.current = isAuthenticated;
  }, [isAuthenticated, user?.id]);

  const openChat = useCallback(() => setIsOpen(true), []);
  const closeChat = useCallback(() => setIsOpen(false), []);
  const toggleChat = useCallback(() => setIsOpen((prev) => !prev), []);

  const clearChat = useCallback(() => {
    const fresh = [createWelcomeMessage(t)];
    setMessages(fresh);
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
  }, [t]);

  const sendMessage = useCallback(
    async (rawText) => {
      const text = String(rawText || "").trim();
      if (!text || sending) return;

      const userMsg = {
        id: `u-${Date.now()}`,
        role: "user",
        text,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);
      setSending(true);

      try {
        const { data } = await api.post("/chat", {
          message: text,
          language: i18n.resolvedLanguage || "en",
        });

        const botMsg = {
          id: `b-${Date.now()}`,
          role: "bot",
          text: data?.reply || t("chatbot.offlineFallback"),
          items: Array.isArray(data?.items) ? data.items : [],
          orders: Array.isArray(data?.orders) ? data.orders : [],
          coupons: Array.isArray(data?.coupons) ? data.coupons : [],
          actions: Array.isArray(data?.actions) ? data.actions : [],
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, botMsg]);
      } catch {
        const fallback = buildOfflineFallback(text, t);
        setMessages((prev) => [
          ...prev,
          {
            id: `f-${Date.now()}`,
            role: "bot",
            ...fallback,
            timestamp: new Date().toISOString(),
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [i18n.resolvedLanguage, sending, t]
  );

  const value = useMemo(
    () => ({
      isOpen,
      sending,
      messages,
      openChat,
      closeChat,
      toggleChat,
      sendMessage,
      clearChat,
    }),
    [isOpen, sending, messages, openChat, closeChat, toggleChat, sendMessage, clearChat]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export const useChat = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error("useChat must be used within a ChatProvider.");
  }
  return ctx;
};
