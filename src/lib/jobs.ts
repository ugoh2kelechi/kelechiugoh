import { CloudTasksClient } from "@google-cloud/tasks";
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
  const client = new CloudTasksClient({ projectId: project });
  const parent = client.queuePath(project, location, queue);
  const endpoint = new URL("/api/jobs/ingest", process.env.NEXT_PUBLIC_APP_URL).toString();
  await Promise.all(
    feeds.map((feed) =>
      client.createTask({
        parent,
        task: {
          httpRequest: {
            httpMethod: "POST" as const,
            url: endpoint,
            headers: {
              "content-type": "application/json",
              authorization: `Bearer ${requireSecret("INGESTION_CRON_SECRET")}`,
            },
            body: Buffer.from(JSON.stringify({ feedId: feed.id })).toString("base64"),
          },
        },
      }),
    ),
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
