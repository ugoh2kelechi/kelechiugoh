import { NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/security";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    await requireAdmin(UserRole.SENIOR_EDITOR);
    const { id } = await params;
    const body = z.object({ enabled: z.boolean().optional(), credibilityScore: z.number().int().min(0).max(100).optional() }).parse(await request.json());
    return Response.json({ feed: await db.feed.update({ where: { id }, data: body }) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    await requireAdmin(UserRole.SUPER_ADMIN);
    const { id } = await params;
    await db.feed.delete({ where: { id } });
    return Response.json({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
