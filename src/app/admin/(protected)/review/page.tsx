import Link from "next/link";
import { FileCheck2, Sparkles } from "lucide-react";
import { ArticleStatus } from "@prisma/client";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ApprovalQueuePage() {
  const articles = await db.article.findMany({
    where: { status: { in: [ArticleStatus.DRAFT, ArticleStatus.PENDING_REVIEW, ArticleStatus.CHANGES_REQUESTED, ArticleStatus.SCHEDULED] } },
    include: { category: true, author: true, sources: true },
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
  });
  return (
    <div>
      <div className="flex items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[0.2em] text-brand">Human-in-the-loop</p><h1 className="editorial-title mt-2 text-4xl font-black">Approval queue</h1></div><span className="border bg-surface px-3 py-2 text-xs font-bold">{articles.length} awaiting action</span></div>
      <div className="mt-8 overflow-hidden border bg-surface">
        <div className="hidden grid-cols-[1.6fr_.7fr_.7fr_.6fr_110px] gap-4 border-b bg-slate-50 p-4 text-[10px] font-black uppercase tracking-widest text-muted md:grid dark:bg-slate-900">
          <span>Story</span><span>Origin</span><span>Sources</span><span>Status</span><span>Action</span>
        </div>
        <div className="divide-y">
          {articles.map((article) => (
            <div key={article.id} className="grid gap-4 p-5 md:grid-cols-[1.6fr_.7fr_.7fr_.6fr_110px] md:items-center">
              <div className="flex gap-3"><span className="grid size-9 shrink-0 place-items-center bg-brand/10 text-brand">{article.aiGenerated ? <Sparkles className="size-4" /> : <FileCheck2 className="size-4" />}</span><div><p className="text-[10px] font-bold uppercase tracking-widest text-brand">{article.category.name}</p><p className="editorial-title mt-1 font-bold">{article.title}</p><p className="mt-1 text-xs text-muted">By {article.author.name ?? article.author.email}</p></div></div>
              <p className="text-xs font-bold uppercase tracking-wider">{article.aiGenerated ? "AI assisted" : article.origin.replace("_", " ")}</p>
              <p className="text-sm text-muted">{article.sources.length} source{article.sources.length === 1 ? "" : "s"}</p>
              <span className="w-fit rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-900">{article.status.replace("_", " ")}</span>
              <Link href={`/admin/articles/${article.id}`} className="text-center bg-foreground px-3 py-2 text-xs font-bold text-background">Review</Link>
            </div>
          ))}
          {!articles.length && <div className="p-12 text-center"><FileCheck2 className="mx-auto size-8 text-muted" /><p className="editorial-title mt-3 text-xl font-bold">The approval queue is clear.</p><p className="mt-2 text-sm text-muted">AI ingestion will always add drafts here; it never publishes automatically.</p></div>}
        </div>
      </div>
    </div>
  );
}
