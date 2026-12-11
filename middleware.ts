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

const ADMIN_EMAILS = (
  process.env.NEXT_PUBLIC_ADMIN_EMAILS ||
  process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
  "ausiaam83@gmail.com,jahidrana717@gmail.com"
)
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
const isSeedAdmin = (email?: string | null) =>
  Boolean(email && ADMIN_EMAILS.includes(email.trim().toLowerCase()));
// Pages only full admins may open (staff are redirected to /admin).
const ADMIN_ONLY = ["/admin/settings", "/admin/admins", "/admin/users", "/admin/faqs", "/admin/categories"];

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

  // Team role: env/seed admin, else admins-table lookup (RLS lets a
  // member read their own row).
  const teamRole = async (email?: string | null): Promise<"admin" | "staff" | null> => {
    if (!email) return null;
    if (isSeedAdmin(email)) return "admin";
    const { data } = await supabase
      .from("admins")
      .select("role")
      .eq("email", email.trim().toLowerCase())
      .maybeSingle();
    const r = (data as { role?: string } | null)?.role;
    return r === "admin" || r === "staff" ? r : null;
  };

  // getUser() validates the token with Supabase Auth (never trust cookie alone).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Already logged in? /login and /signup bounce away (admin -> /admin,
  // customer -> /account, or a safe ?next= target). Forgot/reset stay open.
  if ((pathname === "/login" || pathname === "/signup") && user) {
    const rawNext = request.nextUrl.searchParams.get("next");
    const safeNext =
      rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//") &&
      !rawNext.includes("\\") && rawNext !== "/login" && rawNext !== "/signup"
        ? rawNext : null;
    const dest = safeNext ??
      ((await teamRole(user.email)) ? "/admin" : "/account");
    return NextResponse.redirect(new URL(dest, request.url));
  }

  if ((isAdminRoute || isAccountRoute) && !user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAdminRoute && user) {
    const role = await teamRole(user.email);
    if (!role) {
      const accountUrl = new URL("/account", request.url);
      accountUrl.searchParams.set("error", "not-authorized");
      return NextResponse.redirect(accountUrl);
    }
    if (role === "staff" && ADMIN_ONLY.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
      const adminUrl = new URL("/admin", request.url);
      adminUrl.searchParams.set("error", "staff-restricted");
      return NextResponse.redirect(adminUrl);
    }
  }

  return response;
}

export const config = {
  matcher: [
    // Refresh session + protect private routes; skip static assets/images.
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
