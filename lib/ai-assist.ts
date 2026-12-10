// Client helper for the admin AI assist route (Gemini free tier).
// The API key stays on the server; this only calls /api/ai/product-assist.

export interface AiProductSuggestion {
  name: string;
  team: string;
  category: string;
  badge: string;
  description: string;
  tags: string[];
}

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
  return data.suggestion as AiProductSuggestion;
}
