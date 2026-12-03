import { ArticleStatus, IngestionStatus, SocialPostStatus } from "@prisma/client";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";

export async function GET() {
  try {
    await requireAdmin();
    const [pending, published, subscribers, failedPosts, recentRuns, topArticles, adCounts] =
      await Promise.all([
        db.article.count({ where: { status: ArticleStatus.PENDING_REVIEW } }),
        db.article.count({ where: { status: ArticleStatus.PUBLISHED } }),
        db.subscriber.count({ where: { status: "VERIFIED", unsubscribedAt: null } }),
        db.socialPost.count({ where: { status: SocialPostStatus.FAILED } }),
        db.ingestionRun.findMany({ orderBy: { startedAt: "desc" }, take: 8, include: { feed: true } }),
        db.article.findMany({
          where: { status: ArticleStatus.PUBLISHED },
          orderBy: { metrics: { viewCount: "desc" } },
          take: 8,
          include: { category: true, metrics: true },
        }),
        db.adMetric.groupBy({ by: ["eventType"], _count: { _all: true } }),
      ]);
    const totalViews = topArticles.reduce((sum, article) => sum + Number(article.metrics?.viewCount ?? 0), 0);
    const clicks = Number(adCounts.find((item) => item.eventType === "click")?._count._all ?? 0);
    const impressions = Number(adCounts.find((item) => item.eventType === "impression")?._count._all ?? 0);
    return Response.json({
      totals: { pending, published, subscribers, failedPosts, totalViews },
      adCtr: impressions ? (clicks / impressions) * 100 : 0,
      recentRuns: recentRuns.map((run) => ({
        ...run,
        finishedAt: run.finishedAt?.toISOString() ?? null,
        startedAt: run.startedAt.toISOString(),
      })),
      topArticles: topArticles.map((article) => ({
        id: article.id,
        title: article.title,
        slug: article.slug,
        category: article.category,
        views: Number(article.metrics?.viewCount ?? 0),
        publishedAt: article.publishedAt,
      })),
      ingestionHealth: {
        failed: recentRuns.filter((run) => run.status === IngestionStatus.FAILED).length,
        sampled: recentRuns.length,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
