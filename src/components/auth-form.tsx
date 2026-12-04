"use client";
import { useActionState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { signIn, signUp, type AuthState } from "@/app/actions/auth";
import { Alert, Button, Input, Label } from "@/components/ui";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(mode === "login" ? signIn : signUp, undefined);
  return (
    <form action={action} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      {mode === "signup" && (
        <div>
          <Label htmlFor="display_name">Your name</Label>
          <Input id="display_name" name="display_name" required minLength={2} maxLength={60} autoComplete="name" placeholder="Ada Lovelace" />
        </div>
      )}
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" placeholder="you@team.dev" />
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" type="password" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} />
      </div>
      {state?.error && <Alert variant="error">{state.error}</Alert>}
      {state?.message && <Alert variant="success">{state.message}</Alert>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        {mode === "login" ? "Sign in" : "Create my account"}
      </Button>
      <p className="text-center text-sm text-slate-400">
        {mode === "login" ? (
          <>
            New here? <Link className="text-cyan-300 hover:underline" href="/signup">Start your story</Link>
          </>
        ) : (
          <>
            Already have an account? <Link className="text-cyan-300 hover:underline" href="/login">Sign in</Link>
          </>
        )}
      </p>
    </form>
  );
}
