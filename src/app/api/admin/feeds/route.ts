import { NextRequest } from "next/server";
import { FeedType, UserRole } from "@prisma/client";
import { z } from "zod";
import { errorResponse, requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { runIngestion } from "@/lib/ingestion";
import { assertSameOrigin } from "@/lib/security";

const feedSchema = z.object({
  name: z.string().min(2).max(120),
  url: z.url(),
  type: z.enum(FeedType).default(FeedType.RSS),
  region: z.string().min(2).max(60),
  credibilityScore: z.number().int().min(0).max(100).default(70),
  categoryId: z.string().optional().nullable(),
  enabled: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireAdmin();
    const feeds = await db.feed.findMany({ include: { category: true, runs: { orderBy: { startedAt: "desc" }, take: 3 } }, orderBy: { name: "asc" } });
    return Response.json({ feeds });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const session = await requireAdmin(UserRole.SENIOR_EDITOR);
    const body = feedSchema.extend({ runNow: z.boolean().default(false) }).parse(await request.json());
    const { runNow, ...input } = body;
    const feed = await db.feed.create({ data: input });
    if (runNow) await runIngestion(feed.id, session.user.id);
    return Response.json({ feed }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
