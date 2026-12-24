export const LANGUAGES = [
  { code: "en", label: "English", native: "English", short: "EN" },
  { code: "te", label: "Telugu", native: "తెలుగు", short: "తె" },
  { code: "hi", label: "Hindi", native: "हिन्दी", short: "हि" },
  { code: "ta", label: "Tamil", native: "தமிழ்", short: "த" },
  { code: "kn", label: "Kannada", native: "ಕನ್ನಡ", short: "ಕ" },
  { code: "ml", label: "Malayalam", native: "മലയാളം", short: "മ" },
];

export const RESTAURANT_INFO = {
  name: "DineFlow",
  address: "42 Jubilee Hills Road No. 36, Hyderabad, Telangana 500033",
  phone: "+91 98765 43210",
  email: "hello@dineflow.in",
  mapEmbedUrl:
    "https://www.openstreetmap.org/export/embed.html?bbox=78.3920%2C17.4200%2C78.4200%2C17.4400&layer=mapnik&marker=17.4319%2C78.4073",
  mapExternalUrl: "https://maps.google.com/?q=Jubilee+Hills+Road+36+Hyderabad",
};

export const FOOD_CATEGORIES = [
  {
    id: "north-indian",
    slug: "north-indian",
    i18nKey: "categories.northIndian",
    image: "/images/north-indian.jpg",
    itemCount: 10,
    accent: "from-amber-500/80 to-orange-700/80",
  },
  {
    id: "south-indian",
    slug: "south-indian",
    i18nKey: "categories.southIndian",
    image: "/images/south-indian.jpg",
    itemCount: 10,
    accent: "from-yellow-500/80 to-amber-700/80",
  },
  {
    id: "tea-coffee",
    slug: "tea-coffee",
    i18nKey: "categories.teaCoffee",
    image: "/images/tea-coffee.jpg",
    itemCount: 8,
    accent: "from-orange-400/80 to-amber-800/80",
  },
  {
    id: "cold-drinks",
    slug: "cold-drinks",
    i18nKey: "categories.coldDrinks",
    image: "/images/cold-drinks.jpg",
    itemCount: 9,
    accent: "from-amber-400/80 to-orange-600/80",
  },
  {
    id: "indian-snacks",
    slug: "indian-snacks",
    i18nKey: "categories.indianSnacks",
    image: "/images/indian-snacks.jpg",
    itemCount: 9,
    accent: "from-orange-500/80 to-red-700/80",
  },
  {
    id: "chinese",
    slug: "chinese",
    i18nKey: "categories.chinese",
    image: "/images/chinese-food.jpg",
    itemCount: 8,
    accent: "from-yellow-600/80 to-orange-800/80",
  },
];

export const FEATURED_DISHES = [
  {
    id: "paneer-butter-masala",
    category: "north-indian",
    i18nKey: "featured.dishes.paneerButterMasala",
    image: "/images/north-indian.jpg",
    price: 299,
    rating: 4.9,
    prepTime: 18,
    veg: true,
    bestseller: true,
  },
  {
    id: "masala-dosa",
    category: "south-indian",
    i18nKey: "featured.dishes.masalaDosa",
    image: "/images/south-indian.jpg",
    price: 149,
    rating: 4.8,
    prepTime: 12,
    veg: true,
    bestseller: true,
  },
  {
    id: "veg-dum-biryani",
    category: "north-indian",
    i18nKey: "featured.dishes.vegBiryani",
    image: "/images/veg-biryani.jpg",
    price: 279,
    rating: 4.9,
    prepTime: 22,
    veg: true,
    bestseller: true,
  },
  {
    id: "idli-medu-vada",
    category: "south-indian",
    i18nKey: "featured.dishes.idliVada",
    image: "/images/idli-vada.jpg",
    price: 129,
    rating: 4.8,
    prepTime: 10,
    veg: true,
    bestseller: false,
  },
  {
    id: "pav-bhaji",
    category: "indian-snacks",
    i18nKey: "featured.dishes.pavBhaji",
    image: "/images/pav-bhaji.jpg",
    price: 159,
    rating: 4.7,
    prepTime: 14,
    veg: true,
    bestseller: true,
  },
  {
    id: "hakka-noodles",
    category: "chinese",
    i18nKey: "featured.dishes.hakkaNoodles",
    image: "/images/chinese-food.jpg",
    price: 219,
    rating: 4.8,
    prepTime: 15,
    veg: true,
    bestseller: false,
  },
  {
    id: "veg-manchurian",
    category: "chinese",
    i18nKey: "featured.dishes.vegManchurian",
    image: "/images/veg-manchurian.jpg",
    price: 229,
    rating: 4.9,
    prepTime: 16,
    veg: true,
    bestseller: true,
  },
  {
    id: "masala-chai-coffee",
    category: "tea-coffee",
    i18nKey: "featured.dishes.masalaChaiCoffee",
    image: "/images/tea-coffee.jpg",
    price: 99,
    rating: 4.9,
    prepTime: 8,
    veg: true,
    bestseller: false,
  },
];

export const GUEST_REVIEWS = [
  {
    id: "rev-1",
    name: "Ananya Reddy",
    location: "Hyderabad",
    rating: 5,
    tag: "Dine-In",
    comment:
      "The Paneer Butter Masala and crispy Masala Dosa tasted truly extraordinary. Warm ambience, spotless service, and instant QR ordering made our family dinner effortless.",
  },
  {
    id: "rev-2",
    name: "Karthik Nair",
    location: "Kochi",
    rating: 5,
    tag: "Home Delivery",
    comment:
      "Ordered Veg Dum Biryani, Hakka Noodles, and Masala Chai. Everything arrived piping hot in under 30 minutes with authentic flavours and neat packaging.",
  },
  {
    id: "rev-3",
    name: "Priya Sharma",
    location: "Bengaluru",
    rating: 5,
    tag: "Table Reservation",
    comment:
      "Booked a table in seconds for my parents' anniversary. The Veg Manchurian, Butter Pav Bhaji, and frothy filter coffee won everyone over!",
  },
];

export const formatINR = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
