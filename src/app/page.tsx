import Link from "next/link";
import { ArrowRight, BadgeCheck, ShieldCheck } from "lucide-react";
import { AdSlot } from "@/components/ad-slot";
import { ArticleCard } from "@/components/article-card";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { getAdForPlacement } from "@/lib/ads";
import { getCategories, getEditorialFeed } from "@/lib/editorial";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [articles, categories, leaderboard, sponsored] = await Promise.all([
    getEditorialFeed({ limit: 13 }),
    getCategories(),
    getAdForPlacement("LEADERBOARD"),
    getAdForPlacement("SPONSORED_GRID"),
  ]);
  const [lead, second, third, ...rest] = articles;
  const ranked = rest.slice(0, 6);
  const serializeAd = (zone: Awaited<ReturnType<typeof getAdForPlacement>>) =>
    zone
      ? { ...zone, advertisement: zone.advertisements[0] ?? null }
      : null;

  return (
    <main>
      <section className="border-b bg-surface">
        <div className="mx-auto grid max-w-[1440px] gap-4 px-4 py-3 sm:px-6 lg:grid-cols-[150px_1fr_auto] lg:items-center">
          <span className="inline-flex w-fit items-center gap-2 bg-brand px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-white">
            <span className="size-1.5 animate-pulse rounded-full bg-white" /> Breaking
          </span>
          <p className="truncate text-sm font-semibold">
            KelechiUgoh.com is the verified official platform for news, humanitarian context, and
            original KKU perspectives.
          </p>
          <Link href="/about" className="inline-flex items-center gap-1 text-xs font-bold text-brand">
            Verify platform <ArrowRight className="size-3" />
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
        <AdSlot ad={serializeAd(leaderboard)} />
      </div>

      <section className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:py-12">
        {lead ? (
          <ArticleCard article={lead} featured />
        ) : (
          <div className="border-y py-20 text-center">
            <h1 className="editorial-title text-4xl font-bold">The newsroom is preparing its first edition.</h1>
            <p className="mt-3 text-muted">Verified reporting and original KKU perspectives are coming soon.</p>
          </div>
        )}
      </section>

      {articles.length > 1 && (
        <section className="border-y bg-surface">
          <div className="mx-auto grid max-w-[1440px] gap-px bg-border lg:grid-cols-2">
            {[second, third].filter(Boolean).map((article) => (
              <div key={article.id} className="bg-surface p-4 sm:p-6">
                <ArticleCard article={article} featured={false} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-[1440px] gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="flex items-end justify-between border-b-2 border-foreground pb-3">
            <h2 className="editorial-title text-3xl font-black">The Latest</h2>
            <Link href="/search" className="text-xs font-bold uppercase tracking-widest text-brand">View all</Link>
          </div>
          <div className="grid gap-x-8 gap-y-12 pt-8 md:grid-cols-2">
            {ranked.map((article) => <ArticleCard key={article.id} article={article} />)}
          </div>
        </div>

        <aside>
          <div className="border-t-4 border-brand bg-surface p-6 shadow-sm">
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-brand">
              <BadgeCheck className="size-4" /> Official verification
            </p>
            <h2 className="editorial-title mt-4 text-3xl font-bold">How to verify Kelechi Ugoh</h2>
            <p className="mt-4 text-sm leading-6 text-muted">
              Confirm official social channels, Stephen Ugoh Foundation archives, editorial standards,
              and direct contact details before acting on attributed statements.
            </p>
            <Link href="/about" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand">
              View verification page <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="mt-8">
            <div className="border-b-2 border-foreground pb-3">
              <h2 className="editorial-title text-2xl font-black">Trending now</h2>
            </div>
            <ol className="divide-y">
              {articles.slice(0, 5).map((article, index) => (
                <li key={article.id} className="grid grid-cols-[34px_1fr] gap-3 py-5">
                  <span className="editorial-title text-3xl font-bold text-brand/45">0{index + 1}</span>
                  <Link href={`/news/${article.slug}`} className="editorial-title text-lg font-bold leading-tight hover:text-brand">
                    {article.title}
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-6">
        <div className="flex items-end justify-between border-b-2 border-foreground pb-3">
          <h2 className="editorial-title text-3xl font-black">Explore the newsroom</h2>
          <ShieldCheck className="size-6 text-brand" />
        </div>
        <div className="grid gap-px bg-border md:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/category/${category.slug}`}
              className="group bg-surface p-6 hover:bg-foreground hover:text-background"
            >
              <span className="block h-1 w-8" style={{ background: category.color }} />
              <h3 className="editorial-title mt-5 text-2xl font-bold">{category.name}</h3>
              <p className="mt-3 text-sm text-muted group-hover:text-background/70">Latest reporting, analysis, and essential context.</p>
            </Link>
          ))}
        </div>
        <AdSlot ad={serializeAd(sponsored)} />
      </section>

      <NewsletterSignup />
    </main>
  );
}
