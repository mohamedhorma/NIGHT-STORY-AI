import type { Metadata } from "next";
import { AuthShell } from "@/components/auth-shell";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Start your story" };

export default function SignupPage() {
  return (
    <AuthShell title="Start your story" subtitle="Create your account, then create or join your team.">
      <AuthForm mode="signup" />
    </AuthShell>
  );
}
