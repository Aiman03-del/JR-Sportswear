import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <Suspense fallback={<p className="py-24 text-center text-ink/50">Loading…</p>}>
      <AuthForm mode="signup" />
    </Suspense>
  );
}
