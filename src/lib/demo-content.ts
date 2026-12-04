import type { ArticleOrigin, ArticleStatus } from "@prisma/client";

export type EditorialArticle = {
  id: string;
  title: string;
  slug: string;
  dek: string | null;
  excerpt: string | null;
  bodyHtml: string;
  bodyText: string;
  featuredImageUrl: string;
  featuredImageAlt: string | null;
  featuredVideoUrl?: string | null;
  imageCredit?: string | null;
  kkuTakeaway?: string | null;
  bylineLabel: string;
  readTimeMinutes: number;
  publishedAt: Date | string | null;
  updatedAt: Date | string;
  origin: ArticleOrigin;
  status: ArticleStatus;
  isExclusive: boolean;
  aiGenerated: boolean;
  metaTitle?: string | null;
  metaDescription?: string | null;
  canonicalUrl?: string | null;
  ogImageUrl?: string | null;
  category: { id: string; name: string; slug: string; color: string };
  author: { name: string | null; image: string | null };
  tags: { tag: { name: string; slug: string } }[];
  sources?: {
    id?: string;
    title: string;
    url: string;
    publisher: string;
    publishedAt?: Date | string | null;
    excerpt?: string | null;
  }[];
};

const publishedAt = new Date("2026-12-02T09:30:00.000Z");
const updatedAt = new Date("2026-12-02T11:30:00.000Z");

export const categories = [
  { id: "world", name: "World News", slug: "world", color: "#1b4965" },
  { id: "africa", name: "Nigeria & Africa", slug: "africa", color: "#0f766e" },
  { id: "politics", name: "Politics & Policy", slug: "politics", color: "#7c3aed" },
  { id: "humanitarian", name: "Humanitarian & KKU Initiatives", slug: "humanitarian", color: "#d92f3f" },
  { id: "business-tech", name: "Business & Tech", slug: "business-tech", color: "#0369a1" },
  { id: "sports-culture", name: "Sports & Culture", slug: "sports-culture", color: "#b45309" },
  { id: "opinion", name: "Opinion & Editorials", slug: "opinion", color: "#334155" },
];

