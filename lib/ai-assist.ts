// Client helper for the admin AI assist route (Gemini free tier).
// The API key stays on the server; this only calls /api/ai/product-assist.
import {
  normalizeSuggestion,
  type AiProductSuggestion,
} from "./ai-parse";

export type { AiProductSuggestion };

export class AiNotConfiguredError extends Error {}

export async function aiProductAssist(input: {
  name: string;
  team?: string;
  category?: string;
}): Promise<AiProductSuggestion> {
  const res = await fetch("/api/ai/product-assist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error || "AI assist failed. Please try again.";
    if (data?.code === "AI_NOT_CONFIGURED") throw new AiNotConfiguredError(msg);
    throw new Error(msg);
  }
  // Normalise again on the client so alternate keys / missing
  // description from any route version still fill every field.
  const suggestion = normalizeSuggestion(data.suggestion ?? data, input);
  if (!suggestion) throw new Error("AI returned an unreadable answer. Please try again.");
  return suggestion;
}
