// Tolerant parsing/normalising of AI product suggestions.
// Gemini sometimes wraps JSON in markdown fences, adds prose around it,
// uses alternate key names (desc, product_name…), returns tags as a
// comma string, or nests the object under suggestion/product/data.
// All of that used to make AI Fill silently drop the description.

export interface AiProductSuggestion {
  name: string;
  team: string;
  category: string;
  badge: string;
  description: string;
  tags: string[];
}

export const AI_CATEGORIES = ["Club Jerseys", "National Team", "Retro", "Shorts"];

const str = (v: unknown): string => {
  if (Array.isArray(v)) return v.map(str).filter(Boolean).join(" ").trim();
  if (v == null) return "";
  return String(v).replace(/\*\*/g, "").trim();
};

const pick = (obj: Record<string, unknown>, keys: string[]): unknown => {
  for (const k of keys) if (obj[k] != null && str(obj[k])) return obj[k];
  // case-insensitive fallback
  const lower = Object.fromEntries(
    Object.entries(obj).map(([k, v]) => [k.toLowerCase(), v])
  );
  for (const k of keys) if (lower[k.toLowerCase()] != null && str(lower[k.toLowerCase()]))
    return lower[k.toLowerCase()];
  return undefined;
};

const toTags = (v: unknown): string[] => {
  const raw = Array.isArray(v) ? v.map(str) : str(v).split(/[,;|]/);
  return raw.map((t) => t.replace(/^#/, "").trim()).filter(Boolean).slice(0, 5);
};

/** Generic, honest fallback copy so the description is never left empty. */
export function fallbackDescription(name: string, category = ""): string {
  const isShorts = /shorts/i.test(category) || /\bshorts\b/i.test(name);
  return isShorts
    ? `${name} — comfortable regular fit with breathable fabric for all-day comfort. Available in all sizes. Cash on delivery all over Bangladesh.`
    : `${name} — premium fan version jersey with breathable fabric for all-day comfort. Regular fit, available in all sizes. Cash on delivery all over Bangladesh.`;
}

/** Normalise any parsed object into a full suggestion. */
export function normalizeSuggestion(
  input: unknown,
  fallback: { name: string; team?: string; category?: string }
): AiProductSuggestion | null {
  if (!input || typeof input !== "object") return null;
  let obj = input as Record<string, unknown>;
  for (const key of ["suggestion", "product", "data", "result"]) {
    const inner = obj[key];
    if (inner && typeof inner === "object" && !Array.isArray(inner)) {
      obj = inner as Record<string, unknown>;
      break;
    }
  }
  const name = str(pick(obj, ["name", "product_name", "productName", "title"])) || fallback.name;
  const categoryRaw = str(pick(obj, ["category"]));
  const category =
    AI_CATEGORIES.find((c) => c.toLowerCase() === categoryRaw.toLowerCase()) ||
    fallback.category ||
    "Club Jerseys";
  const description =
    str(pick(obj, ["description", "desc", "product_description", "details", "about"])) ||
    fallbackDescription(name, category);
  return {
    name,
    team: str(pick(obj, ["team", "club", "country"])) || (fallback.team ?? ""),
    category,
    badge: str(pick(obj, ["badge", "label"])).slice(0, 24),
    description,
    tags: toTags(pick(obj, ["tags", "keywords", "search_tags"])),
  };
}

/** Extract the first balanced {...} object from model text. */
export function extractJsonObject(text: string): string | null {
  const cleaned = text
    .replace(/```(?:json|JSON)?/g, "")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");
  const start = cleaned.indexOf("{");
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return cleaned.slice(start, i + 1);
    }
  }
  return null; // truncated JSON
}

/** Parse raw model text into a suggestion; null when unusable. */
export function parseAiSuggestion(
  text: string,
  fallback: { name: string; team?: string; category?: string }
): AiProductSuggestion | null {
  if (!text?.trim()) return null;
  const jsonText = extractJsonObject(text);
  if (!jsonText) return null;
  const attempts = [
    jsonText,
    jsonText.replace(/,\s*([}\]])/g, "$1"), // trailing commas
  ];
  for (const attempt of attempts) {
    try {
      return normalizeSuggestion(JSON.parse(attempt), fallback);
    } catch {
      // try next repair
    }
  }
  return null;
}
