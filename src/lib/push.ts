import * as webpush from "web-push";
import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/utils";

export async function notifyArticlePublished(articleId: string) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return { skipped: "VAPID_NOT_CONFIGURED" as const };

  const article = await db.article.findUniqueOrThrow({
    where: { id: articleId },
    select: { title: true, slug: true, excerpt: true, featuredImageUrl: true },
  });
  webpush.setVapidDetails(subject, publicKey, privateKey);
  const subscriptions = await db.pushSubscription.findMany({ where: { enabled: true } });
  const payload = JSON.stringify({
    title: "KelechiUgoh.com",
    body: article.title,
    icon: "/brand/mark.svg",
    image: article.featuredImageUrl,
    url: absoluteUrl(`/news/${article.slug}`),
  });
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          payload,
        );
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await db.pushSubscription.update({ where: { id: subscription.id }, data: { enabled: false } });
          return;
        }
        throw error;
      }
    }),
  );
  return { sent: subscriptions.length };
}
