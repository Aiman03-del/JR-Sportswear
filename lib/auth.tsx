"use client";
import {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured, SUPABASE_NOT_CONFIGURED } from "./supabase";
import { claimReferral } from "./api";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Authentic Supabase Auth: Google OAuth + email/password.
// The admin is one named account (Siam): only this email may open /admin,
// and supabase/schema.sql enforces the same email in RLS policies.
// Change both together if the admin email ever changes.
// ---------------------------------------------------------------------------
import { site } from "./site";

export const ADMIN_EMAIL = site.adminEmail;
export const ADMIN_EMAILS = site.adminEmails;

export const isAdminUser = (user: User | null | undefined): boolean =>
  Boolean(user?.email && site.adminEmails.includes(user.email.trim().toLowerCase()));

export const userDisplayName = (user: User | null | undefined): string => {
  if (!user) return "";
  const meta = user.user_metadata ?? {};
  return (
    (meta.full_name as string) ||
    (meta.name as string) ||
    user.email?.split("@")[0] ||
    "Account"
  );
};

export const userAvatarUrl = (user: User | null | undefined): string | null => {
  if (!user) return null;
  const meta = user.user_metadata ?? {};
  return (meta.avatar_url as string) || (meta.picture as string) || null;
};

/** Only allow same-site redirect targets (no open redirects). */
export const safeNextPath = (next: string | null | undefined, fallback = "/account"): string =>
  next &&
  next.startsWith("/") &&
  !next.startsWith("//") &&
  !next.includes("\\") &&
  !/[\u0000-\u001f]/.test(next)
    ? next
    : fallback;

const callbackUrl = (next: string) =>
  `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNextPath(next))}`;

/** Turn raw Supabase Auth errors into clear, actionable English. */
export function friendlyAuthError(raw: string): string {
  const m = raw || "";
  if (/error sending (confirmation )?email|sending.*email.*fail|failed to send.*email/i.test(m))
    return "We could not send the confirmation email, so your account may already be created but not confirmed yet. Wait a minute, then use \u201cResend confirmation email\u201d below or try logging in. If it keeps failing, please contact the shop.";
  if (/email not confirmed/i.test(m))
    return "Your email is not confirmed yet. Open the confirmation email we sent you, or use \u201cResend confirmation email\u201d below.";
  if (/user already registered|already been registered/i.test(m))
    return "An account with this email already exists. Please log in instead, or resend the confirmation email if you never confirmed it.";
  if (/invalid login credentials/i.test(m))
    return "Wrong email or password. Please check and try again.";
  if (/password should be at least|password.*too short/i.test(m))
    return "Password is too short. Use at least 6 characters.";
  if (/rate limit|too many requests|over_email_send_rate_limit/i.test(m))
    return "Too many emails sent recently. Please wait a few minutes and try again.";
  if (/invalid.*email|email.*invalid/i.test(m))
    return "That email address does not look valid. Please check it and try again.";
  return m;
}

interface Auth {
  user: User | null;
  session: Session | null;
  loading: boolean;
  configured: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  role: "admin" | "staff" | null;
  signInWithGoogle: (next?: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  /** Returns true when a session was created immediately (email confirmation off). */
  signUpWithEmail: (name: string, email: string, password: string, next?: string) => Promise<boolean>;
  resetPassword: (email: string) => Promise<void>;
  resendConfirmation: (email: string, next?: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  updateProfile: (name: string, phone: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<Auth | null>(null);

function requireSupabase() {
  const sb = getSupabase();
  if (!sb) throw new Error(SUPABASE_NOT_CONFIGURED);
  return sb;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbRole, setDbRole] = useState<"admin" | "staff" | null>(null);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) {
      setLoading(false);
      return;
    }
    let mounted = true;
    sb.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });
    const { data: listener } = sb.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Referral link (?ref=CODE) is kept in localStorage from /signup until
  // the new user is logged in (email confirm / Google callback), then
  // claimed once: pending referral + welcome coupon. Referrer reward is
  // created server-side only after this user's first order is placed.
  useEffect(() => {
    if (!user) return;
    let ref = "";
    try { ref = localStorage.getItem("jr-ref") || ""; } catch {}
    if (!ref) return;
    const attemptKey = `jr-ref-tried-${user.id}-${ref}`;
    try {
      if (sessionStorage.getItem(attemptKey)) return;
      sessionStorage.setItem(attemptKey, "1");
    } catch {}
    claimReferral(ref)
      .then((res) => {
        if (res.ok) {
          try { localStorage.removeItem("jr-ref"); } catch {}
          if (!res.already && res.coupon)
            toast.success("Welcome coupon added", {
              description: `${res.coupon} — use it at checkout on your first order.`,
            });
        } else if (/not valid|yourself/i.test(res.error || "")) {
          try { localStorage.removeItem("jr-ref"); } catch {}
        }
        // Other failures (e.g. delta SQL not run yet): keep jr-ref so a
        // later login retries; session flag prevents repeat toasts.
      })
      .catch(() => {});
  }, [user]);

