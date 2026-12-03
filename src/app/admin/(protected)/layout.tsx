import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BarChart3, FileCheck2, Megaphone, Newspaper, Radio, Settings, Share2, ShieldCheck } from "lucide-react";
import { auth } from "@/lib/auth";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const links = [
  ["/admin", "Overview", BarChart3],
  ["/admin/review", "Approval queue", FileCheck2],
  ["/admin/articles/new", "Write original", Newspaper],
  ["/admin/feeds", "News feeds", Radio],
  ["/admin/ads", "Ad controls", Megaphone],
  ["/admin/social", "Social channels", Share2],
  ["/admin/settings", "Team & settings", Settings],
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/admin/sign-in");
  return (
    <div className="min-h-[80vh] bg-slate-100 dark:bg-slate-950">
      <div className="mx-auto grid max-w-[1600px] lg:grid-cols-[250px_1fr]">
        <aside className="border-r bg-[#101923] p-5 text-white lg:min-h-[80vh]">
          <div className="flex items-center gap-3 border-b border-white/10 pb-5">
            <span className="grid size-9 place-items-center rounded-full bg-brand"><ShieldCheck className="size-5" /></span>
            <div><p className="font-bold">Editorial desk</p><p className="text-xs text-slate-400">{session.user.role.replace("_", " ")}</p></div>
          </div>
          <nav className="mt-6 grid gap-1">
            {links.map(([href, label, Icon]) => <Link key={href} href={href} className="flex items-center gap-3 rounded-sm px-3 py-2.5 text-sm text-slate-300 hover:bg-white/10 hover:text-white"><Icon className="size-4" />{label}</Link>)}
          </nav>
          <div className="mt-8 border-t border-white/10 pt-5 text-xs text-slate-400">
            <p>{session.user.name ?? session.user.email}</p>
            <Link href="/api/auth/signout" className="mt-2 inline-block text-red-300">Sign out</Link>
          </div>
        </aside>
        <main className="min-w-0 p-4 sm:p-7 lg:p-10">{children}</main>
      </div>
    </div>
  );
}
