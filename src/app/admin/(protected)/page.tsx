import Link from "next/link";
import { headers } from "next/headers";
import { AlertTriangle, CheckCircle2, FileEdit, Radio, Users } from "lucide-react";
import { absoluteUrl } from "@/lib/utils";

async function dashboardData() {
  const cookie = (await headers()).get("cookie") ?? "";
  const response = await fetch(absoluteUrl("/api/admin/dashboard"), {
    headers: { cookie },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Dashboard data could not be loaded");
  return response.json();
}

export default async function AdminDashboard() {
  const data = await dashboardData();
  const metrics = [
    [data.totals.pending, "Pending review", FileEdit],
    [data.totals.published, "Published stories", CheckCircle2],
    [data.totals.subscribers, "Verified subscribers", Users],
    [`${Number(data.adCtr).toFixed(2)}%`, "Ad CTR", Radio],
  ] as const;
  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-xs font-black uppercase tracking-[0.2em] text-brand">Command centre</p><h1 className="editorial-title mt-2 text-4xl font-black">Newsroom overview</h1></div>
        <div className="flex gap-2"><Link href="/admin/review" className="bg-brand px-4 py-2.5 text-sm font-bold text-white">Open approval queue</Link><Link href="/admin/articles/new" className="border bg-surface px-4 py-2.5 text-sm font-bold">Write original</Link></div>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(([value, label, Icon]) => <div key={label} className="border bg-surface p-5"><Icon className="size-5 text-brand" /><p className="editorial-title mt-5 text-4xl font-black">{value}</p><p className="mt-1 text-xs font-bold uppercase tracking-wider text-muted">{label}</p></div>)}
      </div>
      <div className="mt-8 grid gap-8 xl:grid-cols-[1.4fr_1fr]">
        <section className="border bg-surface">
          <div className="border-b p-5"><h2 className="editorial-title text-2xl font-bold">Top-performing articles</h2></div>
          <div className="divide-y">
            {data.topArticles.map((article: { id: string; title: string; slug: string; category: { name: string }; views: number }) => (
              <Link key={article.id} href={`/admin/articles/${article.id}`} className="grid grid-cols-[1fr_auto] gap-4 p-5 hover:bg-foreground/5">
                <div><p className="text-[10px] font-bold uppercase tracking-widest text-brand">{article.category.name}</p><p className="editorial-title mt-1 text-lg font-bold">{article.title}</p></div><span className="text-sm font-bold">{article.views.toLocaleString()} views</span>
              </Link>
            ))}
          </div>
        </section>
        <section className="border bg-surface">
          <div className="border-b p-5"><h2 className="editorial-title text-2xl font-bold">Automation health</h2></div>
          <div className="p-5">
            {data.totals.failedPosts > 0 && <div className="mb-5 flex items-start gap-3 bg-red-50 p-4 text-red-900"><AlertTriangle className="mt-0.5 size-5 shrink-0" /><p className="text-sm">{data.totals.failedPosts} social posts need attention.</p></div>}
            <div className="space-y-4">{data.recentRuns.map((run: { id: string; feed: { name: string } | null; status: string; itemsDrafted: number; startedAt: string }) => <div key={run.id} className="border-b pb-4 last:border-0"><div className="flex justify-between gap-4"><p className="text-sm font-bold">{run.feed?.name ?? "Manual ingestion"}</p><span className="text-[10px] font-bold uppercase text-muted">{run.status}</span></div><p className="mt-1 text-xs text-muted">{run.itemsDrafted} drafts · {new Date(run.startedAt).toLocaleString()}</p></div>)}</div>
          </div>
        </section>
      </div>
    </div>
  );
}
