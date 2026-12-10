import { createHmac, randomUUID } from "crypto";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// ImageKit upload authentication parameters.
//
// Client-side uploads to ImageKit must be signed with the account's
// private key, which must NEVER reach the browser. This route signs a
// one-time token server-side — and only for the signed-in admin
// (Supabase session email === NEXT_PUBLIC_ADMIN_EMAIL), so nobody else
// can use the store's ImageKit storage.

const ADMIN_EMAIL = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "ausiaam83@gmail.com")
  .trim()
  .toLowerCase();

export async function GET() {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) {
    return NextResponse.json(
      { error: "ImageKit is not configured on the server." },
      { status: 503 }
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    return NextResponse.json(
      { error: "Supabase is not configured on the server." },
      { status: 503 }
    );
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
          // Route handler context; middleware refreshes the session.
        }
      },
    },
  });

  // getUser() validates the token with Supabase Auth (never trust cookie alone).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }
  if (user.email?.trim().toLowerCase() !== ADMIN_EMAIL) {
    return NextResponse.json(
      { error: "Only the store admin can upload images." },
      { status: 403 }
    );
  }

  const token = randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 30 * 60; // 30 minutes
  const signature = createHmac("sha1", privateKey)
    .update(token + expire)
    .digest("hex");

  return NextResponse.json({ token, expire, signature });
}
