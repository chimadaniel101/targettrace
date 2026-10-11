import { Suspense } from "react";
import Link from "next/link";
import { db } from "@/lib/db";

type Params = Promise<{ [key: string]: string | string[] | undefined }>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function Results({ searchParams }: { searchParams: Params }) {
  const sp = await searchParams;
  const service = first(sp.service);
  const city = first(sp.city);
  const q = first(sp.q).trim();

  const workers = await db.workerProfile.findMany({
    where: {
      verification: "VERIFIED",
      available: true,
      user: { suspended: false },
      ...(service && { service: { slug: service } }),
      ...(city && { location: { city: { equals: city, mode: "insensitive" as const } } }),
      ...(q && { OR: [{ bio: { contains: q, mode: "insensitive" as const } }, { businessName: { contains: q, mode: "insensitive" as const } }] }),
    },
    include: { user: true, service: true, location: true },
    orderBy: [{ ratingAvg: "desc" }, { yearsExp: "desc" }],
    take: 50,
  });

  const label = [service && service.replace(/-/g, " "), city && `in ${city}`].filter(Boolean).join(" ");

  return (
    <>
      <h1 className="text-3xl first-letter:uppercase">{label || "All workers"}</h1>
      {workers.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line-hi bg-card p-10 text-center">
          <p className="text-lg font-semibold">No verified workers here yet.</p>
          <p className="mt-2 text-muted">
            We&apos;re onboarding workers now. Try another city or trade, or check back soon.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {workers.map((w) => (
            <div key={w.id} className="rounded-xl border border-line bg-card p-5">
              <div className="font-semibold">{w.businessName ?? w.user.name}</div>
              <div className="text-sm text-muted">{w.service.name} · {w.location.city}</div>
              <div className="mt-3 text-sm">{w.yearsExp} yrs experience</div>
              {w.priceFrom != null && <div className="text-sm">From ${w.priceFrom.toLocaleString("en-US")}</div>}
              <Link
                href={`/messages/new?worker=${w.id}`}
                className="mt-4 inline-block rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-on-brand hover:bg-brand-deep"
              >
                Message
              </Link>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function Find({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">
      <a href="/" className="text-sm text-muted hover:text-fg">← Back</a>
      <div className="mt-4">
        <Suspense fallback={<p className="text-muted">Searching…</p>}>
          <Results searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
