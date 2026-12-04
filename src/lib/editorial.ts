import { ArticleStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { demoArticles, categories, type EditorialArticle } from "@/lib/demo-content";

function isPreviewData() {
  return process.env.NODE_ENV !== "production" && !process.env.DATABASE_URL;
}

export async function getEditorialFeed(options?: {
  limit?: number;
  categorySlug?: string;
  query?: string;
}): Promise<EditorialArticle[]> {
  const limit = options?.limit ?? 20;
  if (isPreviewData()) {
    return demoArticles
      .filter((article) => !options?.categorySlug || article.category.slug === options.categorySlug)
      .filter((article) => !options?.query || `${article.title} ${article.excerpt}`.toLowerCase().includes(options.query.toLowerCase()))
      .slice(0, limit);
  }
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required in production");

  const articles = await db.article.findMany({
    where: {
      status: ArticleStatus.PUBLISHED,
      publishedAt: { lte: new Date() },
      ...(options?.categorySlug ? { category: { slug: options.categorySlug } } : {}),
      ...(options?.query
        ? {
            OR: [
              { title: { contains: options.query, mode: "insensitive" } },
              { excerpt: { contains: options.query, mode: "insensitive" } },
              { bodyText: { contains: options.query, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { category: true, author: { select: { name: true, image: true } }, tags: { include: { tag: true } }, sources: true },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: limit,
  });
  return articles as EditorialArticle[];
}

export async function getArticle(slug: string): Promise<EditorialArticle | null> {
  if (isPreviewData()) return demoArticles.find((article) => article.slug === slug) ?? null;
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required in production");
  return db.article.findFirst({
    where: { slug, status: ArticleStatus.PUBLISHED },
    include: { category: true, author: { select: { name: true, image: true } }, tags: { include: { tag: true } }, sources: true },
  }) as Promise<EditorialArticle | null>;
}

export async function getCategories() {
  if (isPreviewData()) return categories;
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required in production");
  return db.category.findMany({
    select: { id: true, name: true, slug: true, color: true },
    orderBy: { sortOrder: "asc" },
  });
}
