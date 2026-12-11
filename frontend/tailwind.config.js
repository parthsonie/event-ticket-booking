/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        paper: { 50: "#FBF6EA", 100: "#F3EAD4", 300: "#E2D3AE" },
        ink: { 950: "#100E1B", 800: "#1D1A2E", 600: "#4A4566" },
        tangerine: { 500: "#FF5B1F" },
        cobalt: { 600: "#2340FF" },
        acid: { 400: "#C8F227" },
        bubblegum: { 400: "#FF7CCB" },
        lilac: { 300: "#BBA8FF" },
        sun: { 400: "#FFC93C" },
        signal: { 600: "#E5173F" },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "system-ui", "sans-serif"],
        serif: ['"Instrument Serif"', "serif"],
        sans: ["Manrope", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        sticker: "6px 6px 0 0 #100E1B",
        "sticker-lg": "10px 10px 0 0 #100E1B",
      },
      keyframes: {
        marquee: { to: { transform: "translateX(-50%)" } },
        drift: {
          "0%, 100%": { transform: "translate3d(0, 0, 0)" },
          "50%": { transform: "translate3d(2%, 3%, 0)" },
        },
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: {
        marquee: "marquee 30s linear infinite",
        drift: "drift 24s ease-in-out infinite",
        shimmer: "shimmer 1.6s infinite",
      },
    },
  },
  plugins: [],
};
