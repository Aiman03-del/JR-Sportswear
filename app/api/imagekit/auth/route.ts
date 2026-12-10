import { createHmac, randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { requireTeam } from "@/lib/admin-server";

// ImageKit upload authentication parameters.
//
// Client-side uploads to ImageKit must be signed with the account's
// private key, which must NEVER reach the browser. This route signs a
// one-time token server-side — and only for the signed-in admin
// (Supabase session email in NEXT_PUBLIC_ADMIN_EMAILS), so nobody else
// can use the store's ImageKit storage.


export async function GET() {
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
  if (!privateKey) {
    return NextResponse.json(
      { error: "ImageKit is not configured on the server." },
      { status: 503 }
    );
  }

  const denied = await requireTeam(true); // admin or staff
  if (denied) return denied;

  const token = randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 30 * 60; // 30 minutes
  const signature = createHmac("sha1", privateKey)
    .update(token + expire)
    .digest("hex");

  return NextResponse.json({ token, expire, signature });
}
