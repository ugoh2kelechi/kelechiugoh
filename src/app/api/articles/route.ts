import { NextRequest } from "next/server";
import { ArticleStatus } from "@prisma/client";
import { requireAdmin, errorResponse } from "@/lib/authz";
import { articleInputSchema, createArticle } from "@/lib/articles";
import { assertSameOrigin } from "@/lib/security";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  try {
    const session = await requireAdmin();
    const status = searchParams.get("status") as ArticleStatus | null;
    const q = searchParams.get("q")?.trim();
    const articles = await db.article.findMany({
      where: {
        ...(status && Object.values(ArticleStatus).includes(status) ? { status } : {}),
        ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { bodyText: { contains: q, mode: "insensitive" } }] } : {}),
        ...(session.user.role === "CONTRIBUTOR" ? { authorId: session.user.id } : {}),
      },
      include: { category: true, author: { select: { id: true, name: true, email: true } }, sources: true, tags: { include: { tag: true } } },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });
    return Response.json({ articles });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin();
    const input = articleInputSchema.parse(await request.json());
    const article = await createArticle(input, session.user.id);
    return Response.json({ article }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
