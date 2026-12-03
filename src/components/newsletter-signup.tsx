"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function NewsletterSignup({ compact = false }: { compact?: boolean }) {
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setPending(true);
    const response = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: formData.get("email") }),
    });
    setPending(false);
    if (response.ok) {
      form.reset();
      toast.success("Welcome to Kelechi’s Daily Briefing.");
      return;
    }
    const payload = await response.json().catch(() => null);
    toast.error(payload?.error ?? "Unable to subscribe right now.");
  }

  if (compact) {
    return (
      <form onSubmit={submit} className="flex gap-2">
        <input
          name="email"
          type="email"
          required
          aria-label="Email address"
          placeholder="Your email address"
          className="min-w-0 flex-1 border bg-background px-3 text-sm outline-none focus:border-brand"
        />
        <Button type="submit" variant="brand" disabled={pending}>
          Join
        </Button>
      </form>
    );
  }

  return (
    <section className="overflow-hidden bg-[#15202b] text-white">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-red-300">
            <Mail className="size-4" /> Kelechi’s Daily Briefing
          </p>
          <h2 className="editorial-title mt-3 text-3xl font-bold sm:text-4xl">
            The context behind the headlines, delivered clearly.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
            A concise morning read on policy, people, technology, Africa, and the humanitarian
            developments worth understanding.
          </p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
          <input
            name="email"
            type="email"
            required
            placeholder="Enter your email address"
            aria-label="Email address"
            className="h-12 flex-1 bg-white px-4 text-sm text-slate-950 outline-none ring-brand focus:ring-2"
          />
          <Button type="submit" variant="brand" size="lg" disabled={pending}>
            {pending ? "Joining…" : "Join the briefing"} <ArrowRight className="size-4" />
          </Button>
        </form>
      </div>
    </section>
  );
}
