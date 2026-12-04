import Parser from "rss-parser";
import { FeedType, IngestionStatus } from "@prisma/client";
import { createHash } from "node:crypto";
import { createArticle } from "@/lib/articles";
import { generateEditorialDraft, type EditorialSource } from "@/lib/ai";
import { db } from "@/lib/db";
import { getCredential } from "@/lib/credentials";

type IncomingStory = EditorialSource & {
  canonicalKey: string;
};

export async function runIngestion(feedId?: string, initiatedById?: string) {
  const feeds = await db.feed.findMany({
    where: { enabled: true, ...(feedId ? { id: feedId } : {}) },
    include: { category: true },
  });
  if (feedId && feeds.length === 0) throw new Error("Feed not found or disabled");

  for (const feed of feeds) {
    const run = await db.ingestionRun.create({
      data: { feedId: feed.id, initiatedById, status: IngestionStatus.RUNNING },
    });
    let itemsFetched = 0;
    let itemsDrafted = 0;
    let itemsSkipped = 0;
    try {
      const stories = await ingestFeed(feed.url, feed.type, feed.name);
      itemsFetched = stories.length;
      const grouped = clusterStories(stories.filter((story) => !isLowCredibility(story)));
      const existingHashes = new Set(
        (
          await db.article.findMany({
            where: { contentHash: { in: grouped.map((group) => group.key) } },
            select: { contentHash: true },
          })
        )
          .map((item) => item.contentHash)
          .filter(Boolean),
      );

      for (const group of grouped) {
        if (existingHashes.has(group.key)) {
          itemsSkipped += 1;
          continue;
        }
        if (!group.sources[0]) continue;
        const toneSetting = await db.siteSetting.findUnique({
          where: { key: "ai.tone" },
          select: { value: true },
        });
        const draft = await generateEditorialDraft(
          group.sources,
          typeof toneSetting?.value === "string" ? toneSetting.value : undefined,
        );
        const defaultAuthor = await db.user.findFirst({
          where: { role: { in: ["SENIOR_EDITOR", "SUPER_ADMIN"] } },
          orderBy: { createdAt: "asc" },
        });
        if (!defaultAuthor) throw new Error("Create a senior editor or super admin before ingesting news");
        if (!feed.categoryId) {
          itemsSkipped += 1;
          continue;
        }

        await createArticle(
          {
            title: draft.title,
            dek: draft.dek,
            excerpt: draft.excerpt,
            bodyHtml: draft.bodyHtml,
            featuredImageUrl:
              "https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1600&q=85",
            featuredImageAlt: "News reporting and public-interest analysis",
            categoryId: feed.categoryId,
            origin: "AI_SYNTHESIZED",
            isExclusive: false,
            aiGenerated: true,
            aiDisclosure:
              "AI-assisted synthesis based on the cited sources. A human editor must verify all claims before publication.",
            kkuTakeaway: draft.kkuTakeaway,
            metaTitle: draft.metaTitle,
            metaDescription: draft.metaDescription,
            tags: draft.tags,
            sources: group.sources.map((source) => ({
              ...source,
              publishedAt: source.publishedAt ? new Date(source.publishedAt).toISOString() : undefined,
            })),
            socialAutoPost: true,
            socialHashtags: draft.tags.slice(0, 5).map((tag) => `#${tag.replace(/\W/g, "")}`),
          },
          defaultAuthor.id,
        ).then(async (article) => {
          await db.article.update({
            where: { id: article.id },
            data: { contentHash: group.key },
          });
        });
        itemsDrafted += 1;
      }

      await db.$transaction([
        db.ingestionRun.update({
          where: { id: run.id },
          data: {
            status: itemsSkipped ? IngestionStatus.PARTIAL : IngestionStatus.SUCCEEDED,
            itemsFetched,
            itemsDrafted,
            itemsSkipped,
            finishedAt: new Date(),
          },
        }),
        db.feed.update({
          where: { id: feed.id },
          data: { lastFetchedAt: new Date(), lastItemAt: new Date(), lastError: null },
        }),
      ]);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown ingestion failure";
      await db.$transaction([
        db.ingestionRun.update({
          where: { id: run.id },
          data: {
            status: IngestionStatus.FAILED,
            itemsFetched,
            itemsDrafted,
            itemsSkipped,
            error: message,
            finishedAt: new Date(),
          },
        }),
        db.feed.update({ where: { id: feed.id }, data: { lastFetchedAt: new Date(), lastError: message } }),
      ]);
    }
  }
}