  // Team role from the admins table (env/seed admins are always admin).
  useEffect(() => {
    const sb = getSupabase();
    const email = user?.email?.trim().toLowerCase();
    if (!sb || !email || isAdminUser(user)) { setDbRole(null); return; }
    let mounted = true;
    sb.from("admins").select("role").eq("email", email).maybeSingle()
      .then(({ data }) => {
        if (!mounted) return;
        const r = (data as { role?: string } | null)?.role;
        setDbRole(r === "admin" || r === "staff" ? r : null);
      });
    return () => { mounted = false; };
  }, [user]);

  const signInWithGoogle = useCallback(async (next = "/account") => {
    const sb = requireSupabase();
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl(next) },
    });
    if (error) throw new Error(error.message);
    // Browser redirects to Google, then back to /auth/callback.
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const sb = requireSupabase();
    const { error } = await sb.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw new Error(friendlyAuthError(error.message));
  }, []);

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string, next = "/account") => {
      const sb = requireSupabase();
      const { data, error } = await sb.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { full_name: name.trim() },
          emailRedirectTo: callbackUrl(next),
        },
      });
      if (error) throw new Error(friendlyAuthError(error.message));
      return Boolean(data.session);
    },
    []
  );

  const resetPassword = useCallback(async (email: string) => {
    const sb = requireSupabase();
    const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: callbackUrl("/reset-password"),
    });
    if (error) throw new Error(friendlyAuthError(error.message));
  }, []);

  const resendConfirmation = useCallback(async (email: string, next = "/account") => {
    const sb = requireSupabase();
    const { error } = await sb.auth.resend({
      type: "signup",
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: callbackUrl(next) },
    });
    if (error) throw new Error(friendlyAuthError(error.message));
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const sb = requireSupabase();
    const { error } = await sb.auth.updateUser({ password });
    if (error) throw new Error(error.message);
  }, []);

  const updateProfile = useCallback(async (name: string, phone: string) => {
    const sb = requireSupabase();
    const { data, error } = await sb.auth.updateUser({
      data: { full_name: name.trim(), phone: phone.trim() },
    });
    if (error) throw new Error(error.message);
    if (data.user) setUser(data.user);
  }, []);

  const signOut = useCallback(async () => {
    const sb = getSupabase();
    if (sb) await sb.auth.signOut();
    setUser(null);
    setSession(null);
    try { localStorage.removeItem("jr-admin"); } catch {}
  }, []);

  const value = useMemo<Auth>(
    () => ({
      user,
      session,
      loading,
      configured: isSupabaseConfigured,
      isAdmin: isAdminUser(user) || dbRole === "admin",
      isStaff: !isAdminUser(user) && dbRole === "staff",
      role: isAdminUser(user) ? "admin" : dbRole,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      resendConfirmation,
      updatePassword,
      updateProfile,
      signOut,
    }),
    [user, session, loading, dbRole, signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword, resendConfirmation, updatePassword, updateProfile, signOut]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): Auth {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
