import { NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { AppError } from "@/lib/authz";

export function assertSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    throw new AppError("Cross-site request rejected", 403, "CSRF_REJECTED");
  }
}

export async function consumeRateLimit(
  request: NextRequest,
  scope: string,
  limit = 20,
  windowSeconds = 60,
) {
  const raw = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anonymous";
  const key = createHash("sha256").update(`${scope}:${raw}`).digest("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + windowSeconds * 1000);

  return db.$transaction(async (tx) => {
    const current = await tx.rateLimitBucket.findUnique({ where: { key } });
    if (!current || current.expiresAt <= now) {
      return tx.rateLimitBucket.upsert({
        where: { key },
        create: { key, count: 1, expiresAt },
        update: { count: 1, expiresAt },
      });
    }
    if (current.count >= limit) {
      throw new AppError("Too many requests. Please try again shortly.", 429, "RATE_LIMITED");
    }
    return tx.rateLimitBucket.update({
      where: { key },
      data: { count: { increment: 1 } },
    });
  });
}
