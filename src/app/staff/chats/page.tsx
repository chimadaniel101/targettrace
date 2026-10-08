import Link from "next/link";
import { db } from "@/lib/db";
import { assertStaff } from "@/lib/auth/staff";
import { when } from "@/lib/format";

// Signed-in staff area: always rendered per request, so navigations may wait on the server.
export const instant = false;

export default async function StaffChats() {
  await assertStaff();
  const chats = await db.conversation.findMany({
    where: { messages: { some: { sender: "CUSTOMER" } } },
    include: {
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
      job: { include: { service: true, location: true } },
      _count: { select: { messages: true } },
    },
    orderBy: [{ needsHuman: "desc" }, { updatedAt: "desc" }],
    take: 100,
  });

  return (
    <div>
      <h1 className="text-3xl font-black tracking-tight">Chats</h1>
      <p className="mt-1 text-sm text-muted">Chats that need a person are at the top.</p>

      {chats.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-line-hi p-8 text-center text-muted">No conversations yet.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line">
          {chats.map((c) => {
            const last = c.messages[0];
            return (
              <li key={c.id}>
                <Link href={`/staff/chats/${c.id}`} className="flex items-start justify-between gap-4 px-5 py-4 hover:bg-card-hi">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {c.needsHuman && c.status === "ACTIVE" && (
                        <span className="rounded-full bg-fuchsia-500 px-2.5 py-0.5 text-xs font-bold text-white">Needs a person</span>
                      )}
                      {c.mode === "HUMAN" && <span className="rounded-full bg-card-hi px-2.5 py-0.5 text-xs font-semibold">With staff</span>}
                      {c.status === "CLOSED" && <span className="rounded-full bg-card-hi px-2.5 py-0.5 text-xs font-semibold text-faint">Resolved</span>}
                      {c.job && <span className="text-xs text-muted">{c.job.service.name} · {c.job.location.city}</span>}
                    </div>
                    <p className="mt-1.5 truncate text-sm">
                      <span className="text-faint">{last?.sender === "CUSTOMER" ? "Customer: " : last?.sender === "OPERATOR" ? "Staff: " : "Bot: "}</span>
                      {last?.body}
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-xs text-faint">
                    <div>{when(c.updatedAt)}</div>
                    <div>{c._count.messages} messages</div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
