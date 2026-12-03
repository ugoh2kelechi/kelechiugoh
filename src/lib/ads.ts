import { AdPlacement } from "@prisma/client";
import { db } from "@/lib/db";

export async function getAdForPlacement(placement: AdPlacement, categoryId?: string) {
  if (!process.env.DATABASE_URL) return null;
  const now = new Date();
  const zone = await db.adZone.findFirst({
    where: {
      placement,
      enabled: true,
      ...(categoryId ? { OR: [{ categoryId }, { categoryId: null }] } : { categoryId: null }),
    },
    include: {
      advertisements: {
        where: {
          enabled: true,
          OR: [{ startsAt: null }, { startsAt: { lte: now } }],
          AND: [{ OR: [{ endsAt: null }, { endsAt: { gte: now } }] }],
        },
        orderBy: { updatedAt: "desc" },
        take: 1,
      },
    },
    orderBy: { categoryId: "desc" },
  });
  return zone;
}
