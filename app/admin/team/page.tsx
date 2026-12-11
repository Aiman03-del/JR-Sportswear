import { redirect } from "next/navigation";

// Team management lives at /admin/admins; keep /admin/team working
// for old links/bookmarks instead of 404ing.
export default function AdminTeamPage() {
  redirect("/admin/admins");
}
