import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/user";
import { MAX_SHOWN, sideOf, viewOf } from "@/lib/messages";
import ThreadView from "@/components/ThreadView";

// A conversation is different for every visitor and its address is not known ahead of time, so it is always rendered per request.
export const instant = false;

export const metadata = { title: "Conversation | TargetTrace", robots: { index: false, follow: false } };

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/signin?next=${encodeURIComponent(`/messages/${id}`)}`);

  const thread = await db.directThread.findUnique({
    where: { id },
    include: { customer: { select: { name: true } }, worker: { include: { user: { select: { name: true } }, service: true, location: true } } },
  });
  const side = thread ? sideOf(thread, user) : null;
  if (!thread || !side) notFound(); // other people's conversations do not exist for you

  const rows = await db.directMessage.findMany({
    where: { threadId: id },
    orderBy: { createdAt: "desc" },
    take: MAX_SHOWN,
  });
  rows.reverse();

  const withCustomer = side === "worker";
  const title = withCustomer ? thread.customer.name : thread.worker.businessName || thread.worker.user.name;
  const sub = withCustomer ? "Customer" : `${thread.worker.service.name} · ${thread.worker.location.city}`;

  return (
    <div className="space-y-5">
      <Link href="/messages" className="text-sm text-muted hover:text-fg">← All messages</Link>
      <div>
        <h1 className="text-3xl">{title}</h1>
        <p className="mt-1 text-muted">{sub}</p>
      </div>
      <ThreadView threadId={thread.id} initial={rows.map((m) => viewOf(m, user.id))} closed={thread.closed} />
      <p className="text-sm text-faint">
        The TargetTrace team can read messages on this site to keep customers and workers safe. Never share passwords or card numbers.
      </p>
    </div>
  );
}

export default function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12">
      <Suspense fallback={<p className="text-muted">Loading the conversation…</p>}>
        <Content params={params} />
      </Suspense>
    </main>
  );
}
