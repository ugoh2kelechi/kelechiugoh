import { NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { publishArticle } from "@/lib/articles";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { assertSameOrigin } from "@/lib/security";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin(UserRole.SENIOR_EDITOR);
    const { id } = await params;
    const body = z.object({ scheduledFor: z.string().datetime().optional() }).parse(await request.json());
    const article = await publishArticle(
      id,
      session.user.id,
      body.scheduledFor ? new Date(body.scheduledFor) : undefined,
    );
    return Response.json({ article });
  } catch (error) {
    return errorResponse(error);
  }
}
