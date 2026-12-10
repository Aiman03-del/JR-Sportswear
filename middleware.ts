import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// ---------------------------------------------------------------------------
// Protected private routes (server-side, before the page renders):
//   /admin/*   — signed-in session AND email === admin email, else redirect
//   /account/* — signed-in session required, else redirect to /login?next=
// Also refreshes the Supabase session cookie on every matched request.
// This is layer 1; client guards are layer 2 and Supabase RLS is layer 3.
// When Supabase env vars are missing the site must still run, so protection
// is skipped and the pages show their own login / not-connected prompts.
// ---------------------------------------------------------------------------

const ADMIN_EMAIL = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "ausiaam83@gmail.com")
  .trim()
  .toLowerCase();

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAccountRoute = pathname === "/account" || pathname.startsWith("/account/");

  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response; // not configured yet — pages handle it

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // getUser() validates the token with Supabase Auth (never trust cookie alone).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if ((isAdminRoute || isAccountRoute) && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAdminRoute && user && user.email?.trim().toLowerCase() !== ADMIN_EMAIL) {
    const accountUrl = new URL("/account", request.url);
    accountUrl.searchParams.set("error", "not-authorized");
    return NextResponse.redirect(accountUrl);
  }

  return response;
}

export const config = {
  matcher: [
    // Refresh session + protect private routes; skip static assets/images.
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
