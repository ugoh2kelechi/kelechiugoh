import { NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/security";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    await requireAdmin(UserRole.SUPER_ADMIN);
    const { id } = await params;
    const body = z.object({ role: z.enum(UserRole), name: z.string().min(2).max(120).optional() }).parse(await request.json());
    const user = await db.user.update({ where: { id }, data: body, select: { id: true, name: true, email: true, role: true } });
    return Response.json({ user });
  } catch (error) {
    return errorResponse(error);
  }
}
