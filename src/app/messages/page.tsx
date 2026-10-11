import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/user";
import { isUnread } from "@/lib/messages";
import { when } from "@/lib/format";
import { ResendEmailButton } from "@/components/EmailVerifyActions";

export const metadata = { title: "Messages | TargetTrace", robots: { index: false, follow: false } };

async function Inbox() {
  const user = await getCurrentUser();
  if (!user) redirect("/signin?next=%2Fmessages");

  const mine = [{ customerId: user.id }, ...(user.workerProfile ? [{ workerId: user.workerProfile.id }] : [])];
  const threads = await db.directThread.findMany({
    where: { OR: mine },
    orderBy: { lastMessageAt: "desc" },
    take: 100,
    include: {
      customer: { select: { name: true } },
      worker: { include: { user: { select: { name: true } }, service: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  const isCustomer = user.role === "CUSTOMER";

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Messages</p>
        <h1 className="mt-2 text-3xl">Your conversations</h1>
      </div>

      {!user.emailVerifiedAt && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-5 py-4 text-sm">
          <strong>Please confirm your email address.</strong> We sent a link to <span className="font-semibold">{user.email}</span>.
          Until it is confirmed, we cannot email you when someone replies. Replies still appear here.
          <ResendEmailButton />
        </div>
      )}

      {threads.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line-hi bg-card p-10 text-center">
          <p className="text-lg font-semibold">No conversations yet.</p>
          <p className="mt-2 text-muted">
            {isCustomer
              ? "Find a verified worker and choose Message to start one."
              : user.workerProfile
                ? "When a customer writes to you, the conversation will show up here."
                : "There is nothing here for this account."}
          </p>
          {isCustomer && (
            <Link href="/find" className="mt-5 inline-block rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-deep">
              Find a worker
            </Link>
          )}
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
          {threads.map((t) => {
            const withCustomer = t.workerId === user.workerProfile?.id;
            const who = withCustomer ? t.customer.name : t.worker.businessName || t.worker.user.name;
            const sub = withCustomer ? "Customer" : t.worker.service.name;
            const last = t.messages[0];
            const unread = isUnread(t, user.id);
            return (
              <li key={t.id}>
                <Link href={`/messages/${t.id}`} className="flex items-start justify-between gap-4 px-5 py-4 hover:bg-card-hi">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`truncate ${unread ? "font-semibold" : "font-medium"}`}>{who}</span>
                      <span className="shrink-0 text-xs text-faint">{sub}</span>
                      {t.closed && <span className="shrink-0 rounded-md bg-card-hi px-2 py-0.5 text-xs text-muted">Closed</span>}
                    </div>
                    {last && (
                      <p className={`mt-1 truncate text-sm ${unread ? "text-fg" : "text-muted"}`}>
                        {last.senderId === user.id ? "You: " : ""}
                        {last.body}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5 text-xs text-faint">
                    <span>{when(t.lastMessageAt)}</span>
                    {unread && <span className="rounded-md bg-brand px-1.5 py-0.5 font-semibold text-on-brand">New</span>}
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

export default function MessagesPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
      <Suspense fallback={<p className="text-muted">Loading your messages…</p>}>
        <Inbox />
      </Suspense>
    </main>
  );
}
