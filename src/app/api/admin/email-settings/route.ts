import { NextRequest } from "next/server";
import { Prisma, UserRole } from "@prisma/client";
import { z } from "zod";
import { AuditAction } from "@prisma/client";
import { audit } from "@/lib/audit";
import { AppError, errorResponse, requireAdmin } from "@/lib/authz";
import { encryptSecret } from "@/lib/crypto";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/security";

export async function GET() {
  try {
    await requireAdmin(UserRole.SUPER_ADMIN);
    const settings = await db.siteSetting.findMany({
      where: { key: { in: ["email.sendgridApiKey", "email.from"] } },
    });
    const from = settings.find((setting) => setting.key === "email.from")?.value;
    const hasApiKey = Boolean(
      settings.find((setting) => setting.key === "email.sendgridApiKey") ??
        process.env.SENDGRID_API_KEY,
    );
    return Response.json({
      provider: "sendgrid",
      hasApiKey,
      from: typeof from === "string" ? from : process.env.NEWSLETTER_FROM ?? "briefing@kelechiugoh.com",
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin(UserRole.SUPER_ADMIN);
    const body = z.object({
      apiKey: z.string().max(500).optional(),
      from: z.email(),
    }).parse(await request.json());
    const operations: Prisma.PrismaPromise<unknown>[] = [
      db.siteSetting.upsert({
        where: { key: "email.from" },
        update: { value: body.from, updatedBy: session.user.id },
        create: { key: "email.from", value: body.from, updatedBy: session.user.id },
      }),
    ];
    if (body.apiKey?.trim()) {
      operations.push(
        db.siteSetting.upsert({
          where: { key: "email.sendgridApiKey" },
          update: {
            value: { encrypted: encryptSecret(body.apiKey.trim()) },
            updatedBy: session.user.id,
          },
          create: {
            key: "email.sendgridApiKey",
            value: { encrypted: encryptSecret(body.apiKey.trim()) },
            updatedBy: session.user.id,
          },
        }),
      );
    }
    await db.$transaction(operations);
    await audit({
      actorId: session.user.id,
      action: AuditAction.UPDATE,
      entity: "EmailSettings",
      after: { provider: "sendgrid", from: body.from, apiKeyUpdated: Boolean(body.apiKey) },
    });
    return Response.json({ saved: true, apiKeyConfigured: Boolean(body.apiKey) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin(UserRole.SUPER_ADMIN);
    const existing = await db.siteSetting.findUnique({
      where: { key: "email.sendgridApiKey" },
    });
    if (!existing && !process.env.SENDGRID_API_KEY) {
      throw new AppError("No dashboard-managed SendGrid key is configured", 404, "NOT_FOUND");
    }
    if (existing) {
      await db.siteSetting.delete({ where: { key: "email.sendgridApiKey" } });
    }
    await audit({
      actorId: session.user.id,
      action: AuditAction.DELETE,
      entity: "EmailSettings",
      after: { provider: "sendgrid", apiKeyRemovedFromDatabase: Boolean(existing) },
    });
    return Response.json({ deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
