import { NextRequest } from "next/server";
import { Prisma, UserRole } from "@prisma/client";
import { z } from "zod";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/security";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request);
    await requireAdmin(UserRole.SENIOR_EDITOR);
    const { id } = await params;
    const body = z.object({
      enabled: z.boolean().optional(),
      adsenseSlot: z.string().max(80).optional().nullable(),
      adsensePublisherId: z.string().max(100).optional().nullable(),
    }).parse(await request.json());
    const zone = await db.adZone.update({
      where: { id },
      data: {
        ...(body.enabled !== undefined ? { enabled: body.enabled } : {}),
        ...(body.adsenseSlot !== undefined ? { adsenseSlot: body.adsenseSlot } : {}),
      },
    });
    if (body.adsensePublisherId !== undefined) {
      await db.siteSetting.upsert({
        where: { key: "adsense.publisherId" },
        update: { value: body.adsensePublisherId ?? Prisma.JsonNull },
        create: { key: "adsense.publisherId", value: body.adsensePublisherId ?? Prisma.JsonNull },
      });
    }
    return Response.json({ zone });
  } catch (error) {
    return errorResponse(error);
  }
}
