import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { assertStaff } from "@/lib/auth/staff";
import { when, usd } from "@/lib/format";
import { planById } from "@/lib/plans";
import WorkerReviewActions from "@/components/WorkerReviewActions";

// Signed-in staff area: always rendered per request, so navigations may wait on the server.
export const instant = false;

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default async function StaffWorker({ params }: { params: Promise<{ id: string }> }) {
  const staff = await assertStaff();
  const { id } = await params;
  const w = await db.workerProfile.findUnique({
    where: { id },
    include: { user: true, service: true, location: true, qualifications: { orderBy: { createdAt: "asc" } } },
  });
  if (!w) notFound();
  const decidedBy = w.verifiedById ? await db.user.findUnique({ where: { id: w.verifiedById }, select: { name: true } }) : null;
  const plan = planById(w.plan);

  const rows: [string, string][] = [
    ["Name", w.user.name],
    ["Email", `${w.user.email} (${w.user.emailVerifiedAt ? "confirmed" : "NOT confirmed"})`],
    ["Phone", w.user.phone ?? "Not given"],
    ["Trade", w.service.name],
    ["City", w.location.city],
    ["Experience", `${w.yearsExp} years`],
    ["Starting price", usd(w.priceFrom)],
    ["Plan", plan.name],
    ...(w.businessName ? ([["Business name", w.businessName]] as [string, string][]) : []),
    ...(w.rcNumber ? ([["Business license or entity no.", w.rcNumber]] as [string, string][]) : []),
    ["Joined", when(w.createdAt)],
  ];

  return (
    <div className="space-y-6">
      <Link href="/staff/workers" className="text-sm text-muted hover:text-fg">← All workers</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{w.businessName || w.user.name}</h1>
        {w.user.suspended && <span className="rounded-full bg-red-500/15 px-3 py-1 text-sm font-bold text-red-500">Suspended</span>}
        <span className="rounded-full bg-card-hi px-3 py-1 text-sm font-bold">
          {w.verification === "PENDING" ? "Waiting for review" : w.verification === "VERIFIED" ? "Verified" : "Not submitted"}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-line bg-card p-6">
          <h2 className="text-lg font-semibold">Details</h2>
          <dl className="mt-4 space-y-2 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line pb-2 last:border-0">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          {w.bio && (
            <>
              <h3 className="mt-5 text-sm font-bold">About their work</h3>
              <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{w.bio}</p>
            </>
          )}
        </section>

        <section className="rounded-xl border border-line bg-card p-6">
          <h2 className="text-lg font-semibold">Documents ({w.qualifications.length})</h2>
          {w.qualifications.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-line-hi p-4 text-sm text-muted">Nothing uploaded yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
              {w.qualifications.map((q) => (
                <li key={q.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{q.label || q.filename}</div>
                    <div className="truncate text-xs text-faint">{q.filename} · {kb(q.size)} · {when(q.createdAt)}</div>
                  </div>
                  <a href={`/api/qualifications/${q.id}`} target="_blank" rel="noreferrer" className="shrink-0 font-semibold text-brand-text hover:underline">
                    Open
                  </a>
                </li>
              ))}
            </ul>
          )}
          {w.verificationNote && (
            <div className="mt-5 rounded-xl bg-card-hi p-4 text-sm">
              <div className="text-xs font-bold uppercase tracking-wide text-faint">Last note to the worker</div>
              <p className="mt-1">{w.verificationNote}</p>
              {decidedBy && <p className="mt-1 text-xs text-faint">by {decidedBy.name}{w.verifiedAt ? `, ${when(w.verifiedAt)}` : ""}</p>}
            </div>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-line bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold">Decision</h2>
        <WorkerReviewActions
          workerId={w.id}
          verification={w.verification}
          suspended={w.user.suspended}
          isAdmin={staff.role === "ADMIN"}
          fileCount={w.qualifications.length}
          emailVerified={!!w.user.emailVerifiedAt}
        />
      </section>
    </div>
  );
}
