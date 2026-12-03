import { getEditorialFeed } from "@/lib/editorial";
import { absoluteUrl } from "@/lib/utils";

export async function GET() {
  const articles = await getEditorialFeed({ limit: 50 });
  const escape = (value: string) =>
    value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const items = articles
    .map(
      (article) => `
        <item>
          <title>${escape(article.title)}</title>
          <link>${absoluteUrl(`/news/${article.slug}`)}</link>
          <guid>${absoluteUrl(`/news/${article.slug}`)}</guid>
          <pubDate>${new Date(article.publishedAt ?? article.updatedAt).toUTCString()}</pubDate>
          <description>${escape(article.excerpt ?? article.dek ?? "")}</description>
        </item>`,
    )
    .join("");
  const body = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel>
      <title>KelechiUgoh.com</title>
      <link>${absoluteUrl()}</link>
      <description>Global Perspectives, Humanitarian Impact and Curated News.</description>
      <language>en</language>${items}
    </channel></rss>`;
  return new Response(body, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=900" } });
}
