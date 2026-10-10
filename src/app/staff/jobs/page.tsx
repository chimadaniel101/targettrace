import Link from "next/link";
import { db } from "@/lib/db";
import { assertStaff } from "@/lib/auth/staff";
import { when, naira } from "@/lib/format";

// Signed-in staff area: always rendered per request, so navigations may wait on the server.
export const instant = false;

export default async function StaffJobs() {
  await assertStaff();
  const jobs = await db.jobRequest.findMany({
    include: {
      service: true,
      location: true,
      conversation: { select: { id: true } },
      matches: { include: { worker: { include: { user: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">Job requests</h1>
      {jobs.length === 0 ? (
        <p className="mt-8 rounded-xl border border-dashed border-line-hi p-8 text-center text-muted">No requests yet.</p>
      ) : (
        <div className="mt-6 space-y-3">
          {jobs.map((j) => (
            <div key={j.id} className="rounded-xl border border-line bg-card p-5 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-base font-bold">{j.service.name} in {j.location.city}</div>
                  <div className="text-xs text-faint">{when(j.createdAt)} · {j.status}</div>
                </div>
                {j.conversation && (
                  <Link href={`/staff/chats/${j.conversation.id}`} className="font-semibold text-brand-text hover:underline">Open chat →</Link>
                )}
              </div>
              <p className="mt-3 line-clamp-3 whitespace-pre-wrap text-muted">{j.description}</p>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs">
                <span><span className="text-faint">Phone:</span> {j.contactPhone ?? "Not given"}</span>
                {j.budget != null && <span><span className="text-faint">Budget:</span> {naira(j.budget)}</span>}
                {j.timeframe && <span><span className="text-faint">When:</span> {j.timeframe}</span>}
                <span>
                  <span className="text-faint">Sent to:</span>{" "}
                  {j.matches.length === 0 ? "no workers yet" : j.matches.map((m) => `${m.worker.businessName || m.worker.user.name} (${m.status.toLowerCase()})`).join(", ")}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
