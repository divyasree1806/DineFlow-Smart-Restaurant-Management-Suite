import { createContext, useContext, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import api from "../services/api.js";
import { calculateBill, DEFAULT_BILLING_CONFIG } from "../utils/billing.js";

const CART_STORAGE_KEY = "dineflow_cart_v1";

const CartContext = createContext(null);

const getCartKey = (item, instructions = "") => {
  const baseId = item._id || item.id || item.slug || item.name;
  const note = String(instructions || "").trim().toLowerCase();
  return note ? `${baseId}::${note}` : String(baseId);
};

const readStoredCart = () => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      return { items: [], orderType: "delivery", discountAmount: 0, coupon: null };
    }
    const parsed = JSON.parse(raw);
    return {
      items: Array.isArray(parsed.items) ? parsed.items : [],
      orderType: parsed.orderType === "dine-in" ? "dine-in" : "delivery",
      discountAmount: Math.max(0, Number(parsed.discountAmount) || 0),
      coupon: parsed.coupon || null,
    };
  } catch {
    return { items: [], orderType: "delivery", discountAmount: 0, coupon: null };
  }
};

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

export function CartProvider({ children }) {
  const { t } = useTranslation();
  const initial = useMemo(() => readStoredCart(), []);

  const [items, setItems] = useState(initial.items);
  const [orderType, setOrderType] = useState(initial.orderType);
  const [coupon, setCoupon] = useState(initial.coupon);
  const [discountAmount, setDiscountAmount] = useState(
    initial.coupon?.discountAmount ?? initial.discountAmount
  );
  const [billingConfig, setBillingConfig] = useState(DEFAULT_BILLING_CONFIG);

  // Persist cart to localStorage across refreshes, logins & language changes
  useEffect(() => {
    try {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify({ items, orderType, discountAmount, coupon })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [items, orderType, discountAmount, coupon]);

  // Load centralized billing config from backend (non-blocking)
  useEffect(() => {
    let active = true;
    const loadConfig = async () => {
      try {
        const { data } = await api.get("/menu/billing-config");
        if (active && data?.data) {
          setBillingConfig({ ...DEFAULT_BILLING_CONFIG, ...data.data });
        }
      } catch {
        // Keep safe defaults if backend is unreachable
      }
    };
    loadConfig();
    return () => {
      active = false;
    };
  }, []);

  // Recompute local coupon preview discount automatically when cart item total changes
  useEffect(() => {
    if (!coupon) {
      if (discountAmount !== 0) setDiscountAmount(0);
      return;
    }

    const itemTotal = items.reduce(
      (sum, item) => sum + Number(item.price) * Number(item.quantity),
      0
    );

    if (itemTotal === 0 || itemTotal < (coupon.minOrderAmount || 0)) {
      setDiscountAmount(0);
      return;
    }

    let nextDiscount = 0;
    if (coupon.discountType === "percentage") {
      nextDiscount = (itemTotal * Number(coupon.discountValue || 0)) / 100;
      if (coupon.maxDiscountAmount) {
        nextDiscount = Math.min(nextDiscount, Number(coupon.maxDiscountAmount));
      }
    } else {
      nextDiscount = Number(coupon.discountValue || 0);
    }
    nextDiscount = Math.round(Math.min(itemTotal, Math.max(0, nextDiscount)) * 100) / 100;
    if (nextDiscount !== discountAmount) {
      setDiscountAmount(nextDiscount);
    }
  }, [items, coupon, discountAmount]);

  const addToCart = (product, quantity = 1, specialInstructions = "") => {
    if (!product) return false;

    if (product.availability === false) {
      toast.error(t("menu.unavailableError"), { style: toastStyle });
      return false;
    }

    const qtyToAdd = Math.max(1, Math.min(25, Math.floor(Number(quantity) || 1)));
    const note = String(specialInstructions || "").trim();
    const cartKey = getCartKey(product, note);

    setItems((prev) => {
      const existingIndex = prev.findIndex((i) => i.cartKey === cartKey);
      if (existingIndex >= 0) {
        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          quantity: Math.min(99, next[existingIndex].quantity + qtyToAdd),
        };
        return next;
      }

      return [
        ...prev,
        {
          cartKey,
          id: product._id || product.id || product.slug,
          slug: product.slug || product.id,
          name: product.name,
          category: product.category || "north-indian",
          image: product.image || "/images/north-indian.jpg",
          price: Number(product.price) || 0,
          foodType: product.foodType || (product.veg === false ? "non-veg" : "veg"),
          preparationTime: product.preparationTime || product.prepTime || 15,
          quantity: qtyToAdd,
          specialInstructions: note,
        },
      ];
    });

    toast.success(`${product.name} ${t("cart.addedToast")}`, {
      style: toastStyle,
      iconTheme: { primary: "#F4C95D", secondary: "#141417" },
    });
    return true;
  };

  const updateQuantity = (cartKey, nextQuantity) => {
    const qty = Math.floor(Number(nextQuantity) || 0);
    if (qty <= 0) {
      removeFromCart(cartKey);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.cartKey === cartKey ? { ...item, quantity: Math.min(99, qty) } : item
      )
    );
  };

  const updateInstructions = (cartKey, specialInstructions) => {
    setItems((prev) =>
      prev.map((item) =>
        item.cartKey === cartKey
          ? { ...item, specialInstructions: String(specialInstructions || "").trim() }
          : item
      )
    );
  };

  const removeFromCart = (cartKey) => {
    setItems((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const applyCoupon = (couponObj) => {
    setCoupon(couponObj || null);
    setDiscountAmount(Math.max(0, Number(couponObj?.discountAmount) || 0));
  };

  const removeCoupon = () => {
    setCoupon(null);
    setDiscountAmount(0);
  };

  const clearCart = () => {
    setItems([]);
    setCoupon(null);
    setDiscountAmount(0);
  };

  const bill = useMemo(
    () =>
      calculateBill({
        items,
        orderType,
        discountAmount,
        config: billingConfig,
      }),
    [items, orderType, discountAmount, billingConfig]
  );

  const value = useMemo(
    () => ({
      items,
      orderType,
      setOrderType,
      coupon,
      applyCoupon,
      removeCoupon,
      discountAmount,
      setDiscountAmount,
      billingConfig,
      bill,
      totalQuantity: bill.totalQuantity,
      addToCart,
      updateQuantity,
      updateInstructions,
      removeFromCart,
      clearCart,
    }),
    [items, orderType, coupon, discountAmount, billingConfig, bill]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return ctx;
};
