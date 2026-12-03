import { randomBytes } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/authz";
import { db } from "@/lib/db";
import { assertSameOrigin, consumeRateLimit } from "@/lib/security";
import { sendNewsletterVerification } from "@/lib/newsletter";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    await consumeRateLimit(request, "newsletter", 8, 3600);
    const { email, name } = z.object({
      email: z.email().toLowerCase(),
      name: z.string().max(120).optional(),
    }).parse(await request.json());
    const verificationToken = randomBytes(24).toString("hex");
    const unsubscribeToken = randomBytes(24).toString("hex");
    await db.subscriber.upsert({
      where: { email },
      update: {
        name,
        status: "PENDING",
        verificationToken,
        unsubscribeToken,
        unsubscribedAt: null,
      },
      create: { email, name, status: "PENDING", verificationToken, unsubscribeToken, source: "website" },
    });
    await sendNewsletterVerification(email, verificationToken);
    return Response.json({ subscribed: true, requiresVerification: true }, { status: 202 });
  } catch (error) {
    return errorResponse(error);
  }
}
