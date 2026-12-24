import MenuItem from "../models/MenuItem.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Coupon from "../models/Coupon.js";
import { isDbConnected } from "../config/db.js";
import { getBillingConfig } from "../config/billing.js";

const BUSINESS_CONTACT = {
  address: "42 Jubilee Hills Road No. 36, Hyderabad, Telangana 500033",
  phone: "+91 98765 43210",
  email: "hello@dineflow.in",
  hours: "Mon – Sun: 8:00 AM – 11:00 PM",
};

const CATEGORY_KEYWORDS = [
  { slug: "north-indian", label: "North Indian", words: ["north indian", "paneer", "naan", "roti", "dal", "biryani", "paratha", "chole", "thali", "ఉత్తర", "उत्तर", "வட இந்திய", "ಉತ್ತರ", "നോർത്ത്"] },
  { slug: "south-indian", label: "South Indian", words: ["south indian", "dosa", "idli", "vada", "pongal", "uttapam", "sambar", "meals", "దక్షిణ", "दक्षिण", "தென்னிந்திய", "ದಕ್ಷಿಣ", "സൗത്ത്"] },
  { slug: "tea-coffee", label: "Tea & Coffee", words: ["tea", "chai", "coffee", "cappuccino", "filter coffee", "ginger tea", "టీ", "కాఫీ", "चाय", "कॉफ़ी", "டீ", "காபி", "ಚಹಾ", "ಕಾಫಿ", "ചായ", "കോഫി"] },
  { slug: "cold-drinks", label: "Cold Drinks & Beverages", words: ["cold drink", "juice", "milkshake", "lassi", "buttermilk", "lime", "mango", "beverage", "shake", "కూల్", "జ్యూస్", "जूस", "लस्सी", "குளிர்பானம்", "ಜ್ಯೂಸ್", "ജ്യൂസ്"] },
  { slug: "indian-snacks", label: "Indian Snacks", words: ["snack", "samosa", "bajji", "pakoda", "punugulu", "pani puri", "pav bhaji", "cutlet", "bonda", "chaat", "స్నాక్స్", "సమోసా", "स्नैक्स", "समोसा", "ஸ்நாக்ஸ்", "ಸ್ನ್ಯಾಕ್ಸ್", "സ്നാക്സ്"] },
  { slug: "chinese", label: "Chinese Food", words: ["chinese", "noodles", "hakka", "schezwan", "fried rice", "manchurian", "chilli paneer", "spring roll", "చైనీస్", "चाइनीज़", "சீன", "ಚೈನೀಸ್", "ചൈനീസ്"] },
];

const SUPPORTED_LANGS = new Set(["en", "te", "hi", "ta", "kn", "ml"]);
const resolveLang = (lang) => {
  const code = String(lang || "en").slice(0, 2).toLowerCase();
  return SUPPORTED_LANGS.has(code) ? code : "en";
};

