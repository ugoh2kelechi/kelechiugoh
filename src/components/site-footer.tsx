import Link from "next/link";
import { AtSign, CheckCircle2, Image, Link2, Mail, Play, Rss } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t bg-[#0f1720] text-white">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-4 py-16 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="editorial-title flex items-center gap-2 text-3xl font-black">
            Kelechi<span className="text-red-400">Ugoh</span>.com
            <CheckCircle2 className="size-5 fill-blue-600 text-white" />
          </p>
          <p className="mt-4 max-w-xl text-sm leading-7 text-slate-300">
            The official verified editorial platform of Kelechi Kestermartins Ugoh—connecting global
            developments to human dignity, sound policy, and measurable humanitarian impact.
          </p>
          <Link href="mailto:office@kelechiugoh.com" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-red-300">
            <Mail className="size-4" /> office@kelechiugoh.com
          </Link>
        </div>
        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-red-300">Publication</h2>
          <div className="mt-5 grid gap-3 text-sm text-slate-300">
            <Link href="/about">About & verification</Link>
            <Link href="/category/humanitarian">KKU initiatives</Link>
            <Link href="/category/opinion">Opinion & editorial</Link>
            <Link href="/newsletter">Daily briefing</Link>
            <Link href="/feed.xml">RSS feed</Link>
          </div>
        </div>
        <div>
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-red-300">Connect</h2>
          <div className="mt-5 flex gap-3">
            {[AtSign, Image, Link2, Play, Rss].map((Icon, index) => (
              <a key={index} href="/about#official-channels" aria-label="Official channel" className="rounded-full border border-white/15 p-2.5 hover:border-red-300 hover:text-red-300">
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-3 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Kelechi Kestermartins Ugoh. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/editorial-standards">Editorial standards</Link>
            <Link href="/advertise">Advertise</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
