import { NextRequest } from "next/server";
import { z } from "zod";
import { AppError, errorResponse } from "@/lib/authz";
import { requireSecret } from "@/lib/env";
import { runIngestion } from "@/lib/ingestion";

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token || token !== requireSecret("INGESTION_CRON_SECRET")) {
      throw new AppError("Unauthorized ingestion worker request", 401, "UNAUTHENTICATED");
    }
    const { feedId } = z.object({ feedId: z.string() }).parse(await request.json());
    await runIngestion(feedId);
    return Response.json({ completed: true, feedId });
  } catch (error) {
    return errorResponse(error);
  }
}
