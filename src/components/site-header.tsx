"use client";

import Link from "next/link";
import { CheckCircle2, Mail, Moon, Search, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { LiveContext } from "@/components/live-context";
import { NotificationButton } from "@/components/notification-button";

const navigation = [
  ["World", "/category/world"],
  ["Nigeria & Africa", "/category/africa"],
  ["Politics", "/category/politics"],
  ["Humanitarian", "/category/humanitarian"],
  ["Business & Tech", "/category/business-tech"],
  ["Sports & Culture", "/category/sports-culture"],
  ["Opinion", "/category/opinion"],
] as const;

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Toggle color theme"
      className="rounded-full p-2 hover:bg-foreground/5"
    >
      {resolvedTheme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

export function SiteHeader() {
  return (
    <>
      <div className="border-b border-black/10 bg-[#0f1720] text-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-4 py-2 text-[11px] font-medium uppercase tracking-[0.12em] sm:px-6">
          <span className="hidden items-center gap-2 sm:flex">
            <span className="size-1.5 rounded-full bg-red-500" />
            Independent editorial · Official KKU platform
          </span>
          <span className="flex items-center gap-3">
            <Link href="/about" className="hover:text-accent">
              Verify this platform
            </Link>
            <Link href="mailto:office@kelechiugoh.com" className="hidden items-center gap-1 sm:flex">
              <Mail className="size-3" /> office@kelechiugoh.com
            </Link>
          </span>
        </div>
      </div>

      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        <div className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto] items-center gap-4 px-4 py-5 sm:px-6 lg:grid-cols-[240px_1fr_240px]">
          <div className="hidden text-xs font-medium text-muted lg:block">
            <LiveContext />
          </div>
          <Link href="/" className="lg:text-center">
            <span className="editorial-title flex items-center gap-2 text-3xl font-black sm:text-4xl lg:justify-center">
              Kelechi<span className="text-brand">Ugoh</span>.com
              <CheckCircle2 className="size-5 fill-blue-600 text-white" aria-label="Verified official platform" />
            </span>
            <span className="mt-1 hidden text-[10px] font-semibold uppercase tracking-[0.2em] text-muted sm:block">
              Global Perspectives · Humanitarian Impact · Curated News
            </span>
          </Link>
          <div className="flex items-center justify-end gap-1">
            <Link href="/search" aria-label="Search" className="rounded-full p-2 hover:bg-foreground/5">
              <Search className="size-4" />
            </Link>
            <NotificationButton />
            <ThemeToggle />
            <Link
              href="/newsletter"
              className="ml-2 hidden rounded-sm bg-brand px-4 py-2 text-xs font-bold text-white sm:inline-flex"
            >
              Daily briefing
            </Link>
          </div>
        </div>

        <nav className="border-t">
          <div className="hide-scrollbar mx-auto flex max-w-[1440px] items-center gap-6 overflow-x-auto px-4 sm:px-6">
            <span className="shrink-0 bg-brand px-3 py-3 text-[10px] font-black uppercase tracking-[0.18em] text-white">
              Sections
            </span>
            {navigation.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                className="shrink-0 py-3 text-xs font-bold uppercase tracking-[0.08em] hover:text-brand"
              >
                {label}
              </Link>
            ))}
            <Link href="/admin" className="ml-auto shrink-0 py-3 text-[10px] font-bold uppercase tracking-widest text-muted hover:text-brand">
              Editorial desk
            </Link>
          </div>
        </nav>
      </header>
    </>
  );
}
