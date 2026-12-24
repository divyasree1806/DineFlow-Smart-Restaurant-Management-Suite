import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Bike,
  CheckCircle2,
  CreditCard,
  Loader2,
  MapPin,
  Plus,
  Receipt,
  ShieldCheck,
  Smartphone,
  Utensils,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../services/api.js";
import { useCart } from "../context/CartContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import CouponBox from "../components/CouponBox.jsx";
import { formatINR } from "../utils/billing.js";
import { isValidMobile, isValidPinCode, normalizeMobile } from "../utils/validation.js";
import { loadRazorpayScript } from "../utils/razorpayLoader.js";

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

const TABLE_OPTIONS = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10"];

const generateIdempotencyKey = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

function CheckoutPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, addAddress } = useAuth();
  const { items, orderType, setOrderType, coupon, bill: localBill, clearCart } = useCart();

  const addresses = user?.addresses || [];
  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0] || null;

  const [customerName, setCustomerName] = useState(user?.name || "");
  const [customerMobile, setCustomerMobile] = useState(user?.mobile || "");
  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddr?._id || "");
  const [addingAddress, setAddingAddress] = useState(addresses.length === 0);
  const [newAddress, setNewAddress] = useState({
    fullName: user?.name || "",
    mobile: user?.mobile || "",
    houseNo: "",
    street: "",
    city: "",
    district: "",
    state: "",
    pinCode: "",
    addressType: "Home",
  });

  const [tableNumber, setTableNumber] = useState("T1");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(
    orderType === "delivery" ? "cod" : "cash_at_restaurant"
  );

  const [paymentConfig, setPaymentConfig] = useState({
    razorpayConfigured: false,
    keyId: null,
    loading: true,
  });
  const [serverBill, setServerBill] = useState(null);
  const [billLoading, setBillLoading] = useState(false);
  const [billError, setBillError] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Single idempotency key per checkout screen instance to prevent duplicate orders
  const idempotencyKeyRef = useRef(generateIdempotencyKey());

  // Sync valid payment method when switching Delivery <-> Dine-In
  useEffect(() => {
    if (orderType === "delivery" && paymentMethod === "cash_at_restaurant") {
      setPaymentMethod("cod");
    } else if (orderType === "dine-in" && paymentMethod === "cod") {
      setPaymentMethod("cash_at_restaurant");
    }
  }, [orderType, paymentMethod]);

  // Select first available address if list changes
  useEffect(() => {
    if (!selectedAddressId && addresses.length > 0) {
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      setSelectedAddressId(def._id);
      setAddingAddress(false);
    }
  }, [addresses, selectedAddressId]);

  // Fetch Razorpay public availability config (never secret keys!)
  useEffect(() => {
    let active = true;
    const loadPayConfig = async () => {
      try {
        const { data } = await api.get("/payments/config");
        if (active) {
          setPaymentConfig({
            razorpayConfigured: Boolean(data?.razorpayConfigured),
            keyId: data?.keyId || null,
            loading: false,
          });
        }
      } catch {
        if (active) {
          setPaymentConfig({ razorpayConfigured: false, keyId: null, loading: false });
        }
      }
    };
    loadPayConfig();
    return () => {
      active = false;
    };
  }, []);

  // Recompute authoritative bill from backend whenever cart/orderType/coupon changes
  useEffect(() => {
    if (items.length === 0) return undefined;
    let active = true;

    const preview = async () => {
      setBillLoading(true);
      setBillError("");
      try {
        const { data } = await api.post("/orders/preview-bill", {
          items: items.map((i) => ({
            id: i.id,
            slug: i.slug,
            name: i.name,
            quantity: i.quantity,
            specialInstructions: i.specialInstructions,
          })),
          orderType,
          couponCode: coupon?.code || "",
        });
        if (active && data?.bill) {
          setServerBill(data.bill);
        }
      } catch (err) {
        if (active) {
          setServerBill(null);
          setBillError(
            err?.response?.data?.message || t("checkout.billPreviewFallback")
          );
        }
      } finally {
        if (active) setBillLoading(false);
      }
    };

    preview();
    return () => {
      active = false;
    };
  }, [items, orderType, coupon?.code, t]);

  const activeBill = serverBill || localBill;

  const validateNewAddress = (addr) => {
    if (String(addr.fullName || "").trim().length < 2) return t("auth.errors.nameRequired");
    if (!isValidMobile(addr.mobile)) return t("auth.errors.mobileInvalid");
    for (const f of ["houseNo", "street", "city", "district", "state"]) {
      if (!String(addr[f] || "").trim()) return t("checkout.fillAddressFields");
    }
    if (!isValidPinCode(addr.pinCode)) return t("addresses.pinInvalid");
    return "";
  };

  const handleRazorpayFlow = async (order) => {
    const scriptOk = await loadRazorpayScript();
    if (!scriptOk) {
      toast.error(t("checkout.razorpaySdkError"), { style: toastStyle });
      navigate(`/orders/${order._id}`);
      return;
    }

    const { data: rzpData } = await api.post("/payments/razorpay/create-order", {
      orderId: order._id,
    });

    const options = {
      key: rzpData.keyId,
      amount: rzpData.razorpayOrder.amount,
      currency: rzpData.razorpayOrder.currency,
      name: "DineFlow",
      description: `Order ${order.orderNumber}`,
      order_id: rzpData.razorpayOrder.id,
      prefill: {
        name: order.customerInfo.name,
        email: order.customerInfo.email,
        contact: order.customerInfo.mobile,
      },
      theme: { color: "#E5B23A" },
      handler: async (response) => {
        try {
          await api.post("/payments/razorpay/verify", {
            orderId: order._id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          clearCart();
          toast.success(t("checkout.paymentVerified"), { style: toastStyle });
          navigate(`/order-success/${order._id}`, { replace: true });
        } catch (err) {
          toast.error(
            err?.response?.data?.message || t("checkout.paymentVerifyFailed"),
            { style: toastStyle }
          );
          navigate(`/orders/${order._id}`);
        }
      },
      modal: {
        ondismiss: async () => {
          await api
            .post("/payments/razorpay/failure", {
              orderId: order._id,
              razorpay_order_id: rzpData.razorpayOrder.id,
              reason: "Payment cancelled by customer.",
            })
            .catch(() => {});
          toast(t("checkout.paymentCancelled"), { icon: "ℹ️", style: toastStyle });
          navigate(`/orders/${order._id}`);
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", async (resp) => {
      await api
        .post("/payments/razorpay/failure", {
          orderId: order._id,
          razorpay_order_id: rzpData.razorpayOrder.id,
          reason: resp?.error?.description || "Payment failed.",
        })
        .catch(() => {});
      toast.error(resp?.error?.description || t("checkout.paymentFailed"), {
        style: toastStyle,
      });
    });
    rzp.open();
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setFormError("");

    if (items.length === 0) {
      setFormError(t("cart.emptyTitle"));
      return;
    }
    if (customerName.trim().length < 2) {
      setFormError(t("auth.errors.nameRequired"));
      return;
    }
    if (!isValidMobile(customerMobile)) {
      setFormError(t("auth.errors.mobileInvalid"));
      return;
    }

    if (paymentMethod === "razorpay" && !paymentConfig.razorpayConfigured) {
      setFormError(t("checkout.razorpayNotConfigured"));
      return;
    }

    let deliveryAddress = null;
    if (orderType === "delivery") {
      if (addingAddress || addresses.length === 0) {
        const errMsg = validateNewAddress(newAddress);
        if (errMsg) {
          setFormError(errMsg);
          return;
        }
        deliveryAddress = { ...newAddress };
      } else {
        const chosen = addresses.find((a) => a._id === selectedAddressId);
        if (!chosen) {
          setFormError(t("checkout.selectAddressError"));
          return;
        }
        deliveryAddress = {
          fullName: chosen.fullName,
          mobile: chosen.mobile,
          houseNo: chosen.houseNo,
          street: chosen.street,
          city: chosen.city,
          district: chosen.district,
          state: chosen.state,
          pinCode: chosen.pinCode,
          addressType: chosen.addressType,
        };
      }
    }

    setSubmitting(true);
    try {
      // Save newly entered address into customer's saved address book
      if (orderType === "delivery" && (addingAddress || addresses.length === 0)) {
        try {
          await addAddress({
            ...newAddress,
            isDefault: addresses.length === 0,
          });
        } catch {
          // Non-blocking if saving profile copy fails — snapshot still attaches to order
        }
      }

      const { data } = await api.post("/orders", {
        orderType,
        paymentMethod,
        customerName: customerName.trim(),
        customerMobile,
        tableNumber: orderType === "dine-in" ? tableNumber : "",
        deliveryAddress,
        specialInstructions: specialInstructions.trim(),
        couponCode: coupon?.code || "",
        idempotencyKey: idempotencyKeyRef.current,
        items: items.map((i) => ({
          id: i.id,
          slug: i.slug,
          name: i.name,
          quantity: i.quantity,
          specialInstructions: i.specialInstructions || "",
        })),
      });

      const createdOrder = data?.order;
      if (!createdOrder?._id) {
        throw new Error("Order creation returned no order ID.");
      }

      if (paymentMethod === "razorpay") {
        await handleRazorpayFlow(createdOrder);
      } else {
        clearCart();
        toast.success(t("checkout.orderPlacedToast"), { style: toastStyle });
        navigate(`/order-success/${createdOrder._id}`, { replace: true });
      }
    } catch (err) {
      setFormError(
        err?.response?.data?.message || err.message || t("auth.errors.genericError")
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="min-h-screen bg-charcoal-950 text-white pt-32 pb-24 px-4">
        <div className="max-w-lg mx-auto text-center rounded-3xl bg-charcoal-900 border border-white/10 p-10">
          <h1 className="font-display text-3xl font-bold mb-3">{t("cart.emptyTitle")}</h1>
          <p className="text-cream-200/70 text-sm mb-7">{t("cart.emptySubtitle")}</p>
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm"
          >
            <Utensils className="w-4 h-4" />
            {t("cart.continueShopping")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-32 sm:pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-400 hover:underline mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {t("checkout.backToCart")}
        </Link>

        <h1 className="font-display text-3xl sm:text-5xl font-bold text-white mb-9">
          {t("checkout.title")}
        </h1>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form Sections */}
          <div className="lg:col-span-7 space-y-6">
            {formError && (
              <div className="flex items-start gap-2.5 rounded-2xl bg-red-500/10 border border-red-500/40 px-4 py-3 text-sm text-red-200">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {/* 1. Order Type Toggle */}
            <section className="rounded-3xl bg-charcoal-900 border border-white/10 p-6">
              <h2 className="font-display text-xl font-bold text-white mb-4">
                1. {t("cart.orderTypeLabel")}
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: "delivery", icon: Bike, label: t("cart.homeDelivery"), desc: t("checkout.deliveryDesc") },
                  { id: "dine-in", icon: Utensils, label: t("cart.dineIn"), desc: t("checkout.dineInDesc") },
                ].map(({ id, icon: Icon, label, desc }) => {
                  const active = orderType === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setOrderType(id)}
                      className={`text-left p-4 rounded-2xl border transition-all ${
                        active
                          ? "bg-gold-500/10 border-gold-400 shadow-glow"
                          : "bg-charcoal-950 border-white/10 hover:border-white/25"
                      }`}
                    >
                      <Icon className={`w-5 h-5 mb-2 ${active ? "text-gold-400" : "text-cream-200/70"}`} />
                      <p className="font-bold text-sm text-white">{label}</p>
                      <p className="text-[11px] text-cream-200/60 mt-0.5">{desc}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 2. Customer Contact Info */}
            <section className="rounded-3xl bg-charcoal-900 border border-white/10 p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-white">
                2. {t("checkout.contactInfo")}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-cream-100 mb-1.5">
                    {t("auth.fullName")}
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-4 py-3 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-cream-100 mb-1.5">
                    {t("auth.mobile")}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={customerMobile}
                    onChange={(e) => setCustomerMobile(normalizeMobile(e.target.value))}
                    className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-4 py-3 text-sm text-white"
                  />
                </div>
              </div>
            </section>

            {/* 3. Delivery Address OR Dine-In Table */}
            <section className="rounded-3xl bg-charcoal-900 border border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-white">
                  3. {orderType === "delivery" ? t("checkout.deliveryAddress") : t("checkout.tableSelection")}
                </h2>
                {orderType === "delivery" && addresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setAddingAddress((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gold-400 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {addingAddress ? t("checkout.useSavedAddress") : t("addresses.addNew")}
                  </button>
                )}
              </div>

              {orderType === "delivery" ? (
                !addingAddress && addresses.length > 0 ? (
                  <div className="space-y-3">
                    {addresses.map((addr) => {
                      const active = selectedAddressId === addr._id;
                      return (
                        <button
                          key={addr._id}
                          type="button"
                          onClick={() => setSelectedAddressId(addr._id)}
                          className={`w-full text-left p-4 rounded-2xl border flex items-start gap-3 transition-all ${
                            active
                              ? "bg-gold-500/10 border-gold-400"
                              : "bg-charcoal-950 border-white/10 hover:border-white/25"
                          }`}
                        >
                          <MapPin className={`w-4 h-4 mt-1 shrink-0 ${active ? "text-gold-400" : "text-cream-200/50"}`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-white">
                              {addr.fullName}{" "}
                              <span className="ml-1.5 text-[10px] uppercase px-2 py-0.5 rounded-full bg-white/10 text-gold-300">
                                {addr.addressType}
                              </span>
                            </p>
                            <p className="text-xs text-cream-200/75 mt-1">
                              {addr.houseNo}, {addr.street}, {addr.city}, {addr.district}, {addr.state} — {addr.pinCode}
                            </p>
                            <p className="text-xs text-cream-200/60 mt-0.5">{addr.mobile}</p>
                          </div>
                          {active && <CheckCircle2 className="w-5 h-5 text-gold-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { k: "fullName", l: t("auth.fullName"), p: "Full Name" },
                      { k: "mobile", l: t("auth.mobile"), p: "9876543210" },
                      { k: "houseNo", l: t("addresses.houseNo"), p: "Flat 302" },
                      { k: "street", l: t("addresses.street"), p: "Road No. 36, Jubilee Hills" },
                      { k: "city", l: t("addresses.city"), p: "Hyderabad" },
                      { k: "district", l: t("addresses.district"), p: "Hyderabad" },
                      { k: "state", l: t("addresses.state"), p: "Telangana" },
                      { k: "pinCode", l: t("addresses.pinCode"), p: "500033" },
                    ].map((f) => (
                      <div key={f.k}>
                        <label className="block text-[11px] font-semibold text-cream-200/80 mb-1">
                          {f.l}
                        </label>
                        <input
                          type="text"
                          value={newAddress[f.k]}
                          onChange={(e) => {
                            let val = e.target.value;
                            if (f.k === "mobile") val = normalizeMobile(val);
                            if (f.k === "pinCode") val = val.replace(/\D/g, "").slice(0, 6);
                            setNewAddress((prev) => ({ ...prev, [f.k]: val }));
                          }}
                          placeholder={f.p}
                          className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-3.5 py-2.5 text-sm text-white"
                        />
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-5 gap-2">
                    {TABLE_OPTIONS.map((tbl) => (
                      <button
                        key={tbl}
                        type="button"
                        onClick={() => setTableNumber(tbl)}
                        className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                          tableNumber === tbl
                            ? "bg-gold-400 text-charcoal-950 border-gold-400"
                            : "bg-charcoal-950 text-cream-100 border-white/15 hover:border-gold-400/50"
                        }`}
                      >
                        {tbl}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value.slice(0, 20))}
                    placeholder={t("checkout.customTablePlaceholder")}
                    className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-4 py-2.5 text-sm text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-cream-100 mb-1.5">
                  {t("foodDetails.specialInstructions")}
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder={t("checkout.instructionsPlaceholder")}
                  className="w-full rounded-xl bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-4 py-2.5 text-sm text-white resize-none"
                />
              </div>
            </section>

            {/* 4. Payment Method Selection */}
            <section className="rounded-3xl bg-charcoal-900 border border-white/10 p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                4. {t("checkout.paymentMethod")}
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              </h2>

              <div className="space-y-3">
                {/* Razorpay Online Payment Option */}
                <button
                  type="button"
                  onClick={() => setPaymentMethod("razorpay")}
                  className={`w-full text-left p-4 rounded-2xl border transition-all ${
                    paymentMethod === "razorpay"
                      ? "bg-gold-500/10 border-gold-400"
                      : "bg-charcoal-950 border-white/10 hover:border-white/25"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="w-10 h-10 rounded-xl bg-gold-500/15 text-gold-400 flex items-center justify-center shrink-0">
                        <CreditCard className="w-5 h-5" />
                      </span>
                      <div>
                        <p className="font-bold text-sm text-white">
                          {t("checkout.onlinePayment")}
                        </p>
                        <p className="text-xs text-cream-200/70 mt-0.5 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <Smartphone className="w-3.5 h-3.5 text-gold-400" />
                            UPI / Google Pay / PhonePe
                          </span>
                          <span>• Debit / Credit Card</span>
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        paymentConfig.razorpayConfigured
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {paymentConfig.razorpayConfigured ? "Test Mode" : "Setup Needed"}
                    </span>
                  </div>
                </button>

                {/* Honest configuration warning if Razorpay keys missing */}
                {paymentMethod === "razorpay" && !paymentConfig.loading && !paymentConfig.razorpayConfigured && (
                  <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 border border-amber-400/35 px-4 py-3 text-xs text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-amber-300 mb-0.5">
                        {t("checkout.razorpaySetupTitle")}
                      </p>
                      <p>{t("checkout.razorpayNotConfigured")}</p>
                    </div>
                  </div>
                )}

                {/* Cash Option (COD for Delivery / Cash at Restaurant for Dine-In) */}
                {orderType === "delivery" ? (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={`w-full text-left p-4 rounded-2xl border flex items-center gap-3 transition-all ${
                      paymentMethod === "cod"
                        ? "bg-gold-500/10 border-gold-400"
                        : "bg-charcoal-950 border-white/10 hover:border-white/25"
                    }`}
                  >
                    <span className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                      <Banknote className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="font-bold text-sm text-white">{t("checkout.cod")}</p>
                      <p className="text-xs text-cream-200/70">{t("checkout.codDesc")}</p>
                    </div>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cash_at_restaurant")}
                    className={`w-full text-left p-4 rounded-2xl border flex items-center gap-3 transition-all ${
                      paymentMethod === "cash_at_restaurant"
                        ? "bg-gold-500/10 border-gold-400"
                        : "bg-charcoal-950 border-white/10 hover:border-white/25"
                    }`}
                  >
                    <span className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                      <Banknote className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="font-bold text-sm text-white">{t("checkout.cashAtRestaurant")}</p>
                      <p className="text-xs text-cream-200/70">{t("checkout.cashAtRestaurantDesc")}</p>
                    </div>
                  </button>
                )}
              </div>
            </section>
          </div>

          {/* Right Server-Verified Order Summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-28">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl bg-charcoal-900 border border-gold-500/25 p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-gold-400" />
                  {t("billing.summaryTitle")}
                </h2>
                {billLoading && <Loader2 className="w-4 h-4 animate-spin text-gold-400" />}
              </div>

              {/* Items Mini List */}
              <ul className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {items.map((item) => (
                  <li key={item.cartKey} className="flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-10 h-10 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-white truncate">{item.name}</p>
                        <p className="text-[11px] text-cream-200/60">
                          {item.quantity} × {formatINR(item.price)}
                        </p>
                      </div>
                    </div>
                    <span className="font-semibold text-cream-100 shrink-0">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <CouponBox />

              {billError && (
                <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-lg px-3 py-2">
                  {billError}
                </p>
              )}

              <dl className="space-y-2.5 text-sm pt-2 border-t border-white/10">
                <div className="flex justify-between text-cream-200/80">
                  <dt>{t("billing.itemTotal")}</dt>
                  <dd>{formatINR(activeBill.itemTotal, { showDecimals: true })}</dd>
                </div>
                {activeBill.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-400 font-semibold">
                    <dt>
                      {t("billing.discount")}{" "}
                      {activeBill.couponCode || coupon?.code
                        ? `(${activeBill.couponCode || coupon?.code})`
                        : ""}
                    </dt>
                    <dd>− {formatINR(activeBill.discountAmount, { showDecimals: true })}</dd>
                  </div>
                )}
                <div className="flex justify-between text-white font-semibold pt-2 border-t border-white/10">
                  <dt>{t("billing.subtotal")}</dt>
                  <dd>{formatINR(activeBill.subtotal, { showDecimals: true })}</dd>
                </div>
                <div className="flex justify-between text-cream-200/80">
                  <dt>
                    {t("billing.gst")} ({activeBill.gstPercent}%)
                  </dt>
                  <dd>{formatINR(activeBill.gstAmount, { showDecimals: true })}</dd>
                </div>
                <div className="flex justify-between text-cream-200/80">
                  <dt>{t("billing.deliveryCharge")}</dt>
                  <dd>
                    {orderType === "dine-in" || activeBill.deliveryCharge === 0 ? (
                      <span className="text-emerald-400 font-semibold">{t("billing.free")}</span>
                    ) : (
                      formatINR(activeBill.deliveryCharge, { showDecimals: true })
                    )}
                  </dd>
                </div>
              </dl>

              <div className="pt-4 border-t border-gold-500/30 flex items-center justify-between">
                <span className="font-display text-lg font-bold">{t("billing.finalAmount")}</span>
                <span className="text-2xl font-bold text-gold-400">
                  {formatINR(activeBill.finalTotal, { showDecimals: true })}
                </span>
              </div>

              <button
                type="submit"
                disabled={
                  submitting ||
                  (paymentMethod === "razorpay" && !paymentConfig.razorpayConfigured)
                }
                className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-full bg-gradient-to-r from-gold-400 via-gold-500 to-spice-500 text-charcoal-950 font-bold text-sm shadow-glow hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {paymentMethod === "razorpay"
                  ? t("checkout.payNow", {
                      amount: formatINR(activeBill.finalTotal, { showDecimals: true }),
                    })
                  : t("checkout.placeOrder", {
                      amount: formatINR(activeBill.finalTotal, { showDecimals: true }),
                    })}
              </button>

              <p className="text-[11px] text-center text-cream-200/50">
                {t("checkout.securityNote")}
              </p>
            </motion.div>
          </aside>
        </form>
      </div>
    </main>
  );
}

export default CheckoutPage;
