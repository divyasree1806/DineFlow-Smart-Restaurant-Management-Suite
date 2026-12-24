import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Home,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.jsx";
import {
  isValidMobile,
  isValidPinCode,
  normalizeMobile,
} from "../../utils/validation.js";

const toastStyle = {
  background: "#1E1E24",
  color: "#FDFBF7",
  border: "1px solid rgba(244, 201, 93, 0.35)",
};

const EMPTY_FORM = {
  fullName: "",
  mobile: "",
  houseNo: "",
  street: "",
  city: "",
  district: "",
  state: "",
  pinCode: "",
  addressType: "Home",
  isDefault: false,
};

const TYPE_ICON = {
  Home,
  Work: Briefcase,
  Other: MapPin,
};

function AddressesPage() {
  const { t } = useTranslation();
  const { user, addAddress, updateAddress, deleteAddress, setDefaultAddress } = useAuth();

  const addresses = user?.addresses || [];
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const openAddForm = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      fullName: user?.name || "",
      mobile: user?.mobile || "",
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEditForm = (addr) => {
    setEditingId(addr._id);
    setForm({
      fullName: addr.fullName || "",
      mobile: addr.mobile || "",
      houseNo: addr.houseNo || "",
      street: addr.street || "",
      city: addr.city || "",
      district: addr.district || "",
      state: addr.state || "",
      pinCode: addr.pinCode || "",
      addressType: addr.addressType || "Home",
      isDefault: Boolean(addr.isDefault),
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let nextValue = type === "checkbox" ? checked : value;
    if (name === "mobile") nextValue = normalizeMobile(value);
    if (name === "pinCode") nextValue = String(value).replace(/\D/g, "").slice(0, 6);
    setForm((prev) => ({ ...prev, [name]: nextValue }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = t("auth.errors.nameRequired");
    if (!isValidMobile(form.mobile)) next.mobile = t("auth.errors.mobileInvalid");
    if (!form.houseNo.trim()) next.houseNo = t("addresses.required");
    if (!form.street.trim()) next.street = t("addresses.required");
    if (!form.city.trim()) next.city = t("addresses.required");
    if (!form.district.trim()) next.district = t("addresses.required");
    if (!form.state.trim()) next.state = t("addresses.required");
    if (!isValidPinCode(form.pinCode)) next.pinCode = t("addresses.pinInvalid");
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (editingId) {
        await updateAddress(editingId, form);
        toast.success(t("addresses.updatedToast"), { style: toastStyle });
      } else {
        await addAddress(form);
        toast.success(t("addresses.addedToast"), { style: toastStyle });
      }
      setFormOpen(false);
      setEditingId(null);
    } catch (err) {
      toast.error(err?.response?.data?.message || t("auth.errors.genericError"), {
        style: toastStyle,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (addrId) => {
    try {
      await deleteAddress(addrId);
      toast.success(t("addresses.deletedToast"), { style: toastStyle });
    } catch (err) {
      toast.error(err?.response?.data?.message || t("auth.errors.genericError"), {
        style: toastStyle,
      });
    }
  };

  const handleSetDefault = async (addrId) => {
    try {
      await setDefaultAddress(addrId);
      toast.success(t("addresses.defaultUpdated"), { style: toastStyle });
    } catch (err) {
      toast.error(err?.response?.data?.message || t("auth.errors.genericError"), {
        style: toastStyle,
      });
    }
  };

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-28 pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-9">
          <div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-400 hover:underline mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {t("dashboard.goToDashboard")}
            </Link>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
              {t("addresses.title")}
            </h1>
            <p className="text-cream-200/70 text-sm mt-1">{t("addresses.subtitle")}</p>
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm shadow-glow hover:brightness-110 transition-all"
          >
            <Plus className="w-4 h-4" />
            {t("addresses.addNew")}
          </button>
        </div>

        {/* Address Form Panel */}
        <AnimatePresence>
          {formOpen && (
            <motion.form
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              onSubmit={handleSubmit}
              className="mb-9 rounded-3xl bg-charcoal-900 border border-gold-500/30 p-6 sm:p-8 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-2xl font-bold text-gold-400">
                  {editingId ? t("addresses.editTitle") : t("addresses.addTitle")}
                </h2>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="p-2 rounded-full hover:bg-white/10 text-cream-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { name: "fullName", label: t("auth.fullName"), placeholder: t("auth.fullNamePlaceholder") },
                  { name: "mobile", label: t("auth.mobile"), placeholder: "9876543210" },
                  { name: "houseNo", label: t("addresses.houseNo"), placeholder: "Flat 302, Green Park" },
                  { name: "street", label: t("addresses.street"), placeholder: "Road No. 36, Jubilee Hills" },
                  { name: "city", label: t("addresses.city"), placeholder: "Hyderabad" },
                  { name: "district", label: t("addresses.district"), placeholder: "Hyderabad" },
                  { name: "state", label: t("addresses.state"), placeholder: "Telangana" },
                  { name: "pinCode", label: t("addresses.pinCode"), placeholder: "500033" },
                ].map((field) => (
                  <div key={field.name}>
                    <label
                      htmlFor={`addr-${field.name}`}
                      className="block text-xs font-semibold text-cream-100 mb-1.5"
                    >
                      {field.label}
                    </label>
                    <input
                      id={`addr-${field.name}`}
                      name={field.name}
                      type="text"
                      value={form[field.name]}
                      onChange={handleChange}
                      placeholder={field.placeholder}
                      className={`w-full rounded-xl bg-charcoal-950 border px-4 py-2.5 text-sm text-white placeholder:text-cream-200/40 focus:outline-none ${
                        errors[field.name]
                          ? "border-red-500/70"
                          : "border-white/15 focus:border-gold-400"
                      }`}
                    />
                    {errors[field.name] && (
                      <p className="mt-1 text-xs text-red-400">{errors[field.name]}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="flex items-center gap-2">
                  {["Home", "Work", "Other"].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, addressType: type }))}
                      className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all ${
                        form.addressType === type
                          ? "bg-gold-400 text-charcoal-950 border-gold-400"
                          : "bg-charcoal-950 text-cream-100 border-white/15 hover:border-gold-400/50"
                      }`}
                    >
                      {t(`addresses.type${type}`)}
                    </button>
                  ))}
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-cream-100 cursor-pointer">
                  <input
                    type="checkbox"
                    name="isDefault"
                    checked={form.isDefault}
                    onChange={handleChange}
                    className="rounded border-white/20 bg-charcoal-950 text-gold-400"
                  />
                  {t("addresses.setAsDefault")}
                </label>
              </div>

              <div className="pt-3 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? t("profile.saveChanges") : t("addresses.saveAddress")}
                </button>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-5 py-3 rounded-full border border-white/15 text-sm text-cream-200 hover:text-white"
                >
                  {t("cart.cancel")}
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Saved Address Cards */}
        {addresses.length === 0 ? (
          <div className="rounded-3xl bg-charcoal-900 border border-white/10 px-6 py-16 text-center">
            <MapPin className="w-12 h-12 text-gold-400/50 mx-auto mb-4" />
            <h2 className="font-display text-2xl font-bold text-white mb-2">
              {t("addresses.emptyTitle")}
            </h2>
            <p className="text-cream-200/70 text-sm mb-6">{t("addresses.emptySubtitle")}</p>
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm"
            >
              <Plus className="w-4 h-4" />
              {t("addresses.addNew")}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {addresses.map((addr) => {
              const Icon = TYPE_ICON[addr.addressType] || MapPin;
              return (
                <div
                  key={addr._id}
                  className={`rounded-2xl bg-charcoal-900 border p-6 flex flex-col justify-between shadow-xl transition-colors ${
                    addr.isDefault ? "border-gold-400/60" : "border-white/10"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 text-gold-400 text-xs font-semibold">
                        <Icon className="w-3.5 h-3.5" />
                        {t(`addresses.type${addr.addressType || "Home"}`)}
                      </span>
                      {addr.isDefault && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {t("addresses.defaultBadge")}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-bold text-white">{addr.fullName}</h3>
                    <p className="text-xs text-gold-400/90 mt-0.5 mb-3">{addr.mobile}</p>
                    <p className="text-sm text-cream-200/80 leading-relaxed">
                      {addr.houseNo}, {addr.street}, {addr.city}, {addr.district}, {addr.state} —{" "}
                      <span className="font-semibold text-white">{addr.pinCode}</span>
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(addr)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-white/15 hover:border-gold-400/50 text-xs text-cream-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        {t("addresses.edit")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(addr._id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-red-400/35 hover:bg-red-500/10 text-xs text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {t("cart.remove")}
                      </button>
                    </div>

                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefault(addr._id)}
                        className="text-xs font-semibold text-gold-400 hover:underline"
                      >
                        {t("addresses.makeDefault")}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default AddressesPage;