const M = {
  greeting: {
    en: "Welcome to DineFlow! I can help you explore dishes with real prices, get recommendations, check active coupons, navigate to Menu/Cart/Reservations, or securely look up your real orders and payments.",
    te: "DineFlow కు స్వాగతం! వంటకాల ధరలు, సిఫార్సులు, కూపన్లు, టేబుల్ రిజర్వేషన్లు లేదా మీ నిజమైన ఆర్డర్ మరియు చెల్లింపు వివరాలను సురక్షితంగా తెలుసుకోవడానికి నేను సహాయం చేస్తాను.",
    hi: "DineFlow में आपका स्वागत है! मैं आपको व्यंजनों की असली कीमतें, सिफ़ारिशें, कूपन, रिज़र्वेशन और आपके वास्तविक ऑर्डर व भुगतान विवरण देखने में मदद कर सकता हूँ।",
    ta: "DineFlow-க்கு வரவேற்கிறோம்! உணவு விலைகள், பரிந்துரைகள், கூப்பன்கள், முன்பதிவு மற்றும் உங்கள் உண்மையான ஆர்டர்/கட்டண விவரங்களை அறிய நான் உதவுவேன்.",
    kn: "DineFlow ಗೆ ಸ್ವಾಗತ! ಭಕ್ಷ್ಯಗಳ ಬೆಲೆ, ಶಿಫಾರಸುಗಳು, ಕೂಪನ್‌ಗಳು, ಟೇಬಲ್ ಮೀಸಲಾತಿ ಅಥವಾ ನಿಮ್ಮ ನೈಜ ಆರ್ಡರ್ ಮತ್ತು ಪಾವತಿ ವಿವರಗಳನ್ನು ಪಡೆಯಲು ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ.",
    ml: "DineFlow-യിലേക്ക് സ്വാഗതം! വിഭവങ്ങളുടെ വില, ശുപാർശകൾ, കൂപ്പണുകൾ, ബുക്കിംഗ്, നിങ്ങളുടെ യഥാർത്ഥ ഓർഡർ/പേയ്മെന്റ് വിവരങ്ങൾ എന്നിവ അറിയാൻ ഞാൻ സഹായിക്കാം.",
  },
  loginForOrders: {
    en: "For your privacy and security, please log in to view your real order status and payment details. I never guess or share order information without verification.",
    te: "మీ భద్రత మరియు గోప్యత కోసం, మీ ఆర్డర్ మరియు చెల్లింపు వివరాలను చూడటానికి దయచేసి లాగిన్ చేయండి.",
    hi: "आपकी सुरक्षा और गोपनीयता के लिए, कृपया अपने ऑर्डर और भुगतान की वास्तविक जानकारी देखने के लिए लॉगिन करें।",
    ta: "உங்கள் பாதுகாப்பிற்காக, உங்கள் ஆர்டர் மற்றும் கட்டண விவரங்களைப் பார்க்க தயவுசெய்து உள்நுழையவும்.",
    kn: "ನಿಮ್ಮ ಗೌಪ್ಯತೆ ಮತ್ತು ಭದ್ರತೆಗಾಗಿ, ನಿಮ್ಮ ಆರ್ಡರ್ ಮತ್ತು ಪಾವತಿ ವಿವರಗಳನ್ನು ನೋಡಲು ದಯವಿಟ್ಟು ಲಾಗಿನ್ ಮಾಡಿ.",
    ml: "നിങ്ങളുടെ സ്വകാര്യതയ്ക്കും സുരക്ഷയ്ക്കുമായി, ഓർഡർ, പേയ്മെന്റ് വിവരങ്ങൾ കാണാൻ ദയവായി ലോഗിൻ ചെയ്യുക.",
  },
  noOrdersYet: {
    en: "I checked your DineFlow account and you don't have any orders placed yet. Would you like to browse our menu?",
    te: "మీ DineFlow ఖాతాలో ఇంకా ఆర్డర్లు లేవు. మా మెనూ చూడాలనుకుంటున్నారా?",
    hi: "आपके DineFlow खाते में अभी कोई ऑर्डर नहीं है। क्या आप मेन्यू देखना चाहेंगे?",
    ta: "உங்கள் DineFlow கணக்கில் இன்னும் ஆர்டர்கள் இல்லை. மெனுவைப் பார்க்க விரும்புகிறீர்களா?",
    kn: "ನಿಮ್ಮ DineFlow ಖಾತೆಯಲ್ಲಿ ಇನ್ನೂ ಯಾವುದೇ ಆರ್ಡರ್‌ಗಳಿಲ್ಲ. ಮೆನು ನೋಡಲು ಬಯಸುತ್ತೀರಾ?",
    ml: "നിങ്ങളുടെ DineFlow അക്കൗണ്ടിൽ ഇതുവരെ ഓർഡറുകളൊന്നുമില്ല. മെനു കാണണോ?",
  },
  orderNotFound: {
    en: "I couldn't find that order under your account. For privacy, I can only display orders belonging to the signed-in customer.",
    te: "ఆ ఆర్డర్ మీ ఖాతాలో కనుగొనబడలేదు. గోప్యత కోసం, లాగిన్ అయిన కస్టమర్ ఆర్డర్లు మాత్రమే చూపబడతాయి.",
    hi: "यह ऑर्डर आपके खाते में नहीं मिला। गोपनीयता के कारण मैं केवल आपके खाते के ऑर्डर दिखा सकता हूँ।",
    ta: "அந்த ஆர்டர் உங்கள் கணக்கில் காணப்படவில்லை. உங்கள் கணக்கிற்கு உரிய ஆர்டர்களை மட்டுமே காட்ட முடியும்.",
    kn: "ಆ ಆರ್ಡರ್ ನಿಮ್ಮ ಖಾತೆಯಲ್ಲಿ ಕಂಡುಬಂದಿಲ್ಲ. ಗೌಪ್ಯತೆಗಾಗಿ ನಿಮ್ಮ ಖಾತೆಯ ಆರ್ಡರ್‌ಗಳನ್ನು ಮಾತ್ರ ತೋರಿಸಬಹುದು.",
    ml: "ആ ഓർഡർ നിങ്ങളുടെ അക്കൗണ്ടിൽ കണ്ടെത്തിയില്ല. നിങ്ങളുടെ അക്കൗണ്ടിലെ ഓർഡറുകൾ മാത്രമേ കാണിക്കാനാകൂ.",
  },
  orderFound: {
    en: "Here is your latest verified order & payment information from DineFlow:",
    te: "DineFlow నుండి ధృవీకరించబడిన మీ ఆర్డర్ మరియు చెల్లింపు వివరాలు ఇక్కడ ఉన్నాయి:",
    hi: "DineFlow से सत्यापित आपका ऑर्डर और भुगतान विवरण यहाँ है:",
    ta: "DineFlow-இலிருந்து சரிபார்க்கப்பட்ட உங்கள் ஆர்டர் மற்றும் கட்டண விவரம் இதோ:",
    kn: "DineFlow ನಿಂದ ಪರಿಶೀಲಿಸಿದ ನಿಮ್ಮ ಆರ್ಡರ್ ಮತ್ತು ಪಾವತಿ ವಿವರಗಳು ಇಲ್ಲಿವೆ:",
    ml: "DineFlow-ൽ നിന്നുള്ള നിങ്ങളുടെ സ്ഥിരീകരിച്ച ഓർഡർ, പേയ്മെന്റ് വിവരങ്ങൾ ഇതാ:",
  },
  recommendationsIntro: {
    en: "Here are some fresh DineFlow recommendations straight from our menu:",
    te: "మా మెనూ నుండి మీకు ఇష్టపడే కొన్ని తాజా సిఫార్సులు:",
    hi: "हमारे मेन्यू से आपके लिए कुछ ताज़ा सिफ़ारिशें:",
    ta: "எங்கள் மெனுவிலிருந்து உங்களுக்கான சில சிறப்பு பரிந்துரைகள்:",
    kn: "ನಮ್ಮ ಮೆನುವಿನಿಂದ ನಿಮಗಾಗಿ ಕೆಲವು ತಾಜಾ ಶಿಫಾರಸುಗಳು:",
    ml: "ഞങ്ങളുടെ മെനുവിൽ നിന്നുള്ള ചില മികച്ച ശുപാർശകൾ:",
  },
  budgetIntro: {
    en: "Here are delicious options within your budget:",
    te: "మీ బడ్జెట్‌లో రుచికరమైన వంటకాలు ఇక్కడ ఉన్నాయి:",
    hi: "आपके बजट में स्वादिष्ट विकल्प यहाँ हैं:",
    ta: "உங்கள் பட்ஜெட்டுக்குள் சுவையான உணவுகள் இதோ:",
    kn: "ನಿಮ್ಮ ಬಜೆಟ್‌ನಲ್ಲಿ ರುಚಿಕರವಾದ ಆಯ್ಕೆಗಳು ಇಲ್ಲಿವೆ:",
    ml: "നിങ്ങളുടെ ബഡ്ജറ്റിനുള്ളിലെ രുചികരമായ വിഭവങ്ങൾ ഇതാ:",
  },
  categoriesIntro: {
    en: "We serve 54 handcrafted dishes across 6 categories: North Indian, South Indian, Tea & Coffee, Cold Drinks & Beverages, Indian Snacks, and Chinese Food.",
    te: "మేము 6 విభాగాలలో 54 వంటకాలను అందిస్తాము: ఉత్తర భారతీయ, దక్షిణ భారతీయ, టీ & కాఫీ, కూల్ డ్రింక్స్, ఇండియన్ స్నాక్స్, మరియు చైనీస్ ఫుడ్.",
    hi: "हम 6 श्रेणियों में 54 व्यंजन परोसते हैं: उत्तर भारतीय, दक्षिण भारतीय, चाय और कॉफ़ी, कोल्ड ड्रिंक्स, भारतीय स्नैक्स और चाइनीज़ फ़ूड।",
    ta: "நாங்கள் 6 பிரிவுகளில் 54 உணவுகளை வழங்குகிறோம்: வட இந்திய, தென்னிந்திய, டீ & காபி, குளிர்பானங்கள், இந்திய ஸ்நாக்ஸ், சீன உணவு.",
    kn: "ನಾವು 6 ವಿಭಾಗಗಳಲ್ಲಿ 54 ಭಕ್ಷ್ಯಗಳನ್ನು ನೀಡುತ್ತೇವೆ: ಉತ್ತರ ಭಾರತೀಯ, ದಕ್ಷಿಣ ಭಾರತೀಯ, ಚಹಾ ಮತ್ತು ಕಾಫಿ, ಕೂಲ್ ಡ್ರಿಂಕ್ಸ್, ಇಂಡಿಯನ್ ಸ್ನ್ಯಾಕ್ಸ್ ಮತ್ತು ಚೈನೀಸ್ ಆಹಾರ.",
    ml: "ഞങ്ങൾ 6 വിഭാഗങ്ങളിലായി 54 വിഭവങ്ങൾ നൽകുന്നു: നോർത്ത് ഇന്ത്യൻ, സൗത്ത് ഇന്ത്യൻ, ചായ & കോഫി, കൂൾ ഡ്രിങ്ക്സ്, ഇന്ത്യൻ സ്നാക്സ്, ചൈനീസ് ഫുഡ്.",
  },
  deliveryInfo: {
    en: "We offer both Home Delivery and Dine-In! Delivery charge is ₹{{fee}} below ₹{{freeMin}}, and FREE above ₹{{freeMin}}. GST is {{gst}}% applied once on the discounted subtotal. Estimated hot delivery: ~30 mins.",
    te: "మేము హోమ్ డెలివరీ మరియు డైన్-ఇన్ రెండూ అందిస్తాము! ₹{{freeMin}} లోపు డెలివరీ ఛార్జ్ ₹{{fee}}, ₹{{freeMin}} పైన ఉచితం. GST {{gst}}%.",
    hi: "हम होम डिलीवरी और डाइन-इन दोनों देते हैं! ₹{{freeMin}} से कम पर डिलीवरी ₹{{fee}}, और ₹{{freeMin}} या अधिक पर मुफ़्त है। GST {{gst}}%।",
    ta: "ஹோம் டெலிவரி மற்றும் டைன்-இன் வசதி உள்ளது! ₹{{freeMin}}-க்கு கீழ் டெலிவரி ₹{{fee}}, ₹{{freeMin}}-க்கு மேல் இலவசம். GST {{gst}}%.",
    kn: "ಹೋಮ್ ಡೆಲಿವರಿ ಮತ್ತು ಡೈನ್-ಇನ್ ಲಭ್ಯವಿದೆ! ₹{{freeMin}} ಕೆಳಗೆ ಡೆಲಿವರಿ ₹{{fee}}, ₹{{freeMin}} ಮೇಲೆ ಉಚಿತ. GST {{gst}}%.",
    ml: "ഹോം ഡെലിവറിയും ഡൈൻ-ഇന്നും ലഭ്യമാണ്! ₹{{freeMin}}-ന് താഴെ ഡെലിവറി ₹{{fee}}, അതിന് മുകളിൽ സൗജന്യം. GST {{gst}}%.",
  },
  paymentInfo: {
    en: "Supported payment methods: Razorpay (UPI, Google Pay, PhonePe, Debit/Credit Cards when Test Mode keys are active), Cash on Delivery (for Home Delivery), and Cash at Restaurant (for Dine-In). We never store card numbers or CVV.",
    te: "చెల్లింపు పద్ధతులు: Razorpay (UPI, Google Pay, PhonePe, కార్డులు — టెస్ట్ కీలు ఉన్నప్పుడు), క్యాష్ ఆన్ డెలివరీ, మరియు రెస్టారెంట్‌లో నగదు.",
    hi: "भुगतान विधियाँ: Razorpay (UPI, Google Pay, PhonePe, कार्ड), कैश ऑन डिलीवरी और रेस्टोरेंट में नकद। हम कभी कार्ड नंबर या CVV सेव नहीं करते।",
    ta: "கட்டண முறைகள்: Razorpay (UPI, Google Pay, PhonePe, கார்டுகள்), கேஷ் ஆன் டெலிவரி மற்றும் உணவகத்தில் பணம்.",
    kn: "ಪಾವತಿ ವಿಧಾನಗಳು: Razorpay (UPI, Google Pay, PhonePe, ಕಾರ್ಡ್‌ಗಳು), ಕ್ಯಾಶ್ ಆನ್ ಡೆಲಿವರಿ ಮತ್ತು ರೆಸ್ಟೋರೆಂಟ್‌ನಲ್ಲಿ ನಗದು.",
    ml: "പേയ്മെന്റ് രീതികൾ: Razorpay (UPI, Google Pay, PhonePe, കാർഡുകൾ), ക്യാഷ് ഓൺ ഡെലിവറി, റെസ്റ്റോറന്റിൽ പണം.",
  },
  reservationInfo: {
    en: "Online Table Reservations are launching in Phase 7! Meanwhile, you can choose Dine-In with a table code (T1–T10) right during Checkout, or call us directly at {{phone}}.",
    te: "ఆన్‌లైన్ టేబుల్ రిజర్వేషన్లు త్వరలో అందుబాటులోకి వస్తాయి (ఫేజ్ 7). అప్పటివరకు చెక్అవుట్‌లో టేబుల్ ఎంచుకోండి లేదా {{phone}} కి కాల్ చేయండి.",
    hi: "ऑनलाइन टेबल रिज़र्वेशन फ़ेज़ 7 में शुरू होगा। तब तक चेकआउट में टेबल चुनें या {{phone}} पर कॉल करें।",
    ta: "ஆன்லைன் மேசை முன்பதிவு கட்டம் 7-இல் வருகிறது. தற்போது செக்அவுட்டில் மேசை தேர்வு செய்யலாம் அல்லது {{phone}} என்ற எண்ணை அழைக்கலாம்.",
    kn: "ಆನ್‌ಲೈನ್ ಟೇಬಲ್ ಮೀಸಲಾತಿ ಹಂತ 7 ರಲ್ಲಿ ಬರುತ್ತದೆ. ಈಗ ಚೆಕ್‌ಔಟ್‌ನಲ್ಲಿ ಟೇಬಲ್ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ {{phone}} ಗೆ ಕರೆ ಮಾಡಿ.",
    ml: "ഓൺലൈൻ ടേബിൾ ബുക്കിംഗ് ഘട്ടം 7-ൽ എത്തും. ഇപ്പോൾ ചെക്ക്ഔട്ടിൽ ടേബിൾ തിരഞ്ഞെടുക്കുകയോ {{phone}} നമ്പറിൽ വിളിക്കുകയോ ചെയ്യാം.",
  },
  contactInfo: {
    en: "DineFlow Restaurant\nAddress: {{address}}\nPhone: {{phone}}\nEmail: {{email}}\nOpening Hours: {{hours}}",
    te: "DineFlow రెస్టారెంట్\nచిరునామా: {{address}}\nఫోన్: {{phone}}\nఈమెయిల్: {{email}}\nవేళలు: {{hours}}",
    hi: "DineFlow रेस्टोरेंट\nपता: {{address}}\nफ़ोन: {{phone}}\nईमेल: {{email}}\nसमय: {{hours}}",
    ta: "DineFlow உணவகம்\nமுகவரி: {{address}}\nதொலைபேசி: {{phone}}\nமின்னஞ்சல்: {{email}}\nநேரம்: {{hours}}",
    kn: "DineFlow ರೆಸ್ಟೋರೆಂಟ್\nವಿಳಾಸ: {{address}}\nಫೋನ್: {{phone}}\nಇಮೇಲ್: {{email}}\nಸಮಯ: {{hours}}",
    ml: "DineFlow റെസ്റ്റോറന്റ്\nവിലാസം: {{address}}\nഫോൺ: {{phone}}\nഇമെയിൽ: {{email}}\nസമയം: {{hours}}",
  },
  couponsIntro: {
    en: "Here are the active DineFlow offers verified from our database:",
    te: "ప్రస్తుతం అందుబాటులో ఉన్న DineFlow కూపన్లు ఇక్కడ ఉన్నాయి:",
    hi: "वर्तमान में सक्रिय DineFlow ऑफ़र और कूपन यहाँ हैं:",
    ta: "தற்போது கிடைக்கும் DineFlow சலுகை கூப்பன்கள் இதோ:",
    kn: "ಪ್ರಸ್ತುತ ಸಕ್ರಿಯವಾಗಿರುವ DineFlow ಕೂಪನ್‌ಗಳು ಇಲ್ಲಿವೆ:",
    ml: "നിലവിൽ ലഭ്യമായ DineFlow കൂപ്പൺ ഓഫറുകൾ ഇതാ:",
  },
  noCoupons: {
    en: "There are no active coupons right now. Check back soon or explore our bestseller dishes!",
    te: "ప్రస్తుతం యాక్టివ్ కూపన్లు లేవు.",
    hi: "अभी कोई सक्रिय कूपन उपलब्ध नहीं है।",
    ta: "தற்போது செயலில் உள்ள கூப்பன்கள் இல்லை.",
    kn: "ಪ್ರಸ್ತುತ ಯಾವುದೇ ಸಕ್ರಿಯ ಕೂಪನ್‌ಗಳಿಲ್ಲ.",
    ml: "നിലവിൽ സജീവ കൂപ്പണുകളൊന്നുമില്ല.",
  },
  dbOfflineFallback: {
    en: "I'm having trouble reaching our live database right now, so I can't verify real-time orders or live inventory. Please try again in a moment or contact us at {{phone}}.",
    te: "ప్రస్తుతం లైవ్ డేటాబేస్ అందుబాటులో లేదు. దయచేసి కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి లేదా {{phone}} కి కాల్ చేయండి.",
    hi: "अभी लाइव डेटाबेस से संपर्क नहीं हो पा रहा है। कृपया कुछ देर बाद प्रयास करें या {{phone}} पर संपर्क करें।",
    ta: "தற்போது நேரடி தரவுத்தளத்தை அணுக முடியவில்லை. சிறிது நேரம் கழித்து முயற்சிக்கவும் அல்லது {{phone}} ஐ தொடர்பு கொள்ளவும்.",
    kn: "ಪ್ರಸ್ತುತ ಲೈವ್ ಡೇಟಾಬೇಸ್ ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿಲ್ಲ. ದಯವಿಟ್ಟು ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ {{phone}} ಗೆ ಕರೆ ಮಾಡಿ.",
    ml: "നിലവിൽ ലൈവ് ഡാറ്റാബേസുമായി ബന്ധപ്പെടാനാകുന്നില്ല. അല്പസമയത്തിന് ശേഷം വീണ്ടും ശ്രമിക്കുക അല്ലെങ്കിൽ {{phone}} എന്ന നമ്പറിൽ വിളിക്കുക.",
  },
  fallbackHelp: {
    en: "I can help you with food recommendations, dish prices & ingredients, categories, coupons, delivery/GST charges, payments, table reservations, contact details, or tracking your real orders. Try tapping one of the quick options below!",
    te: "వంటకాల సిఫార్సులు, ధరలు, పదార్థాలు, కూపన్లు, డెలివరీ, చెల్లింపులు, రిజర్వేషన్లు లేదా ఆర్డర్ ట్రాకింగ్ కోసం నన్ను అడగండి!",
    hi: "मुझसे व्यंजनों की सिफ़ारिशें, कीमत, सामग्री, कूपन, डिलीवरी, भुगतान, रिज़र्वेशन या ऑर्डर ट्रैकिंग के बारे में पूछें!",
    ta: "உணவு பரிந்துரைகள், விலைகள், கூப்பன்கள், டெலிவரி, கட்டணம், முன்பதிவு அல்லது ஆர்டர் கண்காணிப்பு பற்றி என்னிடம் கேளுங்கள்!",
    kn: "ಭಕ್ಷ್ಯ ಶಿಫಾರಸುಗಳು, ಬೆಲೆ, ಪದಾರ್ಥಗಳು, ಕೂಪನ್‌ಗಳು, ಡೆಲಿವರಿ, ಪಾವತಿ ಅಥವಾ ಆರ್ಡರ್ ಟ್ರ್ಯಾಕಿಂಗ್ ಬಗ್ಗೆ ಕೇಳಿ!",
    ml: "വിഭവ ശുപാർശകൾ, വില, ചേരുവകൾ, കൂപ്പണുകൾ, ഡെലിവറി, പേയ്മെന്റ് അല്ലെങ്കിൽ ഓർഡർ ട്രാക്കിംഗ് എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ!",
  },
};

