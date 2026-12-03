import { SocialPlatform, SocialPostStatus } from "@prisma/client";
import { absoluteUrl } from "@/lib/utils";
import { db } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";

export async function queueSocialPosts(articleId: string) {
  const article = await db.article.findUnique({ where: { id: articleId }, include: { category: true } });
  if (!article) throw new Error("Article not found");
  const connections = await db.socialConnection.findMany({ where: { enabled: true } });
  for (const connection of connections) {
    const text = formatSocialText(article.title, article.socialCaption, article.socialHashtags, connection.platform);
    const post = await db.socialPost.create({
      data: { articleId, connectionId: connection.id, text },
    });
    await publishSocialPost(post.id).catch(async (error) => {
      await db.socialPost.update({
        where: { id: post.id },
        data: {
          status: SocialPostStatus.FAILED,
          attempts: { increment: 1 },
          error: error instanceof Error ? error.message : "Unknown social publishing failure",
        },
      });
    });
  }
}

export async function publishSocialPost(postId: string) {
  const post = await db.socialPost.findUniqueOrThrow({
    where: { id: postId },
    include: { article: true, connection: true },
  });
  if (post.status === SocialPostStatus.PUBLISHED) return post;
  const accessToken = decryptSecret(post.connection.accessToken);
  const result = await adapterFor(post.connection.platform)(
    {
      accountId: post.connection.accountId,
      accessToken,
      refreshToken: post.connection.refreshToken
        ? decryptSecret(post.connection.refreshToken)
        : undefined,
      text: post.text,
      url: absoluteUrl(`/news/${post.article.slug}`),
      imageUrl: post.article.featuredImageUrl,
    },
  );
  return db.socialPost.update({
    where: { id: postId },
    data: {
      status: SocialPostStatus.PUBLISHED,
      remoteId: result.id,
      remoteUrl: result.url,
      publishedAt: new Date(),
      attempts: { increment: 1 },
      error: null,
    },
  });
}

function formatSocialText(title: string, custom: string | null, hashtags: string[], platform: SocialPlatform) {
  const limit = platform === SocialPlatform.X ? 250 : 1400;
  const url = " {{ARTICLE_URL}}";
  const tagText = hashtags.length ? `\n${hashtags.join(" ")}` : "";
  return `${custom ?? title}${url}${tagText}`.slice(0, limit);
}

type SocialPayload = {
  accountId: string;
  accessToken: string;
  refreshToken?: string;
  text: string;
  url: string;
  imageUrl: string;
};

function adapterFor(platform: SocialPlatform) {
  const adapters: Record<SocialPlatform, (payload: SocialPayload) => Promise<{ id?: string; url?: string }>> = {
    X: publishX,
    FACEBOOK: publishFacebook,
    INSTAGRAM: publishInstagram,
    LINKEDIN: publishLinkedIn,
    TELEGRAM: publishTelegram,
    WHATSAPP: publishWhatsApp,
  };
  return adapters[platform];
}

async function checkedJson(url: string, init: RequestInit) {
  const response = await fetch(url, init);
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`${response.status}: ${JSON.stringify(body)}`);
  return body;
}

async function publishX(payload: SocialPayload) {
  const body = await checkedJson("https://api.x.com/2/tweets", {
    method: "POST",
    headers: { authorization: `Bearer ${payload.accessToken}`, "content-type": "application/json" },
    body: JSON.stringify({ text: payload.text.replace("{{ARTICLE_URL}}", payload.url) }),
  });
  return { id: body.data?.id, url: body.data?.id ? `https://x.com/i/web/status/${body.data.id}` : undefined };
}

async function publishFacebook(payload: SocialPayload) {
  const body = await checkedJson(`https://graph.facebook.com/v23.0/${payload.accountId}/feed`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message: payload.text.replace("{{ARTICLE_URL}}", payload.url), link: payload.url, access_token: payload.accessToken }),
  });
  return { id: body.id, url: `https://facebook.com/${body.id}` };
}

async function publishInstagram(payload: SocialPayload) {
  const container = await checkedJson(`https://graph.facebook.com/v23.0/${payload.accountId}/media`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ image_url: payload.imageUrl, caption: payload.text.replace("{{ARTICLE_URL}}", payload.url), access_token: payload.accessToken }),
  });
  const publish = await checkedJson(`https://graph.facebook.com/v23.0/${payload.accountId}/media_publish`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ creation_id: container.id, access_token: payload.accessToken }),
  });
  return { id: publish.id };
}

async function publishLinkedIn(payload: SocialPayload) {
  const body = await checkedJson("https://api.linkedin.com/rest/posts", {
    method: "POST",
    headers: {
      authorization: `Bearer ${payload.accessToken}`,
      "content-type": "application/json",
      "LinkedIn-Version": "202511",
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: JSON.stringify({
      author: `urn:li:organization:${payload.accountId}`,
      commentary: payload.text.replace("{{ARTICLE_URL}}", payload.url),
      visibility: "PUBLIC",
      distribution: { feedDistribution: "MAIN_FEED" },
      content: { article: { source: payload.url, title: payload.text.split("\n")[0] } },
      lifecycleState: "PUBLISHED",
    }),
  });
  return { id: body.id, url: body.id ? `https://www.linkedin.com/feed/update/${body.id}` : undefined };
}

async function publishTelegram(payload: SocialPayload) {
  const body = await checkedJson(`https://api.telegram.org/bot${payload.accessToken}/sendPhoto`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: payload.accountId, photo: payload.imageUrl, caption: payload.text.replace("{{ARTICLE_URL}}", payload.url) }),
  });
  return { id: String(body.result?.message_id), url: undefined };
}

async function publishWhatsApp(payload: SocialPayload) {
  const body = await checkedJson(`https://graph.facebook.com/v23.0/${payload.accountId}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${payload.accessToken}`, "content-type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: payload.accountId,
      type: "text",
      text: { body: payload.text.replace("{{ARTICLE_URL}}", payload.url) },
    }),
  });
  return { id: body.messages?.[0]?.id };
}
