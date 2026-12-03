import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { EditorialArticle } from "@/lib/demo-content";
import { formatDistanceToNow } from "date-fns";

export function ArticleCard({
  article,
  featured = false,
}: {
  article: EditorialArticle;
  featured?: boolean;
}) {
  return (
    <article className={featured ? "group grid gap-6 lg:grid-cols-[1.65fr_1fr]" : "group"}>
      <Link
        href={`/news/${article.slug}`}
        className={`relative block overflow-hidden bg-slate-200 dark:bg-slate-800 ${featured ? "min-h-[330px] lg:min-h-[520px]" : "aspect-[16/10]"}`}
      >
        <Image
          src={article.featuredImageUrl}
          alt={article.featuredImageAlt ?? article.title}
          fill
          priority={featured}
          unoptimized={article.featuredImageUrl.startsWith("http")}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.025]"
          sizes={featured ? "(max-width: 1024px) 100vw, 65vw" : "(max-width: 768px) 100vw, 30vw"}
        />
      </Link>
      <div className={featured ? "flex flex-col justify-center py-2" : "pt-4"}>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/category/${article.category.slug}`}
            className="text-[11px] font-black uppercase tracking-[0.15em]"
            style={{ color: article.category.color }}
          >
            {article.category.name}
          </Link>
          {article.isExclusive && <Badge variant="outline">Original / Exclusive</Badge>}
        </div>
        <Link href={`/news/${article.slug}`}>
          <h2 className={`editorial-title mt-3 font-bold leading-[1.06] group-hover:text-brand ${featured ? "text-4xl sm:text-5xl lg:text-6xl" : "text-2xl"}`}>
            {article.title}
          </h2>
        </Link>
        <p className={`mt-4 leading-7 text-muted ${featured ? "text-base sm:text-lg" : "text-sm"}`}>
          {article.dek ?? article.excerpt}
        </p>
        <div className="mt-5 flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-muted">
          <span>{article.bylineLabel}</span>
          <span aria-hidden="true">·</span>
          <span>{article.readTimeMinutes} min read</span>
          <span aria-hidden="true">·</span>
          <span>
            {article.publishedAt
              ? formatDistanceToNow(new Date(article.publishedAt), { addSuffix: true })
              : "Unpublished"}
          </span>
        </div>
      </div>
    </article>
  );
}
