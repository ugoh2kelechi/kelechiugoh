import {
  ArticleOrigin,
  ArticleStatus,
  AuditAction,
  Prisma,
  UserRole,
} from "@prisma/client";
import { createHash } from "node:crypto";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { sanitizeArticleHtml } from "@/lib/html";
import { queueSocialPosts } from "@/lib/social";
import { readingMinutes, slugify } from "@/lib/utils";
import { AppError } from "@/lib/authz";
import { notifyArticlePublished } from "@/lib/push";

export const articleInputSchema = z.object({
  title: z.string().trim().min(8).max(240),
  dek: z.string().trim().max(500).optional().nullable(),
  excerpt: z.string().trim().max(350).optional().nullable(),
  bodyHtml: z.string().min(40).max(500_000),
  bodyJson: z.record(z.string(), z.unknown()).optional().nullable(),
  featuredImageUrl: z.string().url(),
  featuredImageAlt: z.string().trim().max(240).optional().nullable(),
  featuredVideoUrl: z.string().url().optional().nullable(),
  imageCredit: z.string().trim().max(200).optional().nullable(),
  categoryId: z.string().min(1),
  origin: z.enum(ArticleOrigin).default(ArticleOrigin.ORIGINAL),
  isExclusive: z.boolean().default(false),
  aiGenerated: z.boolean().default(false),
  aiDisclosure: z.string().max(600).optional().nullable(),
  kkuTakeaway: z.string().max(2_000).optional().nullable(),
  bylineLabel: z.string().max(160).optional(),
  metaTitle: z.string().max(70).optional().nullable(),
  metaDescription: z.string().max(170).optional().nullable(),
  canonicalUrl: z.url().optional().nullable(),
  ogImageUrl: z.url().optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  sources: z
    .array(
      z.object({
        title: z.string().min(1).max(400),
        url: z.url(),
        publisher: z.string().min(1).max(200),
        publishedAt: z.string().datetime().optional().nullable(),
        excerpt: z.string().max(2_000).optional().nullable(),
        licenseNote: z.string().max(1_000).optional().nullable(),
      }),
    )
    .max(20)
    .default([]),
  socialAutoPost: z.boolean().default(true),
  socialCaption: z.string().max(2_000).optional().nullable(),
  socialHashtags: z.array(z.string().max(80)).max(12).default([]),
});

export type ArticleInput = z.infer<typeof articleInputSchema>;

