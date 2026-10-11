import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { assertStaff } from "@/lib/auth/staff";
import { when } from "@/lib/format";
import StaffThreadActions from "@/components/StaffThreadActions";

// Signed-in staff area: always rendered per request, so navigations may wait on the server.
export const instant = false;

export default async function StaffThread({ params }: { params: Promise<{ id: string }> }) {
  await assertStaff();
  const { id } = await params;
  const thread = await db.directThread.findUnique({
    where: { id },
    include: {
      customer: { select: { name: true, email: true } },
      worker: { include: { user: { select: { name: true, email: true } }, service: true } },
      messages: { orderBy: { createdAt: "asc" }, take: 1000 },
    },
  });
  if (!thread) notFound();

  const customerName = thread.customer.name;
  const workerName = thread.worker.businessName || thread.worker.user.name;

  return (
    <div className="space-y-6">
      <Link href="/staff/messages" className="text-sm text-muted hover:text-fg">← All conversations</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{customerName} with {workerName}</h1>
          <p className="mt-1 text-sm text-muted">
            Customer: {thread.customer.email} · Worker: {thread.worker.user.email} ({thread.worker.service.name}) ·{" "}
            <Link href={`/staff/workers/${thread.workerId}`} className="font-semibold text-brand-text hover:underline">Worker profile</Link>
          </p>
          {thread.closed && <p className="mt-2 text-sm font-semibold text-amber-500">This conversation is closed.</p>}
        </div>
        <StaffThreadActions threadId={thread.id} closed={thread.closed} />
      </div>

      <div className="space-y-3 rounded-xl border border-line bg-card p-5">
        {thread.messages.map((m) => {
          const fromCustomer = m.senderId === thread.customerId;
          return (
            <div key={m.id} className={`flex ${fromCustomer ? "justify-start" : "justify-end"}`}>
              <div className="max-w-[85%]">
                <div className="mb-1 text-xs text-faint">{fromCustomer ? customerName : workerName} · {when(m.createdAt)}</div>
                <div
                  className={`whitespace-pre-wrap break-words rounded-lg px-3.5 py-2 text-sm ${
                    fromCustomer ? "border border-line bg-card-hi" : "bg-brand text-on-brand"
                  }`}
                >
                  {m.body}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
