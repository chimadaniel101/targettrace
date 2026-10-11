import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };

export const db = g.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") g.prisma = db;

// Real numbers about the verified workers, per trade, for the home page. Nothing is made up: a trade with nobody
// listed yet simply reports zero, and the page says so.
export async function getTradeStats() {
  "use cache";
  const rows = await db.workerProfile.findMany({
    where: { verification: "VERIFIED", available: true, user: { suspended: false } },
    select: { service: { select: { slug: true } }, priceFrom: true, ratingAvg: true, ratingCount: true },
  });
  const byTrade: Record<string, { count: number; from: number | null; rating: number | null; reviews: number }> = {};
  for (const r of rows) {
    const t = (byTrade[r.service.slug] ??= { count: 0, from: null, rating: null, reviews: 0 });
    t.count++;
    if (r.priceFrom != null) t.from = t.from == null ? r.priceFrom : Math.min(t.from, r.priceFrom);
    if (r.ratingCount > 0) {
      const total = (t.rating ?? 0) * t.reviews + r.ratingAvg * r.ratingCount;
      t.reviews += r.ratingCount;
      t.rating = total / t.reviews;
    }
  }
  return { total: rows.length, byTrade };
}

export async function getCatalog() {
  "use cache";
  const [services, cities] = await Promise.all([
    db.service.findMany({ orderBy: { name: "asc" } }),
    db.location.findMany({ where: { custom: false }, orderBy: { city: "asc" } }),
  ]);
  return { services, cities };
}
