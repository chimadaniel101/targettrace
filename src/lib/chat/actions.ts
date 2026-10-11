import { db } from "@/lib/db";

// The only things the chatbot may do. It never touches the database directly.

export type WorkerCard = {
  id: string;
  name: string;
  service: string;
  city: string;
  yearsExp: number;
  priceFrom: number | null;
  plan: string;
  rating: number | null;
};

export type Preference = "individual" | "business" | "any";

// Which plan is shown first for each kind of client request.
const ORDER: Record<Preference, string[]> = {
  individual: ["PROFESSIONAL", "FREE", "BUSINESS"],
  business: ["BUSINESS", "PROFESSIONAL", "FREE"],
  any: ["BUSINESS", "PROFESSIONAL", "FREE"],
};

export async function getCatalogForBot() {
  const [services, cities] = await Promise.all([
    db.service.findMany({ orderBy: { name: "asc" } }),
    db.location.findMany({ where: { custom: false }, orderBy: { city: "asc" } }),
  ]);
  return { services, cities };
}

export async function findWorkers(service: string, city: string, preference: Preference = "any"): Promise<WorkerCard[]> {
  const rows = await db.workerProfile.findMany({
    where: { verification: "VERIFIED", available: true, user: { suspended: false }, service: { slug: service }, location: { city: { equals: city, mode: "insensitive" } } },
    include: { user: true, service: true, location: true },
    take: 50,
  });
  const order = ORDER[preference];
  rows.sort(
    (a, b) =>
      order.indexOf(a.plan) - order.indexOf(b.plan) || b.ratingAvg - a.ratingAvg || b.yearsExp - a.yearsExp,
  );
  return rows.slice(0, 5).map((w) => ({
    id: w.id,
    name: w.businessName ?? w.user.name,
    service: w.service.name,
    city: w.location.city,
    yearsExp: w.yearsExp,
    priceFrom: w.priceFrom,
    plan: w.plan,
    rating: w.ratingCount > 0 ? Math.round(w.ratingAvg * 10) / 10 : null,
  }));
}

export async function createJobRequest(input: {
  conversationId: string;
  service: string;
  city: string;
  description: string;
  contactName?: string;
  contactPhone: string;
  budget?: number;
  timeframe?: string;
}) {
  const [service, location] = await Promise.all([
    db.service.findUnique({ where: { slug: input.service } }),
    db.location.findFirst({ where: { city: input.city } }),
  ]);
  if (!service || !location) return { ok: false as const, error: "Unknown service or city" };

  const existing = await db.conversation.findUnique({ where: { id: input.conversationId } });
  if (existing?.jobId) return { ok: true as const, jobId: existing.jobId, already: true };

  const job = await db.jobRequest.create({
    data: {
      serviceId: service.id,
      locationId: location.id,
      title: `${service.name} in ${location.city}`,
      description: input.description.slice(0, 2000),
      budget: input.budget,
      timeframe: input.timeframe,
      contactName: input.contactName,
      contactPhone: input.contactPhone,
    },
  });
  await db.conversation.update({
    where: { id: input.conversationId },
    data: { jobId: job.id, needsHuman: true },
  });

  // Propose the job to the best-matching workers; they accept or decline later.
  const workers = await findWorkers(input.service, input.city);
  for (const w of workers) {
    await db.jobMatch.create({ data: { jobId: job.id, workerId: w.id } });
  }
  return { ok: true as const, jobId: job.id, already: false, matchedWorkers: workers.length };
}

export async function requestOperator(conversationId: string) {
  await db.conversation.update({ where: { id: conversationId }, data: { needsHuman: true } });
  return { ok: true as const };
}
