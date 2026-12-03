import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/article-card";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { getCategories, getEditorialFeed } from "@/lib/editorial";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = (await getCategories()).find((item) => item.slug === slug);
  return { title: category?.name ?? "News Section", description: category ? `Latest ${category.name} reporting and editorial analysis.` : undefined };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const [categories, articles] = await Promise.all([
    getCategories(),
    getEditorialFeed({ categorySlug: slug, limit: 24 }),
  ]);
  const category = categories.find((item) => item.slug === slug);
  return (
    <main>
      <header className="border-b bg-surface">
        <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand">
            <Link href="/">Home</Link><span>/</span><span>Section</span>
          </div>
          <h1 className="editorial-title mt-5 text-5xl font-black sm:text-7xl">{category?.name ?? "News"}</h1>
          <p className="mt-5 max-w-2xl text-lg text-muted">Verified reporting, original analysis, and the developments that matter.</p>
        </div>
      </header>
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6">
        {articles.length ? (
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => <ArticleCard key={article.id} article={article} />)}
          </div>
        ) : (
          <div className="py-24 text-center">
            <h2 className="editorial-title text-3xl font-bold">No published stories in this section yet.</h2>
            <p className="mt-3 text-muted">Editors can publish new coverage from the newsroom dashboard.</p>
          </div>
        )}
      </section>
      <NewsletterSignup />
    </main>
  );
}
