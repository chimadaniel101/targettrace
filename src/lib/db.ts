import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };

export const db = g.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") g.prisma = db;

export async function getCatalog() {
  "use cache";
  const [services, cities] = await Promise.all([
    db.service.findMany({ orderBy: { name: "asc" } }),
    db.location.findMany({ where: { custom: false }, orderBy: { city: "asc" } }),
  ]);
  return { services, cities };
}
