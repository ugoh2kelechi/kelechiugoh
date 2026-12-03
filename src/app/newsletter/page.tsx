import type { Metadata } from "next";
import { NewsletterSignup } from "@/components/newsletter-signup";

export const metadata: Metadata = { title: "Kelechi’s Daily Briefing" };

export default function NewsletterPage() {
  return <main className="py-16"><NewsletterSignup /><div className="mx-auto max-w-3xl px-4 py-12 text-center text-sm leading-7 text-muted sm:px-6">One concise editorial email. No spam, no hidden list resale, and an unsubscribe option in every message.</div></main>;
}
