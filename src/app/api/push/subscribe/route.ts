import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/authz";
import { db } from "@/lib/db";
import { assertSameOrigin, consumeRateLimit } from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    await consumeRateLimit(request, "push-subscribe", 20, 3600);
    const body = z.object({
      endpoint: z.url(),
      expirationTime: z.number().nullable().optional(),
      keys: z.object({ p256dh: z.string().min(10), auth: z.string().min(10) }),
    }).parse(await request.json());
    await db.pushSubscription.upsert({
      where: { endpoint: body.endpoint },
      update: { p256dh: body.keys.p256dh, auth: body.keys.auth, expirationTime: body.expirationTime ? BigInt(body.expirationTime) : null, enabled: true },
      create: { endpoint: body.endpoint, p256dh: body.keys.p256dh, auth: body.keys.auth, expirationTime: body.expirationTime ? BigInt(body.expirationTime) : null },
    });
    return Response.json({ subscribed: true }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