const fill = (template, vars = {}) =>
  Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replaceAll(`{{${k}}}`, String(v)),
    template
  );

const formatDishCard = (item) => ({
  id: item._id,
  slug: item.slug,
  name: item.name,
  category: item.category,
  image: item.image,
  price: item.price,
  rating: item.rating,
  preparationTime: item.preparationTime,
  foodType: item.foodType || "veg",
  availability: item.availability !== false,
  ingredients: item.ingredients || [],
});

const formatOrderCard = (order, latestPayment) => ({
  id: order._id,
  orderNumber: order.orderNumber,
  orderType: order.orderType,
  status: order.status,
  paymentMethod: order.paymentMethod,
  paymentStatus: order.paymentStatus,
  total: order.billing?.finalTotal ?? 0,
  itemCount: (order.items || []).reduce((sum, i) => sum + (i.quantity || 0), 0),
  createdAt: order.createdAt,
  transactionRef: latestPayment?.transactionRef || null,
});

// POST /api/chat
// Modular intent pipeline ready for future AI API provider (e.g. Gemini/OpenAI)
export const handleChatMessage = async (req, res, next) => {
  try {
    const rawMessage = String(req.body.message || "").trim();
    const lang = resolveLang(req.body.language);
    const dbUp = isDbConnected();

    if (!rawMessage) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message.",
      });
    }

    if (rawMessage.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Message is too long (max 500 characters).",
      });
    }

    const q = rawMessage.toLowerCase();
    const billingCfg = getBillingConfig();

    const defaultActions = [
      { label: "Explore Menu", to: "/menu" },
      { label: "View Cart", to: "/cart" },
      { label: "Reservations", to: "/reservations" },
    ];

    // 1. Order / Payment Tracking Intent (STRICTLY authenticated & DB-verified)
    const orderIdMatch = rawMessage.match(/DF-\d{8}-[A-Z0-9]{4,8}/i);
    const asksOrderOrPayment =
      Boolean(orderIdMatch) ||
      /(my order|track|where is my|order status|last order|recent order|payment status|my payment|invoice|ఆర్డర్|ऑर्डर|ஆர்டர்|ಆರ್ಡರ್|ഓർഡർ)/i.test(
        q
      );

    if (asksOrderOrPayment && !/(how to pay|payment method|payment option|razorpay|upi|cod|card|cash)/i.test(q)) {
      if (!req.user) {
        return res.status(200).json({
          success: true,
          mode: "rule-based",
          intent: "order_auth_required",
          reply: M.loginForOrders[lang],
          actions: [
            { label: "Login", to: "/login" },
            { label: "Register", to: "/register" },
          ],
        });
      }

      if (!dbUp) {
        return res.status(200).json({
          success: true,
          mode: "rule-based",
          intent: "db_offline",
          reply: fill(M.dbOfflineFallback[lang], { phone: BUSINESS_CONTACT.phone }),
          actions: [{ label: "My Orders", to: "/orders" }],
        });
      }

      let order = null;
      if (orderIdMatch) {
        order = await Order.findOne({
          orderNumber: orderIdMatch[0].toUpperCase(),
          customer: req.user._id, // Strict ownership enforcement
        }).lean();

        if (!order) {
          return res.status(200).json({
            success: true,
            mode: "rule-based",
            intent: "order_not_found",
            reply: M.orderNotFound[lang],
            actions: [{ label: "My Orders", to: "/orders" }],
          });
        }
      } else {
        order = await Order.findOne({ customer: req.user._id })
          .sort({ createdAt: -1 })
          .lean();

        if (!order) {
          return res.status(200).json({
            success: true,
            mode: "rule-based",
            intent: "no_orders",
            reply: M.noOrdersYet[lang],
            actions: [{ label: "Explore Menu", to: "/menu" }],
          });
        }
      }

      const latestPayment = await Payment.findOne({ order: order._id })
        .sort({ createdAt: -1 })
        .lean();

      return res.status(200).json({
        success: true,
        mode: "rule-based",
        intent: "order_status",
        reply: M.orderFound[lang],
        orders: [formatOrderCard(order, latestPayment)],
        actions: [
          { label: "Track Order", to: `/orders/${order._id}` },
          { label: "My Orders", to: "/orders" },
        ],
      });
    }

    // 2. Greeting
    if (/^(hi|hello|hey|namaste|vanakkam|namaskaram|good morning|good evening|హలో|నమస్కారం|नमस्ते|வணக்கம்|ನಮಸ್ಕಾರ|ഹലോ)/i.test(q)) {
      return res.status(200).json({
        success: true,
        mode: "rule-based",
        intent: "greeting",
        reply: M.greeting[lang],
        actions: defaultActions,
      });
    }

    // 3. Contact & Opening Hours
    if (/(contact|phone|number|call|email|address|location|timing|hours|open|close|where are you|చిరునామా|సంప్రదించండి|पता|संपर्क|முகவரி|ವಿಳಾಸ|വിലാസം)/i.test(q)) {
      return res.status(200).json({
        success: true,
        mode: "rule-based",
        intent: "contact",
        reply: fill(M.contactInfo[lang], BUSINESS_CONTACT),
        actions: [
          { label: "Contact Page", to: "/contact" },
          { label: "Explore Menu", to: "/menu" },
        ],
      });
    }

    // 4. Table Reservations
    if (/(reserv|book a table|table booking|dining table|రిజర్వ|बुकिंग|முன்பதிவு|ಮೀಸಲಾತಿ|ബുക്കിംഗ്)/i.test(q)) {
      return res.status(200).json({
        success: true,
        mode: "rule-based",
        intent: "reservations",
        reply: fill(M.reservationInfo[lang], { phone: BUSINESS_CONTACT.phone }),
        actions: [
          { label: "Reservations", to: "/reservations" },
          { label: "Explore Menu", to: "/menu" },
        ],
      });
    }

    // 5. Payment Methods FAQ
    if (/(payment|pay|razorpay|upi|gpay|google pay|phonepe|credit card|debit card|cod|cash on delivery|చెల్లింపు|भुगतान|கட்டணம்|ಪಾವತಿ|പേയ്മെന്റ്)/i.test(q)) {
      return res.status(200).json({
        success: true,
        mode: "rule-based",
        intent: "payments",
        reply: M.paymentInfo[lang],
        actions: [
          { label: "View Cart", to: "/cart" },
          { label: "Explore Menu", to: "/menu" },
        ],
      });
    }

    // 6. Delivery & GST FAQ
    if (/(delivery|deliver|gst|tax|shipping|free delivery|charge|డెలివరీ|डिलीवरी|டெலிவரி|ಡೆಲಿವರಿ|ഡെലിവറി)/i.test(q)) {
      return res.status(200).json({
        success: true,
        mode: "rule-based",
        intent: "delivery",
        reply: fill(M.deliveryInfo[lang], {
          fee: billingCfg.defaultDeliveryCharge,
          freeMin: billingCfg.freeDeliveryMinOrder,
          gst: billingCfg.gstPercent,
        }),
        actions: [
          { label: "Explore Menu", to: "/menu" },
          { label: "View Cart", to: "/cart" },
        ],
      });
    }

    // 7. Coupons & Offers
    if (/(coupon|offer|discount|promo|code|deal|కూపన్|ఆఫర్|कूपन|ऑफ़र|கூப்பன்|ಕೂಪನ್|കൂപ്പൺ)/i.test(q)) {
      if (!dbUp) {
        return res.status(200).json({
          success: true,
          mode: "rule-based",
          intent: "db_offline",
          reply: fill(M.dbOfflineFallback[lang], { phone: BUSINESS_CONTACT.phone }),
          actions: [{ label: "View Cart", to: "/cart" }],
        });
      }

      const coupons = await Coupon.find({
        isActive: true,
        expiryDate: { $gt: new Date() },
      })
        .select("code description discountType discountValue minOrderAmount maxDiscountAmount")
        .sort({ minOrderAmount: 1 })
        .limit(5)
        .lean();

      return res.status(200).json({
        success: true,
        mode: "rule-based",
        intent: "coupons",
        reply: coupons.length ? M.couponsIntro[lang] : M.noCoupons[lang],
        coupons,
        actions: [
          { label: "View Cart", to: "/cart" },
          { label: "Explore Menu", to: "/menu" },
        ],
      });
    }

    // 8. Categories overview
    if (/(categories|category|full menu|what do you serve|show menu|విభాగాలు|श्रेणियाँ|பிரிவுகள்|ವಿಭಾಗಗಳು|വിഭാഗങ്ങൾ)/i.test(q)) {
      return res.status(200).json({
        success: true,
        mode: "rule-based",
        intent: "categories",
        reply: M.categoriesIntro[lang],
        actions: CATEGORY_KEYWORDS.map((c) => ({
          label: c.label,
          to: `/menu?category=${c.slug}`,
        })),
      });
    }

    // 9. Budget query (e.g. "under 150", "below 200")
    const budgetMatch = q.match(/(?:under|below|less than|within|<=?)\s*(?:₹|rs\.?|inr)?\s*(\d{2,4})/i);
    if (budgetMatch && dbUp) {
      const maxPrice = Number(budgetMatch[1]);
      const items = await MenuItem.find({ availability: true, price: { $lte: maxPrice } })
        .sort({ popularity: -1, rating: -1 })
        .limit(4)
        .lean();

      return res.status(200).json({
        success: true,
        mode: "rule-based",
        intent: "budget_recommendations",
        reply: items.length
          ? `${M.budgetIntro[lang]} (≤ ₹${maxPrice})`
          : `No dishes found under ₹${maxPrice}. Browse our menu to explore all options.`,
        items: items.map(formatDishCard),
        actions: [{ label: "Explore Menu", to: "/menu" }],
      });
    }

    // 10. Specific dish lookup or ingredients/price query
    if (dbUp) {
      const allMenu = await MenuItem.find({}).lean();
      const matchedDishes = allMenu.filter((item) => q.includes(item.name.toLowerCase()));

      if (matchedDishes.length > 0) {
        const asksIngredients = /(ingredient|made of|contain|recipe|పదార్థాలు|सामग्री|பொருட்கள்|ಪದಾರ್ಥಗಳು|ചേരുവകൾ)/i.test(q);
        const top = matchedDishes.slice(0, 3);
        const summaryLines = top.map((d) => {
          const base = `${d.name} — ₹${d.price} (${d.availability ? "Available" : "Unavailable"}, ${d.preparationTime} min)`;
          if (asksIngredients && d.ingredients?.length) {
            return `${base}\nIngredients: ${d.ingredients.join(", ")}`;
          }
          return base;
        });

        return res.status(200).json({
          success: true,
          mode: "rule-based",
          intent: asksIngredients ? "dish_ingredients" : "dish_details",
          reply: summaryLines.join("\n\n"),
          items: top.map(formatDishCard),
          actions: [{ label: "Explore Menu", to: `/menu?category=${top[0].category}` }],
        });
      }

      // 11. Category match
      const matchedCat = CATEGORY_KEYWORDS.find((c) =>
        c.words.some((w) => q.includes(w.toLowerCase()))
      );
      if (matchedCat) {
        const items = await MenuItem.find({ category: matchedCat.slug, availability: true })
          .sort({ popularity: -1, rating: -1 })
          .limit(4)
          .lean();

        return res.status(200).json({
          success: true,
          mode: "rule-based",
          intent: "category_recommendations",
          reply: `${M.recommendationsIntro[lang]} (${matchedCat.label})`,
          items: items.map(formatDishCard),
          actions: [
            { label: `View ${matchedCat.label}`, to: `/menu?category=${matchedCat.slug}` },
          ],
        });
      }

      // 12. General food recommendations / bestsellers
      if (/(recommend|suggest|best|popular|special|hungry|eat|bestseller|favourite|favorite|సిఫార్సు|सिफ़ारिश|பரிந்துரை|ಶಿಫಾರಸು|ശുപാർശ)/i.test(q)) {
        const items = await MenuItem.find({ availability: true, bestseller: true })
          .sort({ popularity: -1, rating: -1 })
          .limit(4)
          .lean();

        return res.status(200).json({
          success: true,
          mode: "rule-based",
          intent: "recommendations",
          reply: M.recommendationsIntro[lang],
          items: items.map(formatDishCard),
          actions: defaultActions,
        });
      }
    }

    // 13. Friendly fallback
    return res.status(200).json({
      success: true,
      mode: "rule-based",
      intent: "fallback",
      reply: M.fallbackHelp[lang],
      actions: defaultActions,
    });
  } catch (error) {
    return next(error);
  }
};
