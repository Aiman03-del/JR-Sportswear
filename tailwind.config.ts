import type { Config } from "tailwindcss";

// Brand colours — change these to re-theme the whole shop.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#0b0b10", dark: "#050507", light: "#e8f7fc" },
        cyan: { DEFAULT: "#22b8e6", dark: "#0e8fbc", light: "#e8f7fc" },
        pink: { DEFAULT: "#f27ba7", hot: "#dd1c77", light: "#fdeef4" },
        yellow: { DEFAULT: "#f5b921", dark: "#d99a06", light: "#fef6e0" },
        accent: { DEFAULT: "#dd1c77", dark: "#b81363" },
        gold: "#f5b921",
        sand: "#f6f6f4",
        ink: "#111114",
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
        "tooltip-in": {
          from: { opacity: "0", transform: "scale(0.95)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "tooltip-out": {
          from: { opacity: "1", transform: "scale(1)" },
          to: { opacity: "0", transform: "scale(0.95)" },
        },
      },
      animation: {
        "dialog-overlay-in": "dialog-overlay-in 0.2s ease-out",
        "dialog-overlay-out": "dialog-overlay-out 0.15s ease-in",
        "dialog-in": "dialog-in 0.22s cubic-bezier(0.22,1,0.36,1)",
        "dialog-out": "dialog-out 0.15s ease-in",
        "tooltip-in": "tooltip-in 0.15s ease-out",
        "tooltip-out": "tooltip-out 0.1s ease-in",
      },
      boxShadow: {
        card: "0 1px 2px rgba(17,17,20,.06), 0 8px 24px -12px rgba(17,17,20,.18)",
        lift: "0 2px 4px rgba(17,17,20,.08), 0 20px 40px -16px rgba(17,17,20,.28)",
      },
    },
  },
  plugins: [],
};
export default config;
