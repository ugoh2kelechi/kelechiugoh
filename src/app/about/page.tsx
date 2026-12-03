import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, ExternalLink, FileCheck2, Mail, ShieldCheck } from "lucide-react";
import { NewsletterSignup } from "@/components/newsletter-signup";

export const metadata: Metadata = {
  title: "Official Verification & About Kelechi Ugoh",
  description: "Verify the official platform, channels, mission, and editorial standards of Kelechi Kestermartins Ugoh.",
};

export default function AboutPage() {
  return (
    <main>
      <section className="bg-[#101923] text-white">
        <div className="mx-auto grid max-w-[1440px] gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_.9fr] lg:items-center">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-blue-300"><BadgeCheck className="size-4" /> Official verification page</p>
            <h1 className="editorial-title mt-5 text-5xl font-black leading-none sm:text-7xl">Kelechi Kestermartins Ugoh</h1>
            <p className="mt-6 max-w-2xl text-xl leading-8 text-slate-300">
              Humanitarian advocate, philanthropist, and thought leader connecting policy, community
              action, and global perspective.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="mailto:office@kelechiugoh.com" className="inline-flex items-center gap-2 bg-white px-5 py-3 text-sm font-bold text-slate-950"><Mail className="size-4" /> Official contact</a>
              <Link href="#official-channels" className="inline-flex items-center gap-2 border border-white/25 px-5 py-3 text-sm font-bold"><ExternalLink className="size-4" /> Official channels</Link>
            </div>
          </div>
          <div className="relative mx-auto aspect-[4/5] w-full max-w-lg overflow-hidden rounded-sm">
            <Image src="/legacy-media/banner/kku-banner3.png" alt="Kelechi Kestermartins Ugoh" fill className="object-contain" priority />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1180px] gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[300px_1fr]">
        <aside className="h-fit border-t-4 border-brand bg-surface p-6 shadow-sm">
          <ShieldCheck className="size-8 text-brand" />
          <h2 className="editorial-title mt-4 text-2xl font-bold">Authenticity standard</h2>
          <ul className="mt-5 space-y-3 text-sm leading-6 text-muted">
            <li>Official email: office@kelechiugoh.com</li>
            <li>Verified masthead across all publication pages</li>
            <li>Sources disclosed for curated and AI-assisted briefs</li>
            <li>Human approval required before every publication</li>
          </ul>
        </aside>
        <article className="article-body">
          <h2>About the platform</h2>
          <p>KelechiUgoh.com is the official digital publication of Kelechi Kestermartins Ugoh. The newsroom combines original commentary with carefully reviewed global and regional reporting so readers can understand not only what happened, but why it matters.</p>
          <h2>Editorial promise</h2>
          <p>Original editorials are distinguished from curated briefs and AI-assisted synthesis. Every AI-generated draft remains pending until a named human editor verifies sources, checks claims, and approves publication.</p>
          <h2>Humanitarian commitment</h2>
          <p>The platform connects news to dignity, policy, access, and measurable community impact. It will document KKU initiatives and provide a transparent archive for humanitarian updates, partnerships, and outcomes.</p>
        </article>
      </section>

      <section id="official-channels" className="border-y bg-surface">
        <div className="mx-auto max-w-[1180px] px-4 py-16 sm:px-6">
          <h2 className="editorial-title text-4xl font-black">Official channels & verification</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[
              ["Direct contact", "office@kelechiugoh.com", "mailto:office@kelechiugoh.com"],
              ["Official website", "KelechiUgoh.com", "/"],
              ["Stephen Ugoh Foundation", "Official foundation archives", "https://stephenugohfoundation.org"],
              ["Editorial record", "Corrections and standards", "/editorial-standards"],
            ].map(([label, value, href]) => (
              <Link key={label} href={href} className="group flex items-center justify-between border bg-background p-5 hover:border-brand">
                <span><span className="block text-[10px] font-bold uppercase tracking-widest text-muted">{label}</span><span className="editorial-title mt-1 block text-xl font-bold">{value}</span></span>
                <FileCheck2 className="size-5 text-brand group-hover:scale-110" />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <NewsletterSignup />
    </main>
  );
}
