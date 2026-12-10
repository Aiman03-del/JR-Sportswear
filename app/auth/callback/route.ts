import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";

// Server-side auth callback (Google OAuth, email confirmation, password
// reset). The PKCE code verifier is stored in cookies by @supabase/ssr,
// so the code must be exchanged on the server with the same cookie store
// — doing it in a client component can lose the verifier.
function safeNextPath(next: string | null): string {
  if (!next) return "/account";
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/account";
  return next;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));
  const errorDesc = searchParams.get("error_description") || searchParams.get("error");

  if (errorDesc) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(errorDesc)}`
    );
  }

  if (code) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) {
      return NextResponse.redirect(`${origin}/login?error=not-configured`);
    }
    const cookieStore = cookies();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component context; middleware refreshes.
          }
        },
      },
    });
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      // Verifier missing usually means the flow started in another
      // browser or before a deploy. Send the user to login to retry
      // cleanly instead of showing a raw PKCE error.
      return NextResponse.redirect(
        `${origin}/login?next=${encodeURIComponent(next)}&error=${encodeURIComponent(
          "Login session expired. Please try logging in again."
        )}`
      );
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
