import Link from "next/link";
import { db } from "@/lib/db";
import { assertStaff } from "@/lib/auth/staff";
import { when } from "@/lib/format";
import { planById } from "@/lib/plans";

// Signed-in staff area: always rendered per request, so navigations may wait on the server.
export const instant = false;

type Params = Promise<{ [key: string]: string | string[] | undefined }>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const FILTERS = [
  { key: "PENDING", label: "Waiting for review" },
  { key: "UNVERIFIED", label: "Not submitted" },
  { key: "VERIFIED", label: "Verified" },
  { key: "SUSPENDED", label: "Suspended" },
  { key: "ALL", label: "All" },
];
const TONE: Record<string, string> = {
  PENDING: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  UNVERIFIED: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  VERIFIED: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
};

export default async function StaffWorkers({ searchParams }: { searchParams: Params }) {
  await assertStaff();
  const sp = await searchParams;
  const status = FILTERS.some((f) => f.key === first(sp.status)) ? first(sp.status) : "PENDING";

  const where =
    status === "ALL" ? {} : status === "SUSPENDED" ? { user: { suspended: true } } : { verification: status };
  const workers = await db.workerProfile.findMany({
    where,
    include: { user: true, service: true, location: true, _count: { select: { qualifications: true } } },
    orderBy: { createdAt: "asc" }, // oldest first, so nobody waits forever
    take: 200,
  });

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Workers</h1>
      <div className="mt-5 flex flex-wrap gap-2 text-sm font-semibold">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={`/staff/workers?status=${f.key}`}
            className={`rounded-lg border px-4 py-1.5 ${status === f.key ? "border-brand bg-brand text-on-brand" : "border-line text-muted hover:border-line-hi"}`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {workers.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-line-hi p-8 text-center text-muted">Nobody here.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-card text-xs uppercase tracking-wide text-faint">
              <tr>
                <th className="px-4 py-3">Worker</th>
                <th className="px-4 py-3">Trade · City</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Files</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {workers.map((w) => (
                <tr key={w.id} className="hover:bg-card-hi">
                  <td className="px-4 py-3">
                    <Link href={`/staff/workers/${w.id}`} className="font-semibold hover:underline">
                      {w.businessName || w.user.name}
                    </Link>
                    <div className="text-xs text-faint">{w.user.email}</div>
                  </td>
                  <td className="px-4 py-3">{w.service.name} · {w.location.city}</td>
                  <td className="px-4 py-3">{planById(w.plan).name}</td>
                  <td className="px-4 py-3">{w._count.qualifications}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${TONE[w.verification] ?? ""}`}>
                      {w.user.suspended ? "Suspended" : w.verification === "PENDING" ? "Waiting" : w.verification === "UNVERIFIED" ? "Not submitted" : "Verified"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted">{when(w.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
