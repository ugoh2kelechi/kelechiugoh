import { NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import { hash } from "bcryptjs";
import { z } from "zod";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/security";

export async function GET() {
  try {
    const session = await requireAdmin();
    const users = await db.user.findMany({
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, email: true, role: true, twoFactorEnabled: true, createdAt: true },
    });
    return Response.json({ users: session.user.role === "SUPER_ADMIN" ? users : users.filter((user) => user.id === session.user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    await requireAdmin(UserRole.SUPER_ADMIN);
    const body = z.object({
      name: z.string().min(2).max(120),
      email: z.email().toLowerCase(),
      password: z.string().min(12).max(200),
      role: z.enum([UserRole.SENIOR_EDITOR, UserRole.CONTRIBUTOR]),
    }).parse(await request.json());
    const user = await db.user.create({
      data: { ...body, passwordHash: await hash(body.password, 12) },
      select: { id: true, name: true, email: true, role: true },
    });
    return Response.json({ user }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
