import type { Config } from "tailwindcss";

// Brand colours — change these to re-theme the whole shop.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#0b3d2e", dark: "#06231b", light: "#e7f0ec" },
        accent: { DEFAULT: "#c8102e", dark: "#a50d26" },
        gold: "#c9a227",
        sand: "#f6f3ec",
        ink: "#141816",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        display: ["Archivo", "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(20,24,22,.06), 0 8px 24px -12px rgba(20,24,22,.18)",
        lift: "0 2px 4px rgba(20,24,22,.08), 0 20px 40px -16px rgba(20,24,22,.28)",
      },
    },
  },
  plugins: [],
};
export default config;
