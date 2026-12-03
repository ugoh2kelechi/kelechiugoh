import { NextRequest } from "next/server";
import { SocialPlatform, UserRole } from "@prisma/client";
import { z } from "zod";
import { AuditAction } from "@prisma/client";
import { audit } from "@/lib/audit";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { encryptSecret } from "@/lib/crypto";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/security";

export async function GET() {
  try {
    await requireAdmin();
    const connections = await db.socialConnection.findMany({
      select: { id: true, platform: true, accountName: true, accountId: true, scopes: true, expiresAt: true, enabled: true, createdAt: true, _count: { select: { posts: true } } },
      orderBy: { platform: "asc" },
    });
    return Response.json({ connections });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin(UserRole.SUPER_ADMIN);
    const body = z.object({
      platform: z.enum(SocialPlatform),
      accountName: z.string().min(1).max(200),
      accountId: z.string().min(1).max(200),
      accessToken: z.string().min(1),
      refreshToken: z.string().optional(),
      scopes: z.array(z.string()).default([]),
      expiresAt: z.string().datetime().optional(),
    }).parse(await request.json());
    const connection = await db.socialConnection.upsert({
      where: { platform_accountId: { platform: body.platform, accountId: body.accountId } },
      update: {
        accountName: body.accountName,
        accessToken: encryptSecret(body.accessToken),
        refreshToken: body.refreshToken ? encryptSecret(body.refreshToken) : null,
        scopes: body.scopes,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      },
      create: {
        platform: body.platform,
        accountName: body.accountName,
        accountId: body.accountId,
        accessToken: encryptSecret(body.accessToken),
        refreshToken: body.refreshToken ? encryptSecret(body.refreshToken) : null,
        scopes: body.scopes,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      },
    });
    await audit({ actorId: session.user.id, action: AuditAction.CONNECT_SOCIAL, entity: "SocialConnection", entityId: connection.id, after: { platform: body.platform, accountName: body.accountName } });
    return Response.json({ connection: { id: connection.id, platform: connection.platform, accountName: connection.accountName } }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