function plainText(html: string) {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function contentHash(input: ArticleInput) {
  return createHash("sha256")
    .update(`${input.title}\n${input.bodyHtml}\n${input.featuredImageUrl}`)
    .digest("hex");
}

async function connectTags(tags: string[]) {
  return Promise.all(
    tags.map(async (name) => {
      const slug = slugify(name);
      return db.tag.upsert({
        where: { slug },
        create: { name, slug },
        update: {},
        select: { id: true },
      });
    }),
  );
}

export async function createArticle(input: ArticleInput, authorId: string) {
  const safeHtml = sanitizeArticleHtml(input.bodyHtml);
  const bodyText = plainText(safeHtml);
  const tags = await connectTags(input.tags);
  const status = input.aiGenerated ? ArticleStatus.PENDING_REVIEW : ArticleStatus.DRAFT;
  const origin = input.aiGenerated ? ArticleOrigin.AI_SYNTHESIZED : input.origin;

  const duplicate = await db.article.findFirst({
    where: { contentHash: contentHash(input) },
    select: { id: true, slug: true },
  });
  if (duplicate) throw new AppError("A matching story already exists", 409, "DUPLICATE_CONTENT");

  const baseSlug = slugify(input.title);
  const article = await db.article.create({
    data: {
      title: input.title,
      slug: `${baseSlug}-${Date.now().toString(36)}`,
      dek: input.dek,
      excerpt: input.excerpt ?? bodyText.slice(0, 320),
      bodyHtml: safeHtml,
      bodyText,
      bodyJson: input.bodyJson as Prisma.InputJsonValue | undefined,
      featuredImageUrl: input.featuredImageUrl,
      featuredImageAlt: input.featuredImageAlt,
      featuredVideoUrl: input.featuredVideoUrl,
      imageCredit: input.imageCredit,
      categoryId: input.categoryId,
      origin,
      isExclusive: !input.aiGenerated && input.isExclusive,
      aiGenerated: input.aiGenerated,
      aiDisclosure: input.aiGenerated
        ? input.aiDisclosure ?? "AI-assisted synthesis. Reviewed and approved by a human editor."
        : null,
      kkuTakeaway: input.kkuTakeaway,
      bylineLabel:
        input.bylineLabel ??
        (origin === ArticleOrigin.ORIGINAL
          ? "Original Editorial by Kelechi Ugoh"
          : "Curated & Reviewed by Kelechi Ugoh"),
      authorId,
      readTimeMinutes: readingMinutes(bodyText),
      contentHash: contentHash(input),
      status,
      metaTitle: input.metaTitle,
      metaDescription: input.metaDescription,
      canonicalUrl: input.canonicalUrl,
      ogImageUrl: input.ogImageUrl,
      socialAutoPost: input.socialAutoPost,
      socialCaption: input.socialCaption,
      socialHashtags: input.socialHashtags,
      tags: { create: tags.map((tag) => ({ tagId: tag.id })) },
      sources: { create: input.sources.map((source) => ({
        ...source,
        publishedAt: source.publishedAt ? new Date(source.publishedAt) : null,
      })) },
    },
    include: { category: true, sources: true, tags: { include: { tag: true } } },
  });
  await audit({ actorId: authorId, action: AuditAction.CREATE, entity: "Article", entityId: article.id, after: { title: article.title, status: article.status } });
  return article;
}

export async function updateArticle(articleId: string, input: ArticleInput, actorId: string) {
  const existing = await db.article.findUnique({ where: { id: articleId } });
  if (!existing) throw new AppError("Article not found", 404, "NOT_FOUND");
  if (existing.status === ArticleStatus.PUBLISHED) {
    throw new AppError("Published articles must be explicitly unpublished before structural editing", 409, "PUBLISHED_ARTICLE_LOCKED");
  }
  const safeHtml = sanitizeArticleHtml(input.bodyHtml);
  const bodyText = plainText(safeHtml);
  const tags = await connectTags(input.tags);
  const article = await db.article.update({
    where: { id: articleId },
    data: {
      title: input.title,
      dek: input.dek,
      excerpt: input.excerpt ?? bodyText.slice(0, 320),
      bodyHtml: safeHtml,
      bodyText,
      bodyJson: input.bodyJson as Prisma.InputJsonValue | undefined,
      featuredImageUrl: input.featuredImageUrl,
      featuredImageAlt: input.featuredImageAlt,
      featuredVideoUrl: input.featuredVideoUrl,
      imageCredit: input.imageCredit,
      categoryId: input.categoryId,
      isExclusive: !input.aiGenerated && input.isExclusive,
      kkuTakeaway: input.kkuTakeaway,
      readTimeMinutes: readingMinutes(bodyText),
      contentHash: contentHash(input),
      metaTitle: input.metaTitle,
      metaDescription: input.metaDescription,
      canonicalUrl: input.canonicalUrl,
      ogImageUrl: input.ogImageUrl,
      socialAutoPost: input.socialAutoPost,
      socialCaption: input.socialCaption,
      socialHashtags: input.socialHashtags,
      tags: { deleteMany: {}, create: tags.map((tag) => ({ tagId: tag.id })) },
      sources: {
        deleteMany: {},
        create: input.sources.map((source) => ({
          ...source,
          publishedAt: source.publishedAt ? new Date(source.publishedAt) : null,
        })),
      },
      status:
        existing.status === ArticleStatus.CHANGES_REQUESTED ? ArticleStatus.PENDING_REVIEW : existing.status,
    },
    include: { category: true, sources: true, tags: { include: { tag: true } } },
  });
  await audit({ actorId, action: AuditAction.UPDATE, entity: "Article", entityId: articleId, before: { title: existing.title, status: existing.status }, after: { title: article.title, status: article.status } });
  return article;
}

export async function publishArticle(articleId: string, reviewerId: string, scheduledFor?: Date) {
  const article = await db.article.findUnique({
    where: { id: articleId },
    include: { sources: true },
  });
  if (!article) throw new AppError("Article not found", 404, "NOT_FOUND");
  if (article.status === ArticleStatus.PUBLISHED) return article;
  if (article.aiGenerated && article.sources.length === 0) {
    throw new AppError(
      "AI-assisted articles require at least one original source link before publication",
      422,
      "SOURCES_REQUIRED",
    );
  }
  const now = new Date();
  const scheduled = scheduledFor && scheduledFor > now;
  const result = await db.article.update({
    where: { id: articleId },
    data: {
      status: scheduled ? ArticleStatus.SCHEDULED : ArticleStatus.PUBLISHED,
      reviewerId,
      approvedAt: now,
      scheduledFor: scheduled ? scheduledFor : null,
      publishedAt: scheduled ? null : now,
    },
  });
  await audit({
    actorId: reviewerId,
    action: scheduled ? AuditAction.APPROVE : AuditAction.PUBLISH,
    entity: "Article",
    entityId: articleId,
    before: { status: article.status },
    after: { status: result.status, scheduledFor },
  });
  if (!scheduled) {
    await notifyArticlePublished(result.id);
    if (result.socialAutoPost) await queueSocialPosts(result.id);
  }
  return result;
}

export function assertCanEdit(userId: string, role: UserRole, article: { authorId: string; status: ArticleStatus }) {
  if (role !== UserRole.CONTRIBUTOR) return;
  if (article.authorId !== userId) throw new AppError("Contributors can edit only their own articles", 403, "FORBIDDEN");
  if (article.status === ArticleStatus.PUBLISHED || article.status === ArticleStatus.SCHEDULED) {
    throw new AppError("Contributors cannot edit approved content", 403, "FORBIDDEN");
  }
}
