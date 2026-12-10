// Helpers for bulk product adding: filename → product suggestions and
// CSV import/export. Pure functions, no network — the no-AI-key fallback
// that always works.

import { CATEGORIES, type Product } from "./types";

const KNOWN_TEAMS: { match: string[]; team: string; category: string }[] = [
  { match: ["real madrid", "realmadrid", "madrid"], team: "Real Madrid", category: "Club Jerseys" },
  { match: ["barcelona", "barca"], team: "Barcelona", category: "Club Jerseys" },
  { match: ["manchester united", "man united", "manutd"], team: "Manchester United", category: "Club Jerseys" },
  { match: ["manchester city", "man city"], team: "Manchester City", category: "Club Jerseys" },
  { match: ["liverpool"], team: "Liverpool", category: "Club Jerseys" },
  { match: ["arsenal"], team: "Arsenal", category: "Club Jerseys" },
  { match: ["chelsea"], team: "Chelsea", category: "Club Jerseys" },
  { match: ["psg", "paris saint"], team: "PSG", category: "Club Jerseys" },
  { match: ["bayern"], team: "Bayern Munich", category: "Club Jerseys" },
  { match: ["ac milan", "milan"], team: "AC Milan", category: "Club Jerseys" },
  { match: ["inter miami"], team: "Inter Miami", category: "Club Jerseys" },
  { match: ["al nassr", "alnassr"], team: "Al Nassr", category: "Club Jerseys" },
  { match: ["bangladesh"], team: "Bangladesh", category: "National Team" },
  { match: ["argentina"], team: "Argentina", category: "National Team" },
  { match: ["brazil", "brasil"], team: "Brazil", category: "National Team" },
  { match: ["portugal"], team: "Portugal", category: "National Team" },
  { match: ["france"], team: "France", category: "National Team" },
  { match: ["germany"], team: "Germany", category: "National Team" },
  { match: ["spain"], team: "Spain", category: "National Team" },
  { match: ["england"], team: "England", category: "National Team" },
  { match: ["italy"], team: "Italy", category: "National Team" },
  { match: ["netherlands", "holland"], team: "Netherlands", category: "National Team" },
];

const titleCase = (s: string) =>
  s.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bPsg\b/g, "PSG").replace(/\bAc\b/g, "AC");

/** "IMG_2041_real-madrid_home_jersey.jpg" → "Real Madrid Home Jersey" */
export function nameFromFilename(filename: string): string {
  let base = filename.replace(/\.[^.]+$/, "");
  base = base
    .replace(/^(img|dsc|pxl|photo|image|screenshot|whatsapp image)[-_ ]*/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\d{4,}\b/g, " ") // camera serial numbers, keep years like 2026
    .replace(/\s+/g, " ")
    .trim();
  if (!base || /^\d+$/.test(base)) return "";
  return titleCase(base);
}

export function guessTeamCategory(name: string): { team: string; category: string } {
  const lower = ` ${name.toLowerCase()} `;
  let category = "Club Jerseys";
  if (/\b(retro|vintage|classic)\b/.test(lower)) category = "Retro";
  if (/\b(shorts|short)\b/.test(lower)) category = "Shorts";
  for (const t of KNOWN_TEAMS) {
    if (t.match.some((m) => lower.includes(m))) {
      return { team: t.team, category: category === "Club Jerseys" ? t.category : category };
    }
  }
  return { team: "", category };
}

export const normalizeCategory = (v: string): string => {
  const found = CATEGORIES.find((c) => c.toLowerCase() === v.trim().toLowerCase());
  if (found) return found;
  const lower = v.trim().toLowerCase();
  if (lower.includes("national") || lower.includes("country")) return "National Team";
  if (lower.includes("retro") || lower.includes("vintage")) return "Retro";
  if (lower.includes("short")) return "Shorts";
  return "Club Jerseys";
};

// --------------------------------------------------------------------- CSV

export interface CsvProductRow {
  name: string;
  team: string;
  category: string;
  price: string;
  oldPrice: string;
  stock: string;
  imageUrl: string;
  description: string;
  badge: string;
  featured: boolean;
  sizes: string;
}

export const CSV_HEADERS = [
  "name", "team", "category", "price", "old_price", "stock",
  "image_url", "description", "badge", "featured", "sizes",
] as const;

export const SAMPLE_CSV = [
  CSV_HEADERS.join(","),
  'Real Madrid Home Jersey 2026-27,Real Madrid,Club Jerseys,1250,1550,20,https://example.com/madrid.jpg,"Premium fan version, breathable fabric",New,yes,"M, L, XL, XXL"',
  'Argentina Home Jersey 2026,Argentina,National Team,1150,,15,https://example.com/argentina.jpg,World champions home kit,Best Seller,no,"M, L, XL"',
  'Bangladesh Home Jersey,Bangladesh,National Team,950,1200,30,,Green home jersey with red trim,,no,"M, L, XL, XXL"',
].join("\n") + "\n";

/** Small RFC-4180-ish parser: quotes, escaped quotes, CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; }
        else inQuotes = false;
      } else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) rows.push(row);
  return rows;
}

export function csvToProductRows(text: string): CsvProductRow[] {
  const rows = parseCsv(text);
  if (rows.length < 2) return [];
  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const idx = (key: string, ...aliases: string[]) => {
    for (const k of [key, ...aliases]) {
      const i = header.indexOf(k);
      if (i >= 0) return i;
    }
    return -1;
  };
  const col = {
    name: idx("name", "product_name", "title"),
    team: idx("team"),
    category: idx("category"),
    price: idx("price"),
    oldPrice: idx("old_price", "oldprice", "compare_price"),
    stock: idx("stock", "quantity", "qty"),
    imageUrl: idx("image_url", "image", "photo", "photo_url"),
    description: idx("description", "desc"),
    badge: idx("badge", "label"),
    featured: idx("featured"),
    sizes: idx("sizes", "size"),
  };
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
  return rows.slice(1)
    .map((r) => {
      const name = get(r, col.name);
      const guess = guessTeamCategory(name);
      return {
        name,
        team: get(r, col.team) || guess.team,
        category: normalizeCategory(get(r, col.category) || guess.category),
        price: get(r, col.price).replace(/[^0-9.]/g, ""),
        oldPrice: get(r, col.oldPrice).replace(/[^0-9.]/g, ""),
        stock: get(r, col.stock).replace(/[^0-9]/g, "") || "10",
        imageUrl: get(r, col.imageUrl),
        description: get(r, col.description),
        badge: get(r, col.badge),
        featured: /^(yes|true|1|y)$/i.test(get(r, col.featured)),
        sizes: get(r, col.sizes) || "M, L, XL, XXL",
      };
    })
    .filter((r) => r.name);
}

const csvCell = (v: string | number | boolean) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function productsToCsv(products: Product[]): string {
  const lines = [CSV_HEADERS.join(",")];
  for (const p of products) {
    lines.push([
      p.name, p.team, p.category, p.price, p.oldPrice ?? "", p.stock,
      p.image, p.description, p.badge ?? "", p.featured ? "yes" : "no",
      p.sizes.join(", "),
    ].map(csvCell).join(","));
  }
  return lines.join("\n") + "\n";
}

export function downloadTextFile(filename: string, text: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
