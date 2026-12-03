import { NextRequest } from "next/server";
import { AdFormat, UserRole } from "@prisma/client";
import { z } from "zod";
import { AuditAction } from "@prisma/client";
import { audit } from "@/lib/audit";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/security";

export async function GET() {
  try {
    await requireAdmin();
    const [zones, adsense] = await Promise.all([
      db.adZone.findMany({ include: { category: true, advertisements: true }, orderBy: { placement: "asc" } }),
      db.siteSetting.findUnique({ where: { key: "adsense.publisherId" } }),
    ]);
    return Response.json({ zones, adsensePublisherId: adsense?.value ?? null });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin(UserRole.SENIOR_EDITOR);
    const body = z.object({
      zoneId: z.string(),
      name: z.string().min(2).max(100),
      format: z.enum(AdFormat),
      creativeUrl: z.url().optional().nullable(),
      videoUrl: z.url().optional().nullable(),
      html: z.string().max(20_000).optional().nullable(),
      destinationUrl: z.url().optional().nullable(),
      altText: z.string().max(240).optional().nullable(),
      startsAt: z.string().datetime().optional().nullable(),
      endsAt: z.string().datetime().optional().nullable(),
      enabled: z.boolean().default(false),
    }).parse(await request.json());
    const ad = await db.advertisement.create({
      data: {
        ...body,
        startsAt: body.startsAt ? new Date(body.startsAt) : null,
        endsAt: body.endsAt ? new Date(body.endsAt) : null,
      },
    });
    await audit({ actorId: session.user.id, action: AuditAction.AD_CHANGE, entity: "Advertisement", entityId: ad.id, after: { name: ad.name, enabled: ad.enabled } });
    return Response.json({ ad }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
