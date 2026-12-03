import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse } from "@/lib/authz";
import { db } from "@/lib/db";
import { assertSameOrigin, consumeRateLimit } from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    await consumeRateLimit(request, "ad-track", 300, 60);
    const body = z.object({
      type: z.enum(["impression", "click"]),
      zoneId: z.string(),
      advertisementId: z.string().optional(),
      articleId: z.string().optional(),
    }).parse(await request.json());
    await db.adMetric.create({
      data: {
        eventType: body.type,
        zoneId: body.zoneId,
        advertisementId: body.advertisementId,
        articleId: body.articleId,
      },
    });
    return Response.json({ tracked: true }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
