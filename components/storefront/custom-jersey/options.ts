export interface JerseyStyle {
  id: string; label: string; body: string; sleeve: string; trim: string; text: string;
}
export const JERSEY_STYLES: JerseyStyle[] = [
  { id: "jr-black", label: "JR Black", body: "#111114", sleeve: "#111114", trim: "#22b8e6", text: "#ffffff" },
  { id: "jr-cyan", label: "JR Cyan", body: "#22b8e6", sleeve: "#0e8fbc", trim: "#f5b921", text: "#ffffff" },
  { id: "jr-pink", label: "JR Pink", body: "#f27ba7", sleeve: "#dd1c77", trim: "#ffffff", text: "#ffffff" },
  { id: "jr-yellow", label: "JR Yellow", body: "#f5b921", sleeve: "#111114", trim: "#dd1c77", text: "#111114" },
  { id: "classic-red", label: "Classic Red", body: "#c8102e", sleeve: "#ffffff", trim: "#ffffff", text: "#ffffff" },
  { id: "classic-blue", label: "Classic Blue", body: "#1d4ed8", sleeve: "#1e3a8a", trim: "#ffffff", text: "#ffffff" },
  { id: "bd-green", label: "Bangladesh Green", body: "#006a4e", sleeve: "#006a4e", trim: "#f42a41", text: "#ffffff" },
  { id: "white-gold", label: "White Gold", body: "#ffffff", sleeve: "#ffffff", trim: "#f5b921", text: "#111114" },
];
export const COLLARS = [
  { value: "round", label: "Round neck" },
  { value: "v-neck", label: "V-neck" },
  { value: "polo", label: "Polo collar" },
];
export const SIZES = ["S", "M", "L", "XL", "XXL", "3XL"];
