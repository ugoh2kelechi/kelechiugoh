import { NextRequest } from "next/server";
import { requireSecret } from "@/lib/env";
import { errorResponse, AppError } from "@/lib/authz";
import { dispatchIngestionRun, publishScheduledArticles } from "@/lib/jobs";

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    if (!token || token !== requireSecret("INGESTION_CRON_SECRET")) {
      throw new AppError("Unauthorized scheduler request", 401, "UNAUTHENTICATED");
    }
    const [ingestion, scheduledPublished] = await Promise.all([
      dispatchIngestionRun(),
      publishScheduledArticles(),
    ]);
    return Response.json({ completed: true, ingestion, scheduledPublished, automaticAiPublication: false });
  } catch (error) {
    return errorResponse(error);
  }
}
