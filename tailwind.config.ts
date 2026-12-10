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
      keyframes: {
        "dialog-overlay-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "dialog-overlay-out": { from: { opacity: "1" }, to: { opacity: "0" } },
        "dialog-in": {
          from: { opacity: "0", transform: "translate(-50%, -48%) scale(0.96)" },
          to: { opacity: "1", transform: "translate(-50%, -50%) scale(1)" },
        },
        "dialog-out": {
          from: { opacity: "1", transform: "translate(-50%, -50%) scale(1)" },
          to: { opacity: "0", transform: "translate(-50%, -48%) scale(0.96)" },
        },
      },
      animation: {
        "dialog-overlay-in": "dialog-overlay-in 0.2s ease-out",
        "dialog-overlay-out": "dialog-overlay-out 0.15s ease-in",
        "dialog-in": "dialog-in 0.22s cubic-bezier(0.22,1,0.36,1)",
        "dialog-out": "dialog-out 0.15s ease-in",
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
