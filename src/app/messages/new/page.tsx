import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/user";
import NewMessageForm from "@/components/NewMessageForm";

export const metadata = { title: "New message | TargetTrace", robots: { index: false, follow: false } };

type Params = Promise<{ [key: string]: string | string[] | undefined }>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const card = "rounded-xl border border-line bg-card p-8";

async function Content({ searchParams }: { searchParams: Params }) {
  const workerId = first((await searchParams).worker);
  const user = await getCurrentUser();
  if (!user) {
    const back = encodeURIComponent(`/messages/new?worker=${encodeURIComponent(workerId)}`);
    redirect(`/signin?mode=customer&next=${back}`);
  }

  const worker = workerId
    ? await db.workerProfile.findUnique({ where: { id: workerId }, include: { user: true, service: true, location: true } })
    : null;
  if (!worker || worker.verification !== "VERIFIED" || worker.user.suspended) {
    return (
      <div className={card}>
        <h1 className="text-2xl font-semibold">This worker is not available</h1>
        <p className="mt-2 text-muted">They may have been removed or are not verified right now.</p>
        <Link href="/find" className="mt-5 inline-block font-semibold text-brand-text hover:underline">Back to search</Link>
      </div>
    );
  }

  if (user.role !== "CUSTOMER") {
    return (
      <div className={card}>
        <h1 className="text-2xl font-semibold">Customer accounts start conversations</h1>
        <p className="mt-2 text-muted">
          You are signed in as {user.workerProfile ? "a worker" : "a team member"}. Workers reply to the customers who write to them. To message a
          worker, sign in with a customer account.
        </p>
        <Link href="/messages" className="mt-5 inline-block font-semibold text-brand-text hover:underline">Go to my messages</Link>
      </div>
    );
  }

  const existing = await db.directThread.findUnique({
    where: { customerId_workerId: { customerId: user.id, workerId: worker.id } },
    select: { id: true },
  });
  if (existing) redirect(`/messages/${existing.id}`);

  const name = worker.businessName || worker.user.name;
  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">New message</p>
        <h1 className="mt-2 text-3xl">{name}</h1>
        <p className="mt-1 text-muted">
          {worker.service.name} · {worker.location.city} · {worker.yearsExp} yrs experience
        </p>
      </div>
      <NewMessageForm workerId={worker.id} workerName={name} />
      <p className="text-sm text-faint">
        The TargetTrace team can read messages on this site to keep customers and workers safe. Never share passwords or card numbers.
      </p>
    </div>
  );
}

export default function NewMessagePage({ searchParams }: { searchParams: Params }) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-12">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
