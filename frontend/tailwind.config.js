/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        charcoal: {
          950: "#0D0D0F",
          900: "#141417",
          800: "#1E1E24",
          700: "#2A2A32",
        },
        cream: {
          50: "#FDFBF7",
          100: "#F7F1E5",
          200: "#ECE1CD",
        },
        gold: {
          400: "#F4C95D",
          500: "#E5B23A",
          600: "#C9951F",
        },
        spice: {
          400: "#FB923C",
          500: "#EA580C",
          600: "#C2410C",
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', "Georgia", "serif"],
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Telugu"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Tamil"',
          '"Noto Sans Kannada"',
          '"Noto Sans Malayalam"',
          "system-ui",
          "sans-serif",
        ],
      },
      boxShadow: {
        glow: "0 10px 40px -10px rgba(229, 178, 58, 0.35)",
      },
    },
  },
  plugins: [],
};
