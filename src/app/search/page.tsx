import type { Metadata } from "next";
import { Search } from "lucide-react";
import { ArticleCard } from "@/components/article-card";
import { getEditorialFeed } from "@/lib/editorial";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const articles = q ? await getEditorialFeed({ query: q, limit: 40 }) : [];
  return (
    <main className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-brand">Search the publication</p>
        <h1 className="editorial-title mt-3 text-5xl font-black">Find the context you need.</h1>
        <form className="mt-8 flex border bg-surface p-2 shadow-sm">
          <Search className="m-3 size-5 text-muted" />
          <input name="q" defaultValue={q} placeholder="Search headlines, topics, and analysis" className="min-w-0 flex-1 bg-transparent px-2 text-base outline-none" autoFocus />
          <button className="bg-brand px-5 text-sm font-bold text-white">Search</button>
        </form>
      </div>
      {q && (
        <section className="mt-16">
          <div className="border-b-2 border-foreground pb-3">
            <h2 className="editorial-title text-2xl font-bold">
              {articles.length} result{articles.length === 1 ? "" : "s"} for “{q}”
            </h2>
          </div>
          <div className="grid gap-10 pt-8 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => <ArticleCard key={article.id} article={article} />)}
          </div>
        </section>
      )}
    </main>
  );
}
