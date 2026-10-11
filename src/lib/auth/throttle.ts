import "server-only";
import { db } from "@/lib/db";

// Rate limits. The counters live in the database (table RateLimit) so they work across all of Vercel's servers.
// (They used to sit in one server's memory, where a visitor could slip past by landing on a different server.)

// Adds one to the counter for `key` and returns the new count. A counter starts again once its window has passed.
async function bump(key: string, windowMs: number): Promise<number> {
  const secs = windowMs / 1000;
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart")
    VALUES (${key}, 1, now())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."windowStart" < now() - make_interval(secs => ${secs}::double precision)
                     THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."windowStart" < now() - make_interval(secs => ${secs}::double precision)
                           THEN now() ELSE "RateLimit"."windowStart" END
    RETURNING "count"`;

  // now and then, tidy away counters nobody has touched for two days
  if (Math.random() < 0.02) {
    void db.rateLimit
      .deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) } } })
      .catch(() => {});
  }
  return Number(rows[0]?.count ?? 1);
}

// "Allow at most `max` events per `windowMs`." Returns false once the limit is reached.
export async function allow(key: string, max: number, windowMs: number) {
  return (await bump(key, windowMs)) <= max;
}

// For failed attempts (wrong password, wrong passkey): ask first, count only the failures.
export async function tooManyFailures(key: string, max: number, windowMs: number) {
  const row = await db.rateLimit.findUnique({ where: { key } });
  if (!row) return false;
  if (Date.now() - row.windowStart.getTime() > windowMs) return false;
  return row.count >= max;
}

export async function recordFailure(key: string, windowMs: number) {
  await bump(key, windowMs);
}

export async function clearFailures(key: string) {
  await db.rateLimit.deleteMany({ where: { key } });
}

export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