async function ingestFeed(url: string, type: FeedType, publisher: string): Promise<IncomingStory[]> {
  if (type === "RSS") {
    const parser = new Parser({
      customFields: { item: ["media:content", "content:encoded"] },
      timeout: 15_000,
    });
    const feed = await parser.parseURL(url);
    return feed.items.slice(0, 30).flatMap((item) => {
      if (!item.link || !item.title) return [];
      return [{
        title: item.title,
        url: item.link,
        publisher: feed.title ?? publisher,
        publishedAt: item.isoDate ?? item.pubDate,
        excerpt: stripHtml(item.contentSnippet ?? item.content ?? ""),
        canonicalKey: canonicalKey(item.title, item.link),
      }];
    });
  }
  const endpoint = new URL(url);
  const newsApiKey =
    type === "NEWS_API" ? await getCredential("NEWS_API_KEY") : undefined;
  const gnewsApiKey =
    type === "GNEWS" ? await getCredential("GNEWS_API_KEY") : undefined;
  if (type === "NEWS_API" && newsApiKey) {
    endpoint.searchParams.set("apiKey", newsApiKey);
  }
  if (type === "GNEWS" && gnewsApiKey) {
    endpoint.searchParams.set("token", gnewsApiKey);
  }
  const response = await fetch(endpoint, { headers: { accept: "application/json" }, next: { revalidate: 0 } });
  if (!response.ok) throw new Error(`${type} request failed with HTTP ${response.status}`);
  const data = await response.json();
  const items = Array.isArray(data.articles) ? data.articles : [];
  return items.slice(0, 30).flatMap((item: Record<string, unknown>) => {
    const title = String(item.title ?? "");
    const link = String(item.url ?? "");
    if (!title || !link) return [];
    const source = item.source as Record<string, unknown> | undefined;
    return [{
      title,
      url: link,
      publisher: String(source?.name ?? publisher),
      publishedAt: String(item.publishedAt ?? ""),
      excerpt: stripHtml(String(item.description ?? "")),
      canonicalKey: canonicalKey(title, link),
    }];
  });
}

function clusterStories(stories: IncomingStory[]) {
  const clusters: { key: string; sources: EditorialSource[]; terms: Set<string> }[] = [];
  for (const story of stories) {
    const terms = tokens(story.title);
    const match = clusters.find((cluster) => similarity(cluster.terms, terms) >= 0.58);
    if (match) {
      match.sources.push(story);
    } else {
      clusters.push({
        key: createHash("sha256").update(story.canonicalKey).digest("hex"),
        sources: [story],
        terms,
      });
    }
  }
  return clusters;
}

function tokens(value: string) {
  return new Set(value.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((item) => item.length > 3));
}

function similarity(a: Set<string>, b: Set<string>) {
  const intersection = [...a].filter((item) => b.has(item)).length;
  return intersection / Math.max(a.size, b.size, 1);
}

function canonicalKey(title: string, url: string) {
  try {
    const parsed = new URL(url);
    return `${parsed.hostname}${parsed.pathname}:${title.toLowerCase().replace(/[^a-z0-9]+/g, " ")}`;
  } catch {
    return `${url}:${title}`;
  }
}

function isLowCredibility(story: IncomingStory) {
  return /you won't believe|shocking secret|miracle cure|click here|one weird trick/i.test(story.title);
}

function stripHtml(value: string) {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
