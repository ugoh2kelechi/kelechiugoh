import { NextRequest } from "next/server";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/security";

export async function GET() {
  try {
    await requireAdmin();
    const settings = await db.siteSetting.findMany();
    return Response.json({ settings: Object.fromEntries(settings.map((setting) => [setting.key, setting.value])) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin(UserRole.SUPER_ADMIN);
    const body = z.record(z.string(), z.unknown()).parse(await request.json());
    await db.$transaction(
      Object.entries(body).map(([key, value]) =>
        db.siteSetting.upsert({
          where: { key },
          update: { value: value as never, updatedBy: session.user.id },
          create: { key, value: value as never, updatedBy: session.user.id },
        }),
      ),
    );
    return Response.json({ saved: true });
  } catch (error) {
    return errorResponse(error);
  }
}
