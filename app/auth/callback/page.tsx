"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { safeNextPath } from "@/lib/auth";

// Landing page after Google OAuth, email confirmation and password-reset
// links. Supabase redirects here with ?code=… (PKCE) or hash tokens;
// exchange/confirm the session, then continue to ?next=…
function Callback() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next = safeNextPath(params.get("next"));
      const sb = getSupabase();
      if (!sb) {
        setError("Login is not connected yet (Supabase env vars missing).");
        return;
      }
      const errDesc = params.get("error_description") || params.get("error");
      if (errDesc) {
        setError(errDesc);
        return;
      }
      try {
        const code = params.get("code");
        if (code) {
          const { error: exchangeError } = await sb.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        } else {
          // Hash-token flow: supabase-js picks the session up from the URL.
          const { error: sessionError } = await sb.auth.getSession();
          if (sessionError) throw sessionError;
        }
        if (!cancelled) {
          router.replace(next);
          router.refresh();
        }
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Login could not be completed. Please try again.");
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      {error ? (
        <>
          <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-accent">{error}</p>
          <Link href="/login" className="mt-5 inline-block rounded-lg bg-brand px-5 py-2.5 font-semibold text-white">
            Back to Login
          </Link>
        </>
      ) : (
        <p className="flex items-center justify-center gap-2 font-semibold text-ink/60">
          <Loader2 className="animate-spin" size={20} /> Completing your login…
        </p>
      )}
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<p className="py-24 text-center text-ink/50">Loading…</p>}>
      <Callback />
    </Suspense>
  );
}
