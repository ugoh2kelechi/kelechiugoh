import prismaPackage from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";

const { PrismaClient, UserRole } = prismaPackage;
const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString:
      process.env.DATABASE_URL ??
      "postgresql://unused:unused@127.0.0.1:5432/unused?schema=public",
  }),
});

const categories = [
  ["World News", "world", "International affairs and global context", "#1b4965"],
  ["Nigeria & Africa", "africa", "Reporting and analysis from Nigeria and Africa", "#0f766e"],
  ["Politics & Policy", "politics", "Governance, public policy, and institutions", "#7c3aed"],
  ["Humanitarian & KKU Initiatives", "humanitarian", "KKU initiatives and humanitarian impact", "#d92f3f"],
  ["Business & Tech", "business-tech", "Business, technology, and the digital economy", "#0369a1"],
  ["Sports & Culture", "sports-culture", "Sport, arts, entertainment, and identity", "#b45309"],
  ["Opinion & Editorials", "opinion", "Original commentary and editorials", "#334155"],
] as const;

async function main() {
  for (const [index, [name, slug, description, color]] of categories.entries()) {
    await prisma.category.upsert({
      where: { slug },
      update: { name, description, color, sortOrder: index },
      create: { name, slug, description, color, sortOrder: index },
    });
  }

  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name: process.env.ADMIN_NAME ?? "Kelechi Kestermartins Ugoh",
        role: UserRole.SUPER_ADMIN,
        passwordHash: await hash(password, 12),
      },
    });
  }

  for (const zone of [
    ["LEADERBOARD", "Top Leaderboard", 50, 90],
    ["SIDEBAR", "Sticky Sidebar", 250, 600],
    ["IN_ARTICLE_3", "In-Article Paragraph 3", 250, 300],
    ["IN_ARTICLE_7", "In-Article Paragraph 7", 250, 300],
    ["FOOTER", "Footer Banner", 90, 120],
    ["SPONSORED_GRID", "Sponsored Stories", 250, 400],
  ] as const) {
    const existing = await prisma.adZone.findFirst({
      where: { placement: zone[0], categoryId: null },
    });
    if (!existing) {
      await prisma.adZone.create({
        data: {
          placement: zone[0],
          name: zone[1],
          minHeight: zone[2],
          maxHeight: zone[3],
        },
      });
    }
  }
}

main()
  .finally(async () => prisma.$disconnect())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
