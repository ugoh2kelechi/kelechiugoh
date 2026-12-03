import { NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { errorResponse } from "@/lib/authz";
import { db } from "@/lib/db";
import { assertSameOrigin, consumeRateLimit } from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    await consumeRateLimit(request, "analytics-view", 90, 60);
    const { articleId, progress } = z.object({
      articleId: z.string(),
      progress: z.number().int().min(0).max(100).default(0),
    }).parse(await request.json());
    const raw = `${request.headers.get("user-agent") ?? ""}:${request.headers.get("x-forwarded-for") ?? "local"}:${new Date().toISOString().slice(0, 10)}`;
    const sessionHash = createHash("sha256").update(raw).digest("hex");
    await db.$transaction([
      db.viewEvent.create({
        data: {
          articleId,
          progress,
          sessionHash,
          referrer: request.headers.get("referer")?.slice(0, 500),
        },
      }),
      db.articleMetric.upsert({
        where: { articleId },
        create: { articleId, viewCount: 1, uniqueViewCount: 1 },
        update: { viewCount: { increment: 1 } },
      }),
    ]);
    return Response.json({ tracked: true }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