export const demoArticles: EditorialArticle[] = [
  {
    id: "welcome-kku",
    title: "A new independent lens on the events shaping lives and communities",
    slug: "a-new-independent-lens",
    dek: "KelechiUgoh.com brings verified context, humanitarian perspective, and original analysis into one daily editorial experience.",
    excerpt: "The new official platform is designed to connect global news to the people, policies, and communities most affected.",
    bodyHtml: "<p>News moves quickly. Public understanding should not be forced to move at the same speed. KelechiUgoh.com is being built to make room for accuracy, context, and the human consequences behind the headline.</p><p>Our editorial mission is direct: verify first, explain clearly, and keep humanitarian impact at the centre of analysis. We will distinguish original reporting from curated briefs and always show the sources behind a synthesis.</p><p>This platform also creates a dedicated space for Kelechi K. Ugoh&apos;s original perspective, foundation updates, interviews, and calls to responsible action.</p>",
    bodyText: "News moves quickly. Public understanding should not be forced to move at the same speed. KelechiUgoh.com is being built to make room for accuracy, context, and the human consequences behind the headline.",
    featuredImageUrl: "/legacy-media/banner/kku-banner3.png",
    featuredImageAlt: "Kelechi K. Ugoh",
    imageCredit: "Kelechi Ugoh Media Archive",
    kkuTakeaway: "A well-informed public is better equipped to demand effective policy, support credible initiatives, and protect human dignity. This publication exists to strengthen that connection.",
    bylineLabel: "Original Editorial by Kelechi Ugoh",
    readTimeMinutes: 4,
    publishedAt,
    updatedAt,
    origin: "ORIGINAL",
    status: "PUBLISHED",
    isExclusive: true,
    aiGenerated: false,
    category: categories[6],
    author: { name: "Kelechi K. Ugoh", image: null },
    tags: [{ tag: { name: "Editorial", slug: "editorial" } }],
  },
  {
    id: "community-led",
    title: "Why community-led aid remains essential in a changing world",
    slug: "why-community-led-aid-remains-essential",
    dek: "The strongest humanitarian responses begin with local knowledge, accountable systems, and long-term partnership.",
    excerpt: "A practical briefing on why local leadership creates more resilient and trusted humanitarian outcomes.",
    bodyHtml: "<p>Humanitarian responses are strongest when local people have genuine authority over priorities and delivery. Their knowledge reduces blind spots, improves trust, and makes systems more resilient.</p><p>Accountability must remain measurable. Funding, decisions, and outcomes should be visible to the communities they are intended to serve.</p><p>Partnership is not a substitute for leadership. It works when institutions listen, transfer capability, and stay long enough to support durable results.</p>",
    bodyText: "Humanitarian responses are strongest when local people have genuine authority over priorities and delivery.",
    featuredImageUrl: "/legacy-media/about/vl-about-thumb-3.1.png",
    featuredImageAlt: "Community humanitarian engagement",
    imageCredit: "Kelechi Ugoh Media Archive",
    kkuTakeaway: "Sustainable impact follows local ownership. The test of a good intervention is whether people retain capacity, dignity, and decision-making power after the programme leaves.",
    bylineLabel: "Curated & Reviewed by Kelechi Ugoh",
    readTimeMinutes: 5,
    publishedAt: new Date("2026-12-01T12:00:00Z"),
    updatedAt,
    origin: "CURATED",
    status: "PUBLISHED",
    isExclusive: false,
    aiGenerated: false,
    category: categories[3],
    author: { name: "Kelechi K. Ugoh", image: null },
    tags: [{ tag: { name: "Humanitarian", slug: "humanitarian" } }],
  },
  {
    id: "policy-trust",
    title: "Public trust is a policy outcome, not a communications strategy",
    slug: "public-trust-policy-outcome",
    dek: "Institutions earn credibility through consistent delivery, transparent choices, and consequences for failure.",
    excerpt: "An editorial analysis of the practical decisions that rebuild confidence in public institutions.",
    bodyHtml: "<p>Trust is not produced by a better slogan. It grows when policy decisions are understandable, institutions keep promises, and citizens can see how performance is evaluated.</p><p>Communications can improve access to information, but it cannot repair persistent gaps in delivery. Transparent reporting and credible remedies matter more than message volume.</p>",
    bodyText: "Trust is not produced by a better slogan.",
    featuredImageUrl: "/legacy-media/about/vl-about-thumb-3.2.png",
    featuredImageAlt: "Kelechi Ugoh at a public policy engagement",
    imageCredit: "Kelechi Ugoh Media Archive",
    kkuTakeaway: "Make performance visible, make responsibility specific, and make correction normal. These habits turn public trust from a campaign theme into institutional practice.",
    bylineLabel: "Original Editorial by Kelechi Ugoh",
    readTimeMinutes: 3,
    publishedAt: new Date("2026-11-30T08:00:00Z"),
    updatedAt,
    origin: "ORIGINAL",
    status: "PUBLISHED",
    isExclusive: true,
    aiGenerated: false,
    category: categories[2],
    author: { name: "Kelechi K. Ugoh", image: null },
    tags: [{ tag: { name: "Governance", slug: "governance" } }],
  },
  {
    id: "digital-opportunity",
    title: "Digital opportunity must become practical access",
    slug: "digital-opportunity-practical-access",
    dek: "Connectivity matters, but skills, affordability, device access, and trusted services determine whether people benefit.",
    excerpt: "A concise framework for measuring real digital inclusion across African communities.",
    bodyHtml: "<p>The value of digital infrastructure should be measured by useful access, not coverage alone. Families need affordable devices, reliable service, and the skills to participate safely.</p><p>Governments and businesses should treat digital inclusion as a development system: infrastructure, literacy, consumer protection, and public services must improve together.</p>",
    bodyText: "The value of digital infrastructure should be measured by useful access, not coverage alone.",
    featuredImageUrl: "/legacy-media/blog/vl-blog-2.1.png",
    featuredImageAlt: "Digital opportunity and technology",
    kkuTakeaway: "Count participation and outcomes, not only infrastructure. Inclusion is real when technology improves livelihoods, access, and agency.",
    bylineLabel: "Curated & Reviewed by Kelechi Ugoh",
    readTimeMinutes: 4,
    publishedAt: new Date("2026-11-29T10:00:00Z"),
    updatedAt,
    origin: "CURATED",
    status: "PUBLISHED",
    isExclusive: false,
    aiGenerated: false,
    category: categories[4],
    author: { name: "Kelechi K. Ugoh", image: null },
    tags: [{ tag: { name: "Technology", slug: "technology" } }],
  },
];
