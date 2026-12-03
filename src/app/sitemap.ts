import type { MetadataRoute } from "next";
import { getCategories, getEditorialFeed } from "@/lib/editorial";
import { absoluteUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, categories] = await Promise.all([
    getEditorialFeed({ limit: 5000 }),
    getCategories(),
  ]);
  return [
    { url: absoluteUrl(), changeFrequency: "hourly", priority: 1 },
    ...categories.map((category) => ({
      url: absoluteUrl(`/category/${category.slug}`),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...articles.map((article) => ({
      url: absoluteUrl(`/news/${article.slug}`),
      lastModified: new Date(article.updatedAt),
      changeFrequency: "weekly" as const,
      priority: article.isExclusive ? 0.9 : 0.75,
    })),
    ...["/about", "/newsletter", "/editorial-standards", "/advertise", "/privacy", "/terms"].map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}
