import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { sanitizeArticleHtml } from "@/lib/html";
import { requireCredential } from "@/lib/credentials";
import { db } from "@/lib/db";

const editorialSchema = z.object({
  title: z.string().min(12).max(240),
  dek: z.string().min(20).max(500),
  excerpt: z.string().min(20).max(350),
  bodyHtml: z.string().min(200),
  kkuTakeaway: z.string().min(30).max(2_000),
  metaTitle: z.string().min(10).max(70),
  metaDescription: z.string().min(40).max(170),
  tags: z.array(z.string().min(1).max(40)).max(12),
});

export type EditorialSource = {
  title: string;
  url: string;
  publisher: string;
  publishedAt?: Date | string | null;
  excerpt?: string | null;
};

export async function generateEditorialDraft(
  sources: EditorialSource[],
  toneInstructions?: string,
) {
  if (sources.length === 0) throw new Error("At least one verified source is required");
  const sourceBlock = sources
    .map(
      (source, index) =>
        `[SOURCE ${index + 1}]\nPublisher: ${source.publisher}\nTitle: ${source.title}\nURL: ${source.url}\nPublished: ${source.publishedAt ?? "unknown"}\nSummary: ${source.excerpt ?? ""}`,
    )
    .join("\n\n");

  const instructions = `You are the executive news editor for Kelechi K. Ugoh's official publication. Synthesize ONLY claims supported by the provided sources into a balanced, original executive briefing. Never invent quotes, facts, people, locations, statistics, or certainty.

Tone: ${toneInstructions ?? "insightful, authoritative, empathetic, measured, accessible, and useful to a public-interest audience across Nigeria, Africa, and the wider world."}

Requirements:
- Write original prose rather than paraphrasing one source sentence-by-sentence.
- Explain what happened, why it matters, who is affected, and what remains uncertain.
- Use semantic HTML with <p>, <h2>, <blockquote>, and <ul> when useful.
- Include no calls to trade, no defamatory speculation, and no unsupported causal claims.
- Include a concise KKU Takeaway that explains why the development matters.
- Generate SEO fields, tags, and an editor-ready article.
- Return JSON only with: title, dek, excerpt, bodyHtml, kkuTakeaway, metaTitle, metaDescription, tags.
- The result remains DRAFT and requires human approval; never imply publication approval.`;

  const providerSetting = await db.siteSetting.findUnique({
    where: { key: "ai.provider" },
  });
  const provider =
    typeof providerSetting?.value === "string"
      ? providerSetting.value
      : process.env.AI_PROVIDER ?? "openai";
  const raw =
    provider === "anthropic"
      ? await generateWithAnthropic(`${instructions}\n\n${sourceBlock}`)
      : await generateWithOpenAI(`${instructions}\n\n${sourceBlock}`);
  const parsed = editorialSchema.parse(JSON.parse(extractJson(raw)));
  return { ...parsed, bodyHtml: sanitizeArticleHtml(parsed.bodyHtml) };
}

async function generateWithOpenAI(prompt: string) {
  const openai = new OpenAI({ apiKey: await requireCredential("OPENAI_API_KEY") });
  const response = await openai.chat.completions.create({
    model: "gpt-5-mini",
    temperature: 0.35,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: "Return valid JSON only." },
      { role: "user", content: prompt },
    ],
  });
  const result = response.choices[0]?.message.content;
  if (!result) throw new Error("OpenAI returned an empty editorial draft");
  return result;
}

async function generateWithAnthropic(prompt: string) {
  const client = new Anthropic({
    apiKey: await requireCredential("ANTHROPIC_API_KEY"),
  });
  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 5000,
    system: "Return valid JSON only.",
    messages: [{ role: "user", content: prompt }],
  });
  const block = response.content.find((item) => item.type === "text");
  if (!block || block.type !== "text") throw new Error("Anthropic returned an empty editorial draft");
  return block.text;
}

function extractJson(value: string) {
  const fenced = value.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced?.[1]?.trim() ?? value.trim();
}
