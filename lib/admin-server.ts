import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// Server-side team check for API routes: env/seed admins OR a row in the
// admins table (role admin or staff, per `allowStaff`).
const ADMIN_EMAILS = (
  process.env.NEXT_PUBLIC_ADMIN_EMAILS ||
  process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
  "ausiaam83@gmail.com,jahidrana717@gmail.com"
)
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export type TeamRole = "admin" | "staff" | null;

/** Supabase client bound to the signed-in user's cookies (RLS applies). */
export function serverSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  const cookieStore = cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Middleware refreshes the session.
        }
      },
    },
  });
}

/** Role of the signed-in user, or null. Works in route handlers. */
export async function currentTeamRole(): Promise<{ role: TeamRole; email: string }> {
  const supabase = serverSupabase();
  if (!supabase) return { role: null, email: "" };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const email = user?.email?.trim().toLowerCase() ?? "";
  if (!email) return { role: null, email };
  if (ADMIN_EMAILS.includes(email)) return { role: "admin", email };
  const { data } = await supabase
    .from("admins")
    .select("role")
    .eq("email", email)
    .maybeSingle();
  const role = (data as { role?: string } | null)?.role;
  return { role: role === "admin" || role === "staff" ? role : null, email };
}

/** Null when allowed; otherwise the error response to return. */
export async function requireTeam(
  allowStaff: boolean
): Promise<NextResponse | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.json(
      { error: "Supabase is not configured on the server." },
      { status: 503 }
    );
  }
  const { role, email } = await currentTeamRole();
  if (!email) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!role || (role === "staff" && !allowStaff)) {
    return NextResponse.json(
      { error: "Only the store team can do this." },
      { status: 403 }
    );
  }
  return null;
}
