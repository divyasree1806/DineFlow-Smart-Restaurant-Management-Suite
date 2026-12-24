import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpDown,
  Ban,
  Filter,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
  UtensilsCrossed,
  X,
} from "lucide-react";
import api from "../services/api.js";
import { useCart } from "../context/CartContext.jsx";
import {
  FALLBACK_MENU_ITEMS,
  MENU_CATEGORY_META,
} from "../data/menuCatalog.js";
import MenuCard from "../components/MenuCard.jsx";
import FoodDetailsModal from "../components/FoodDetailsModal.jsx";
import AmbientVideoBackground from "../components/AmbientVideoBackground.jsx";

const PRICE_PRESETS = [
  { id: "all", min: "", max: "", labelKey: "menu.priceAll" },
  { id: "under100", min: "", max: "100", labelKey: "menu.priceUnder100" },
  { id: "100to200", min: "100", max: "200", labelKey: "menu.price100to200" },
  { id: "200to300", min: "200", max: "300", labelKey: "menu.price200to300" },
  { id: "above300", min: "300", max: "", labelKey: "menu.priceAbove300" },
];

const applyLocalFilters = (items, { search, category, foodType, minPrice, maxPrice, sort }) => {
  let result = [...items];

  if (category && category !== "all") {
    result = result.filter((item) => item.category === category);
  }
  if (foodType && foodType !== "all") {
    result = result.filter((item) => item.foodType === foodType);
  }
  if (minPrice !== "") {
    const min = Number(minPrice);
    if (!Number.isNaN(min)) result = result.filter((item) => item.price >= min);
  }
  if (maxPrice !== "") {
    const max = Number(maxPrice);
    if (!Number.isNaN(max)) result = result.filter((item) => item.price <= max);
  }
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    result = result.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.ingredients || []).some((ing) => ing.toLowerCase().includes(q))
    );
  }

  result.sort((a, b) => {
    if (a.availability !== b.availability) return a.availability ? -1 : 1;
    switch (sort) {
      case "price_asc":
        return a.price - b.price || a.name.localeCompare(b.name);
      case "price_desc":
        return b.price - a.price || a.name.localeCompare(b.name);
      case "rating":
        return (b.rating || 0) - (a.rating || 0);
      case "popularity":
      default:
        return (b.popularity || 0) - (a.popularity || 0);
    }
  });

  return result;
};

