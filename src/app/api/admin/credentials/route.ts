import { NextRequest } from "next/server";
import { AuditAction, Prisma, UserRole } from "@prisma/client";
import { z } from "zod";
import { audit } from "@/lib/audit";
import { errorResponse, requireAdmin } from "@/lib/authz";
import {
  credentialStatus,
  PROVIDER_CREDENTIALS,
  removeCredential,
  saveCredential,
  type ProviderCredentialName,
} from "@/lib/credentials";
import { db } from "@/lib/db";
import { assertSameOrigin } from "@/lib/security";

const credentialSchema = z.object({
  values: z
    .record(z.string(), z.string().trim().min(1).max(500))
    .refine(
      (values) =>
        Object.keys(values).every((name) =>
          PROVIDER_CREDENTIALS.includes(name as ProviderCredentialName),
        ),
      "One or more provider credential names are invalid",
    )
    .default({}),
  clear: z.array(z.enum(PROVIDER_CREDENTIALS)).default([]),
  aiProvider: z.enum(["openai", "anthropic"]).optional(),
  adsensePublisherId: z
    .string()
    .regex(/^ca-pub-\d+$/, "Use the ca-pub-... AdSense publisher ID")
    .or(z.literal(""))
    .optional(),
});

export async function GET() {
  try {
    await requireAdmin(UserRole.SUPER_ADMIN);
    return Response.json(await credentialStatus());
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin(UserRole.SUPER_ADMIN);
    const body = credentialSchema.parse(await request.json());
    const operations: Prisma.PrismaPromise<unknown>[] = [];

    for (const [name, value] of Object.entries(body.values)) {
      operations.push(
        saveCredential(
          name as ProviderCredentialName,
          value,
          session.user.id,
        ),
      );
    }
    for (const name of body.clear) {
      operations.push(removeCredential(name));
    }
    if (body.aiProvider) {
      operations.push(
        db.siteSetting.upsert({
          where: { key: "ai.provider" },
          update: { value: body.aiProvider, updatedBy: session.user.id },
          create: {
            key: "ai.provider",
            value: body.aiProvider,
            updatedBy: session.user.id,
          },
        }),
      );
    }
    if (body.adsensePublisherId !== undefined) {
      if (body.adsensePublisherId) {
        operations.push(
          db.siteSetting.upsert({
            where: { key: "adsense.publisherId" },
            update: {
              value: body.adsensePublisherId,
              updatedBy: session.user.id,
            },
            create: {
              key: "adsense.publisherId",
              value: body.adsensePublisherId,
              updatedBy: session.user.id,
            },
          }),
        );
      } else {
        operations.push(
          db.siteSetting.deleteMany({
            where: { key: "adsense.publisherId" },
          }),
        );
      }
    }

    await db.$transaction(operations);
    await audit({
      actorId: session.user.id,
      action: AuditAction.UPDATE,
      entity: "ProviderCredentials",
      after: {
        saved: Object.keys(body.values),
        cleared: body.clear,
        aiProvider: body.aiProvider,
        adsensePublisherIdUpdated: body.adsensePublisherId !== undefined,
      },
    });
    return Response.json(await credentialStatus());
  } catch (error) {
    return errorResponse(error);
  }
}
