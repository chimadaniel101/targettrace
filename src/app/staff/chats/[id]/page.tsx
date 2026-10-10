import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { assertStaff } from "@/lib/auth/staff";
import { when } from "@/lib/format";
import StaffChatPanel from "@/components/StaffChatPanel";

// Signed-in staff area: always rendered per request, so navigations may wait on the server.
export const instant = false;

export default async function StaffChat({ params }: { params: Promise<{ id: string }> }) {
  await assertStaff();
  const { id } = await params;
  const c = await db.conversation.findUnique({
    where: { id },
    include: {
      messages: { orderBy: { createdAt: "asc" }, take: 500 },
      job: { include: { service: true, location: true, matches: { include: { worker: { include: { user: true } } } } } },
    },
  });
  if (!c) notFound();

  return (
    <div className="space-y-5">
      <Link href="/staff/chats" className="text-sm text-muted hover:text-fg">← All chats</Link>
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <StaffChatPanel
          chatId={c.id}
          initial={c.messages.map((m) => ({ id: m.id, sender: m.sender as "CUSTOMER" | "BOT" | "OPERATOR", body: m.body, at: m.createdAt.toISOString() }))}
          initialState={{ mode: c.mode, needsHuman: c.needsHuman, status: c.status }}
        />
        <aside className="h-fit rounded-xl border border-line bg-card p-5 text-sm">
          <h2 className="font-semibold">Customer request</h2>
          {c.job ? (
            <dl className="mt-3 space-y-2">
              <div><dt className="text-faint">Looking for</dt><dd className="font-medium">{c.job.service.name} in {c.job.location.city}</dd></div>
              <div><dt className="text-faint">Phone</dt><dd className="font-medium">{c.job.contactPhone ?? "Not given"}</dd></div>
              {c.job.contactName && <div><dt className="text-faint">Name</dt><dd className="font-medium">{c.job.contactName}</dd></div>}
              <div><dt className="text-faint">Logged</dt><dd className="font-medium">{when(c.job.createdAt)}</dd></div>
              <div>
                <dt className="text-faint">Workers it was sent to</dt>
                <dd className="font-medium">
                  {c.job.matches.length === 0 ? "None yet" : c.job.matches.map((m) => m.worker.businessName || m.worker.user.name).join(", ")}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-muted">No job logged yet. The customer hasn't left a phone number.</p>
          )}
          <p className="mt-4 text-xs text-faint">Started {when(c.createdAt)}</p>
        </aside>
      </div>
    </div>
  );
}
