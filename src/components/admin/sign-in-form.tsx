"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function SignInForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: data.get("email"),
      password: data.get("password"),
      code: data.get("code"),
      redirect: false,
    });
    setPending(false);
    if (result?.error) {
      setError(result.error === "Configuration" ? "Invalid credentials or authentication code." : "Sign in failed. Check your credentials.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mt-8 grid gap-4">
      <label className="grid gap-1.5 text-xs font-bold uppercase tracking-widest">
        Email
        <input name="email" type="email" autoComplete="username" required className="h-11 border border-white/20 bg-slate-950/40 px-3 text-base font-normal normal-case tracking-normal text-white outline-none focus:border-red-300" />
      </label>
      <label className="grid gap-1.5 text-xs font-bold uppercase tracking-widest">
        Password
        <input name="password" type="password" autoComplete="current-password" required className="h-11 border border-white/20 bg-slate-950/40 px-3 text-base font-normal normal-case tracking-normal text-white outline-none focus:border-red-300" />
      </label>
      <label className="grid gap-1.5 text-xs font-bold uppercase tracking-widest">
        2FA code or recovery code
        <input name="code" autoComplete="one-time-code" inputMode="numeric" placeholder="Leave blank until 2FA is enabled" className="h-11 border border-white/20 bg-slate-950/40 px-3 text-base font-normal normal-case tracking-normal text-white outline-none focus:border-red-300" />
      </label>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <Button type="submit" variant="brand" size="lg" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</Button>
    </form>
  );
}
