import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, BadgeCheck, Clock, ExternalLink, Share2 } from "lucide-react";
import { format } from "date-fns";
import { AdSlot } from "@/components/ad-slot";
import { ArticleCard } from "@/components/article-card";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { ReadingProgress } from "@/components/reading-progress";
import { ShareBar } from "@/components/share-bar";
import { ArticleEngagement } from "@/components/article-engagement";
import { getAdForPlacement } from "@/lib/ads";
import { getArticle, getEditorialFeed } from "@/lib/editorial";
import { splitBodyParagraphs } from "@/lib/html";
import { articleMetadata, newsArticleJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  return article ? articleMetadata(article as never) : { title: "Article not found" };
}

function serializeAd(zone: Awaited<ReturnType<typeof getAdForPlacement>>) {
  return zone ? { ...zone, advertisement: zone.advertisements[0] ?? null } : null;
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();
  const [related, sidebarAd, inArticle3, inArticle7] = await Promise.all([
    getEditorialFeed({ categorySlug: article.category.slug, limit: 5 }),
    getAdForPlacement("SIDEBAR", article.category.id),
    getAdForPlacement("IN_ARTICLE_3", article.category.id),
    getAdForPlacement("IN_ARTICLE_7", article.category.id),
  ]);
  const bodyParts = splitBodyParagraphs(article.bodyHtml);
  const paragraphCount = bodyParts.filter((part) => part.startsWith("<p")).length;
  const numberedParts = bodyParts.map((part, index) => ({
    part,
    paragraph: bodyParts
      .slice(0, index + 1)
      .filter((candidate) => candidate.startsWith("<p"))
      .length,
  }));

  return (
    <>
      <ReadingProgress />
      <ArticleEngagement articleId={article.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(newsArticleJsonLd(article as never)).replace(/</g, "\\u003c") }} />
      <main>
        <header className="mx-auto max-w-[1180px] px-4 py-10 text-center sm:px-6 lg:py-16">
          <Link href={`/category/${article.category.slug}`} className="text-xs font-black uppercase tracking-[0.18em] text-brand">
            {article.category.name}
          </Link>
          <h1 className="editorial-title mx-auto mt-5 max-w-5xl text-4xl font-black leading-[1.02] sm:text-6xl lg:text-7xl">
            {article.title}
          </h1>
          {article.dek && <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-muted sm:text-xl">{article.dek}</p>}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs font-semibold text-muted">
            <span className="flex items-center gap-1.5 text-foreground"><BadgeCheck className="size-4 text-blue-600" />{article.bylineLabel}</span>
            <span>·</span>
            <span>{article.publishedAt ? format(new Date(article.publishedAt), "d MMMM yyyy, HH:mm") : ""}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1"><Clock className="size-3.5" />{article.readTimeMinutes} min read</span>
          </div>
        </header>

        <figure className="mx-auto max-w-[1440px] px-4 sm:px-6">
          <div className="relative aspect-[16/9] overflow-hidden bg-slate-200">
            <Image
              src={article.featuredImageUrl}
              alt={article.featuredImageAlt ?? article.title}
              fill
              priority
              unoptimized={article.featuredImageUrl.startsWith("http")}
              className="object-cover"
            />
          </div>
          {article.imageCredit && <figcaption className="mt-2 text-right text-[11px] text-muted">Image: {article.imageCredit}</figcaption>}
        </figure>

        <div className="mx-auto grid max-w-[1180px] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[56px_minmax(0,720px)_300px] lg:justify-center">
          <ShareBar title={article.title} />
          <article className="min-w-0">
            {article.aiGenerated && (
              <p className="mb-8 border-l-4 border-accent bg-surface px-4 py-3 text-sm text-muted">
                This article was synthesized with editorial AI assistance from the cited sources and
                was approved by a human editor before publication.
              </p>
            )}
            <div className="article-body">
              {numberedParts.map(({ part, paragraph }, index) => {
                const isParagraph = part.startsWith("<p");
                return (
                  <div key={index}>
                    <div dangerouslySetInnerHTML={{ __html: part }} />
                    {isParagraph && paragraph === 3 && <AdSlot ad={serializeAd(inArticle3)} articleId={article.id} />}
                    {isParagraph && paragraph === 7 && paragraphCount >= 7 && <AdSlot ad={serializeAd(inArticle7)} articleId={article.id} />}
                  </div>
                );
              })}
            </div>
            {article.kkuTakeaway && (
              <section className="my-12 border-y-4 border-brand bg-surface p-7">
                <p className="text-xs font-black uppercase tracking-[0.2em] text-brand">KKU Takeaway · Why this matters</p>
                <p className="editorial-title mt-3 text-2xl font-bold leading-snug">{article.kkuTakeaway}</p>
              </section>
            )}
            {article.sources && article.sources.length > 0 && (
              <section
                id="original-sources"
                className="my-12 border bg-surface p-6 sm:p-7"
                aria-labelledby="original-sources-title"
              >
                <div className="flex items-center gap-3">
                  <ExternalLink className="size-5 text-brand" />
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-brand">
                      Source transparency
                    </p>
                    <h2 id="original-sources-title" className="editorial-title text-2xl font-bold">
                      Original news sources
                    </h2>
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-muted">
                  Kelechi K. Ugoh’s editorial team reviewed these original reports when
                  preparing this briefing. Open them to verify the primary context.
                </p>
                <ol className="mt-5 divide-y border-y">
                  {article.sources.map((source, index) => (
                    <li key={source.id ?? `${source.url}-${index}`} className="py-4">
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="group grid grid-cols-[28px_1fr_auto] items-start gap-3"
                      >
                        <span className="font-mono text-sm font-bold text-brand/60">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span>
                          <span className="block text-[10px] font-black uppercase tracking-[0.16em] text-brand">
                            {source.publisher}
                          </span>
                          <span className="editorial-title mt-1 block text-lg font-bold leading-tight group-hover:text-brand">
                            {source.title}
                          </span>
                          {source.excerpt && (
                            <span className="mt-2 line-clamp-2 block text-sm text-muted">
                              {source.excerpt}
                            </span>
                          )}
                        </span>
                        <ExternalLink className="mt-1 size-4 shrink-0 text-muted group-hover:text-brand" />
                      </a>
                    </li>
                  ))}
                </ol>
              </section>
            )}
            <div className="mt-10 flex flex-wrap items-center gap-4 border-y py-5">
              <p className="flex-1 text-sm font-semibold">{article.bylineLabel}</p>
              <span className="text-xs text-muted">Share this briefing</span>
              <Share2 className="size-4 text-brand" />
            </div>
          </article>
          <aside className="hidden lg:block">
            <div className="sticky top-32">
              <AdSlot ad={serializeAd(sidebarAd)} articleId={article.id} />
              <section className="border-t-4 border-brand bg-surface p-6">
                <h2 className="editorial-title text-2xl font-bold">Read next</h2>
                <div className="mt-4 divide-y">
                  {related.filter((item) => item.id !== article.id).slice(0, 3).map((item) => (
                    <Link key={item.id} href={`/news/${item.slug}`} className="block py-4">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-brand">{item.category.name}</span>
                      <h3 className="editorial-title mt-1 font-bold leading-tight hover:text-brand">{item.title}</h3>
                    </Link>
                  ))}
                </div>
              </section>
            </div>
          </aside>
        </div>

        <section className="mx-auto max-w-[1440px] border-t px-4 py-14 sm:px-6">
          <div className="flex items-center justify-between border-b-2 border-foreground pb-3">
            <h2 className="editorial-title text-3xl font-black">More from the newsroom</h2>
            <Link href={`/category/${article.category.slug}`} className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand">View section <ArrowRight className="size-4" /></Link>
          </div>
          <div className="grid gap-10 pt-8 md:grid-cols-3">
            {related.filter((item) => item.id !== article.id).slice(0, 3).map((item) => <ArticleCard key={item.id} article={item} />)}
          </div>
        </section>
        <NewsletterSignup />
      </main>
    </>
  );
}
