import { GoogleAuth } from "google-auth-library";
import { ArticleStatus } from "@prisma/client";
import { publishArticle } from "@/lib/articles";
import { db } from "@/lib/db";
import { runIngestion } from "@/lib/ingestion";
import { requireSecret } from "@/lib/env";

export async function dispatchIngestionRun() {
  const feeds = await db.feed.findMany({ where: { enabled: true }, select: { id: true } });
  const queue = process.env.GCP_TASKS_QUEUE;
  if (!queue) {
    await runIngestion();
    return { strategy: "direct", jobs: feeds.length };
  }

  const project = requireSecret("GCP_PROJECT_ID");
  const location = process.env.GCP_TASKS_LOCATION ?? "us-east1";
  const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/cloud-platform"] });
  const client = await auth.getClient();
  const accessToken = await client.getAccessToken();
  if (!accessToken.token) throw new Error("Could not acquire an access token for Cloud Tasks");
  const parent = `projects/${project}/locations/${location}/queues/${queue}`;
  const endpoint = new URL("/api/jobs/ingest", process.env.NEXT_PUBLIC_APP_URL).toString();
  await Promise.all(
    feeds.map(async (feed) => {
      const response = await fetch(`https://cloudtasks.googleapis.com/v2/${parent}/tasks`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${accessToken.token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          task: {
            httpRequest: {
              httpMethod: "POST",
              url: endpoint,
              headers: {
                "content-type": "application/json",
                authorization: `Bearer ${requireSecret("INGESTION_CRON_SECRET")}`,
              },
              body: Buffer.from(JSON.stringify({ feedId: feed.id })).toString("base64"),
            },
          },
        }),
      });
      if (!response.ok) {
        throw new Error(`Cloud Tasks dispatch failed with HTTP ${response.status}: ${await response.text()}`);
      }
    }),
  );
  return { strategy: "cloud-tasks", jobs: feeds.length };
}

export async function publishScheduledArticles() {
  const due = await db.article.findMany({
    where: { status: ArticleStatus.SCHEDULED, scheduledFor: { lte: new Date() } },
    select: { id: true, reviewerId: true },
  });
  for (const article of due) {
    if (article.reviewerId) await publishArticle(article.id, article.reviewerId);
  }
  return due.length;
}
