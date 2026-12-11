// Shared AI error wording shown on the site (English only).
export const AI_QUOTA_MESSAGE =
  "AI quota finished for today. Please try again tomorrow.";
export const AI_GENERIC_MESSAGE =
  "AI is unavailable right now. Please try again later.";

/** True when Gemini rejected the request because the quota is used up. */
export function isAiQuotaError(status: number, detail = ""): boolean {
  return status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(detail);
}
