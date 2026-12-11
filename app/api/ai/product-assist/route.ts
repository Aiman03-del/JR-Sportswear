import { NextResponse, type NextRequest } from "next/server";
import { requireTeam } from "@/lib/admin-server";
import { parseAiSuggestion, type AiProductSuggestion } from "@/lib/ai-parse";
import { AI_GENERIC_MESSAGE, AI_QUOTA_MESSAGE, isAiQuotaError } from "@/lib/ai-errors";

// AI product assist (optional): polished name, description, badge and
// team guess for a jersey, via Google Gemini's free tier.
// GEMINI_API_KEY is server-only and never reaches the browser; without
// it this route returns 503 AI_NOT_CONFIGURED and the admin falls back
// to filename-based suggestions. Only the signed-in admin may call it,
// so nobody can burn the store's free AI quota.


// Free-tier flash models; GEMINI_MODEL overrides. If the first model is
// unavailable on the key's tier, the next one is tried.
const MODELS = [
  process.env.GEMINI_MODEL || "gemini-2.5-flash",
  "gemini-flash-latest",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
].filter((m, i, a) => a.indexOf(m) === i);

const requireAdmin = () => requireTeam(true); // admin or staff

export type { AiProductSuggestion };

export async function POST(request: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "AI key is not set (GEMINI_API_KEY). Get a free key from Google AI Studio and add it to the Vercel environment variables.",
        code: "AI_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: { name?: string; team?: string; category?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const name = (body.name ?? "").trim().slice(0, 160);
  if (!name) {
    return NextResponse.json(
      { error: "Enter a product name first, then polish it with AI." },
      { status: 400 }
    );
  }
  const team = (body.team ?? "").trim().slice(0, 80);
  const category = (body.category ?? "").trim().slice(0, 40);

  const prompt = `You write product copy for JR Sportswear, a Bangladeshi online jersey shop (cash on delivery all over Bangladesh). All generated text (name, description, badge, tags) must be in English only — no Bangla or Banglish.
Product name given by admin: "${name}"${team ? `\nTeam: "${team}"` : ""}${category ? `\nCategory: "${category}"` : ""}

Return ONLY a JSON object (no markdown) with exactly these fields:
{
  "name": "polished product name in English, e.g. 'Real Madrid Home Jersey 2026-27' (keep season/version if given, do not invent a season)",
  "team": "club or country name, or empty string if unknown",
  "category": "one of: Club Jerseys, National Team, Retro, Shorts",
  "badge": "short English badge like 'New', 'Hot', 'Best Seller', or empty string",
  "description": "2-3 short sentences in English only, friendly and clear for a Bangladeshi buyer (e.g. 'Premium fan version jersey with breathable fabric for all-day comfort. Regular fit, available in all sizes. Cash on delivery all over Bangladesh.'). Do not claim official/original/authentic, do not invent fabric composition or price.",
  "tags": ["3-5 short English search tags"]
}`;

  let lastError = AI_GENERIC_MESSAGE;
  let quotaFinished = false;
  for (const model of MODELS) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 25_000);
      let res: Response;
      try {
        res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: "POST",
            signal: controller.signal,
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.6,
                responseMimeType: "application/json",
                maxOutputTokens: 1024,
                // Gemini 2.5 "thinking" can eat the output budget and
                // truncate the JSON (empty description). Turn it off;
                // 2.0 models reject this field, so only send it there.
                ...(model.includes("2.5") || model.includes("flash-latest")
                  ? { thinkingConfig: { thinkingBudget: 0 } }
                  : {}),
              },
            }),
          }
        );
      } finally {
        clearTimeout(timer);
      }
      if (!res.ok) {
        const detail = await res.text().catch(() => "");
        if (isAiQuotaError(res.status, detail)) quotaFinished = true;
        lastError = quotaFinished ? AI_QUOTA_MESSAGE : AI_GENERIC_MESSAGE;
        if ([404, 429, 500, 502, 503].includes(res.status) || isAiQuotaError(res.status, detail)) continue; // quota/model/transient: next model
        break;
      }
      const data = await res.json();
      const parts: Array<{ text?: string; thought?: boolean }> =
        data?.candidates?.[0]?.content?.parts ?? [];
      // Skip thought parts — joining them in breaks JSON parsing.
      const text = parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
      const suggestion = parseAiSuggestion(text, { name, team, category });
      if (suggestion) return NextResponse.json({ suggestion });
      lastError = AI_GENERIC_MESSAGE;
      // fall through to the next model
    } catch {
      lastError = AI_GENERIC_MESSAGE;
    }
  }
  return NextResponse.json(
    { error: quotaFinished ? AI_QUOTA_MESSAGE : lastError },
    { status: 502 }
  );
}