function MenuPage() {
  const { t } = useTranslation();
  const { addToCart } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get("category") || "all";
  const validInitialCategory = MENU_CATEGORY_META.some(
    (c) => c.slug === initialCategory
  )
    ? initialCategory
    : "all";

  const [category, setCategory] = useState(validInitialCategory);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [foodType, setFoodType] = useState("all");
  const [pricePreset, setPricePreset] = useState("all");
  const [sort, setSort] = useState("popularity");

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  // Sync URL query param when navigated from homepage/footer
  useEffect(() => {
    const paramCat = searchParams.get("category") || "all";
    const safeCat = MENU_CATEGORY_META.some((c) => c.slug === paramCat)
      ? paramCat
      : "all";
    setCategory(safeCat);
  }, [searchParams]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const activePriceBounds = useMemo(
    () => PRICE_PRESETS.find((p) => p.id === pricePreset) || PRICE_PRESETS[0],
    [pricePreset]
  );

  // Fetch menu items from backend REST API (graceful fallback if API offline)
  useEffect(() => {
    let active = true;

    const fetchMenu = async () => {
      setLoading(true);
      try {
        const params = {
          sort,
          ...(category !== "all" ? { category } : {}),
          ...(foodType !== "all" ? { foodType } : {}),
          ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
          ...(activePriceBounds.min !== "" ? { minPrice: activePriceBounds.min } : {}),
          ...(activePriceBounds.max !== "" ? { maxPrice: activePriceBounds.max } : {}),
        };

        const { data } = await api.get("/menu", { params });
        if (!active) return;

        if (Array.isArray(data?.data) && data.data.length > 0) {
          setItems(data.data);
          setUsingFallback(false);
        } else if (
          Array.isArray(data?.data) &&
          data.data.length === 0 &&
          (debouncedSearch.trim() ||
            category !== "all" ||
            foodType !== "all" ||
            pricePreset !== "all")
        ) {
          setItems([]);
          setUsingFallback(false);
        } else {
          // Empty DB before seeding — display fallback catalog cleanly with notice
          setItems(
            applyLocalFilters(FALLBACK_MENU_ITEMS, {
              search: debouncedSearch,
              category,
              foodType,
              minPrice: activePriceBounds.min,
              maxPrice: activePriceBounds.max,
              sort,
            })
          );
          setUsingFallback(true);
        }
      } catch {
        if (!active) return;
        setItems(
          applyLocalFilters(FALLBACK_MENU_ITEMS, {
            search: debouncedSearch,
            category,
            foodType,
            minPrice: activePriceBounds.min,
            maxPrice: activePriceBounds.max,
            sort,
          })
        );
        setUsingFallback(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchMenu();
    return () => {
      active = false;
    };
  }, [category, debouncedSearch, foodType, activePriceBounds, sort, pricePreset]);

  const handleCategoryChange = (slug) => {
    setCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug === "all") next.delete("category");
    else next.set("category", slug);
    setSearchParams(next, { replace: true });
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setFoodType("all");
    setPricePreset("all");
    setSort("popularity");
    handleCategoryChange("all");
  };

  const availableItems = useMemo(
    () => items.filter((item) => item.availability !== false),
    [items]
  );
  const unavailableItems = useMemo(
    () => items.filter((item) => item.availability === false),
    [items]
  );

  const hasActiveFilters =
    Boolean(debouncedSearch.trim()) ||
    category !== "all" ||
    foodType !== "all" ||
    pricePreset !== "all" ||
    sort !== "popularity";

  return (
    <main className="min-h-screen bg-charcoal-950 text-white pt-24 pb-24">
      {/* Menu Hero Banner with Lazy Cinematic Food Preparation Video */}
      <section className="relative overflow-hidden bg-charcoal-900 border-b border-gold-500/15 py-14 sm:py-16">
        <AmbientVideoBackground
          src="/videos/food-preparation.mp4"
          fallbackImage="/images/chinese-food.jpg"
          lazy={true}
          overlayClassName="bg-gradient-to-b from-charcoal-950/85 via-charcoal-950/75 to-charcoal-950/92"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gold-500/10 border border-gold-400/30 text-gold-400 text-xs font-semibold uppercase tracking-[0.22em] mb-4"
          >
            <UtensilsCrossed className="w-3.5 h-3.5" />
            {t("menu.eyebrow")}
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-4"
          >
            {t("menu.title")}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14 }}
            className="max-w-2xl mx-auto text-cream-200/80 text-base sm:text-lg"
          >
            {t("menu.subtitle")}
          </motion.p>

          {/* Search Input */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mt-8 max-w-2xl mx-auto relative"
          >
            <Search className="w-5 h-5 text-gold-400 absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t("menu.searchPlaceholder")}
              aria-label={t("menu.searchPlaceholder")}
              className="w-full rounded-full bg-charcoal-950/90 border border-white/15 focus:border-gold-400 focus:outline-none pl-13 pr-12 py-4 text-sm sm:text-base text-white placeholder:text-cream-200/45 shadow-xl transition-colors"
              style={{ paddingLeft: "3.25rem" }}
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label={t("menu.clearSearch")}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-white/10 text-cream-200/70 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </motion.div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Category Pills */}
        <div
          className="flex items-center gap-2.5 overflow-x-auto pb-3 mb-6 scrollbar-none"
          role="tablist"
          aria-label={t("menu.categoriesLabel")}
        >
          {MENU_CATEGORY_META.map((cat) => {
            const active = category === cat.slug;
            const label =
              cat.slug === "all" ? t(cat.i18nKey) : t(`${cat.i18nKey}.name`);
            return (
              <button
                key={cat.slug}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleCategoryChange(cat.slug)}
                className={`shrink-0 px-5 py-2.5 rounded-full text-sm font-semibold border transition-all duration-200 ${
                  active
                    ? "bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 border-transparent shadow-glow"
                    : "bg-charcoal-900 border-white/15 text-cream-100 hover:border-gold-400/50 hover:text-gold-400"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Filter & Sort Controls Bar */}
        <div className="rounded-2xl bg-charcoal-900 border border-white/10 p-4 sm:p-5 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-gold-400 mr-1">
              <Filter className="w-3.5 h-3.5" />
              {t("menu.filters")}
            </span>

            {/* Veg / Non-Veg Toggle */}
            <div className="inline-flex rounded-full bg-charcoal-950 p-1 border border-white/10">
              {[
                { id: "all", label: t("menu.allTypes") },
                { id: "veg", label: t("menu.veg"), dot: "bg-emerald-500" },
                { id: "non-veg", label: t("menu.nonVeg"), dot: "bg-red-500" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFoodType(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    foodType === opt.id
                      ? "bg-gold-500/20 text-gold-400"
                      : "text-cream-200/70 hover:text-white"
                  }`}
                >
                  {opt.dot && (
                    <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
                  )}
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Price Range Select */}
            <select
              value={pricePreset}
              onChange={(e) => setPricePreset(e.target.value)}
              aria-label={t("menu.priceRange")}
              className="rounded-full bg-charcoal-950 border border-white/15 focus:border-gold-400 focus:outline-none px-4 py-2 text-xs font-medium text-cream-100"
            >
              {PRICE_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {t(preset.labelKey)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Sort Select */}
            <div className="inline-flex items-center gap-2 rounded-full bg-charcoal-950 border border-white/15 px-3.5 py-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-gold-400" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label={t("menu.sortBy")}
                className="bg-transparent focus:outline-none text-xs font-medium text-cream-100"
              >
                <option value="popularity" className="bg-charcoal-900">
                  {t("menu.sortPopularity")}
                </option>
                <option value="rating" className="bg-charcoal-900">
                  {t("menu.sortRating")}
                </option>
                <option value="price_asc" className="bg-charcoal-900">
                  {t("menu.sortPriceLow")}
                </option>
                <option value="price_desc" className="bg-charcoal-900">
                  {t("menu.sortPriceHigh")}
                </option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-spice-500/40 text-spice-400 hover:bg-spice-500/10 text-xs font-semibold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t("menu.resetFilters")}
              </button>
            )}
          </div>
        </div>

        {/* Fallback Info Banner (subtle, honest) */}
        {usingFallback && !loading && (
          <div className="mb-7 flex items-start gap-3 rounded-2xl bg-amber-500/10 border border-amber-400/30 px-4 py-3 text-xs sm:text-sm text-amber-200">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <p>{t("menu.fallbackNotice")}</p>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="py-12">
            <div className="flex items-center justify-center gap-2 text-gold-400 text-sm mb-8">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{t("menu.loading")}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-charcoal-900 border border-white/5 overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-charcoal-800" />
                  <div className="p-5 space-y-3">
                    <div className="h-5 w-3/4 bg-charcoal-800 rounded" />
                    <div className="h-3 w-full bg-charcoal-800 rounded" />
                    <div className="h-3 w-2/3 bg-charcoal-800 rounded" />
                    <div className="h-9 w-full bg-charcoal-800 rounded-full mt-4" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 px-4 rounded-3xl bg-charcoal-900 border border-white/10">
            <UtensilsCrossed className="w-12 h-12 text-gold-400/50 mx-auto mb-4" />
            <h2 className="font-display text-2xl font-bold text-white mb-2">
              {t("menu.noResultsTitle")}
            </h2>
            <p className="text-cream-200/70 text-sm mb-6">
              {t("menu.noResultsSubtitle")}
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-gold-400 to-spice-500 text-charcoal-950 font-bold text-sm"
            >
              <RotateCcw className="w-4 h-4" />
              {t("menu.resetFilters")}
            </button>
          </div>
        ) : (
          <div className="space-y-16">
            {/* Available Dishes Section */}
            {availableItems.length > 0 && (
              <section aria-labelledby="available-heading">
                <div className="flex items-center justify-between gap-4 mb-6">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-5 h-5 text-gold-400" />
                    <h2
                      id="available-heading"
                      className="font-display text-2xl sm:text-3xl font-bold text-white"
                    >
                      {t("menu.availableSection")}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                      {availableItems.length}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {availableItems.map((item, idx) => (
                    <MenuCard
                      key={item._id || item.slug}
                      item={item}
                      index={idx}
                      onViewDetails={setSelectedItem}
                      onAddToCart={(dish) => addToCart(dish, 1)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Unavailable Dishes Section (Displayed Separately) */}
            {unavailableItems.length > 0 && (
              <section
                aria-labelledby="unavailable-heading"
                className="pt-10 border-t border-white/10"
              >
                <div className="flex items-center gap-2.5 mb-6">
                  <Ban className="w-5 h-5 text-red-400" />
                  <h2
                    id="unavailable-heading"
                    className="font-display text-2xl sm:text-3xl font-bold text-cream-200"
                  >
                    {t("menu.unavailableSection")}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-bold">
                    {unavailableItems.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {unavailableItems.map((item, idx) => (
                    <MenuCard
                      key={item._id || item.slug}
                      item={item}
                      index={idx}
                      onViewDetails={setSelectedItem}
                      onAddToCart={(dish) => addToCart(dish, 1)}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {/* Food Details Modal */}
      <FoodDetailsModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onAddToCart={addToCart}
      />
    </main>
  );
}

export default MenuPage;
