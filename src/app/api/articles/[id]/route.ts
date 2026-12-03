import { NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import { articleInputSchema, assertCanEdit, updateArticle } from "@/lib/articles";
import { AppError, errorResponse, requireAdmin } from "@/lib/authz";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/security";
import { AuditAction } from "@prisma/client";

type Context = { params: Promise<{ id: string }> };

export async function GET(_: NextRequest, { params }: Context) {
  try {
    await requireAdmin();
    const { id } = await params;
    const article = await db.article.findUnique({
      where: { id },
      include: { category: true, author: true, reviewer: true, sources: true, tags: { include: { tag: true } } },
    });
    if (!article) throw new AppError("Article not found", 404, "NOT_FOUND");
    return Response.json({ article });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest, { params }: Context) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin();
    const { id } = await params;
    const existing = await db.article.findUnique({ where: { id } });
    if (!existing) throw new AppError("Article not found", 404, "NOT_FOUND");
    assertCanEdit(session.user.id, session.user.role, existing);
    const input = articleInputSchema.parse(await request.json());
    return Response.json({ article: await updateArticle(id, input, session.user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin(UserRole.SENIOR_EDITOR);
    const { id } = await params;
    const article = await db.article.delete({ where: { id } });
    await audit({ actorId: session.user.id, action: AuditAction.DELETE, entity: "Article", entityId: id, before: { title: article.title, status: article.status } });
    return Response.json({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
