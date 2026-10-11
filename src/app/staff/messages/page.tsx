import Link from "next/link";
import { db } from "@/lib/db";
import { assertStaff } from "@/lib/auth/staff";
import { when } from "@/lib/format";

// Signed-in staff area: always rendered per request, so navigations may wait on the server.
export const instant = false;

export default async function StaffMessages() {
  await assertStaff();
  const threads = await db.directThread.findMany({
    orderBy: { lastMessageAt: "desc" },
    take: 100,
    include: {
      customer: { select: { name: true } },
      worker: { include: { user: { select: { name: true } }, service: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      _count: { select: { messages: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Customer and worker messages</h1>
        <p className="mt-1 text-sm text-muted">
          Private conversations between customers and workers. You can read them and close one if there is a problem.
        </p>
      </div>

      {threads.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-hi bg-card p-8 text-center text-muted">No conversations yet.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
          {threads.map((t) => (
            <li key={t.id}>
              <Link href={`/staff/messages/${t.id}`} className="flex items-start justify-between gap-4 px-5 py-4 hover:bg-card-hi">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2">
                    <span className="font-medium">{t.customer.name}</span>
                    <span className="text-faint">with</span>
                    <span className="font-medium">{t.worker.businessName || t.worker.user.name}</span>
                    <span className="text-xs text-faint">{t.worker.service.name}</span>
                    {t.closed && <span className="rounded-md bg-card-hi px-2 py-0.5 text-xs text-muted">Closed</span>}
                  </div>
                  {t.messages[0] && <p className="mt-1 truncate text-sm text-muted">{t.messages[0].body}</p>}
                </div>
                <div className="shrink-0 text-right text-xs text-faint">
                  <div>{when(t.lastMessageAt)}</div>
                  <div className="mt-1">{t._count.messages} message{t._count.messages === 1 ? "" : "s"}</div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
