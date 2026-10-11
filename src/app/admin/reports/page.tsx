import Link from "next/link";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import { hasPasskey } from "@/lib/auth/passkey";
import { PLANS, planById } from "@/lib/plans";
import { RecordPayment, VoidPayment } from "@/components/PaymentActions";
import { LockButton } from "@/components/PasskeyForm";
import { TIME_ZONE } from "@/lib/format";

export const instant = false;

const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
// Days and months are counted in California time (Pacific, which changes with daylight saving).
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }); // gives YYYY-MM-DD
const dayKey = (d: Date) => dayFmt.format(d);
const monthKey = (d: Date) => dayKey(d).slice(0, 7);
const monthLabel = (k: string) => new Date(`${k}-01T12:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const when = (d: Date) => d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });

function count<T>(rows: T[], key: (r: T) => string) {
  const m = new Map<string, number>();
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-card p-5">
      <div className="eyebrow">{label}</div>
      <div className="mt-2 text-3xl font-semibold tracking-tight">{value}</div>
      {hint && <div className="mt-1 text-sm text-muted">{hint}</div>}
    </div>
  );
}

function Bars({ rows, empty }: { rows: [string, number][]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (rows.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="space-y-3">
      {rows.map(([k, n]) => (
        <li key={k} className="text-sm">
          <div className="flex justify-between"><span>{k}</span><span className="font-mono text-muted">{n}</span></div>
          <div className="mt-1 h-1.5 rounded-full bg-card-hi"><div className="h-1.5 rounded-full bg-brand" style={{ width: `${(n / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export default async function Reports() {
  if (!(await hasPasskey())) redirect("/admin");

  const [workers, payments] = await Promise.all([
    db.workerProfile.findMany({
      select: { createdAt: true, plan: true, verification: true, service: { select: { name: true } }, location: { select: { city: true } } },
    }),
    db.payment.findMany({
      orderBy: { paidAt: "desc" },
      include: { worker: { select: { user: { select: { name: true, email: true } } } } },
    }),
  ]);

  const now = new Date();
  const ago = (days: number) => new Date(now.getTime() - days * 86_400_000);
  const last7 = workers.filter((w) => w.createdAt >= ago(7)).length;
  const last30 = workers.filter((w) => w.createdAt >= ago(30)).length;

  // registrations per day, last 30 days (oldest first)
  const perDay = new Map<string, number>();
  for (let i = 29; i >= 0; i--) perDay.set(dayKey(ago(i)), 0);
  for (const w of workers) {
    const k = dayKey(w.createdAt);
    if (perDay.has(k)) perDay.set(k, perDay.get(k)! + 1);
  }
  const dayRows = [...perDay.entries()];
  const dayMax = Math.max(1, ...dayRows.map((r) => r[1]));

  const paid = payments.filter((p) => p.status === "PAID");
  const sum = (rows: { amount: number }[]) => rows.reduce((a, p) => a + p.amount, 0);
  const thisMonth = monthKey(now);
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 15);
  const lastMonth = monthKey(prev);
  const incomeIn = (k: string) => sum(paid.filter((p) => monthKey(p.paidAt) === k));

  const months: string[] = [];
  for (let i = 5; i >= 0; i--) months.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 15)));
  const monthRows = months.map((m) => [monthLabel(m), incomeIn(m)] as const);
  const monthMax = Math.max(1, ...monthRows.map((r) => r[1]));

  const planRows = PLANS.map((p) => ({
    plan: p,
    workers: workers.filter((w) => w.plan === p.id).length,
    income: sum(paid.filter((x) => x.plan === p.id)),
  }));
  const unpriced = PLANS.filter((p) => p.price == null).map((p) => p.name);

  return (
    <div className="space-y-12">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Reports</p>
            <h1 className="mt-2 text-3xl">Registrations and income</h1>
          </div>
          <LockButton />
        </div>
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <Link href="/staff/workers" className="font-semibold text-brand-text hover:underline">Review workers</Link>
          <Link href="/staff/chats" className="font-semibold text-brand-text hover:underline">Chats</Link>
          <Link href="/staff" className="font-semibold text-brand-text hover:underline">Staff overview</Link>
        </p>
      </div>

      {/* Registrations */}
      <section aria-labelledby="reg">
        <h2 id="reg" className="text-xl">Registrations</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Total workers" value={workers.length} />
          <Stat label="Last 7 days" value={last7} />
          <Stat label="Last 30 days" value={last30} />
          <Stat
            label="Verified"
            value={workers.filter((w) => w.verification === "VERIFIED").length}
            hint={`${workers.filter((w) => w.verification === "PENDING").length} waiting for review`}
          />
        </div>

        <div className="mt-6 rounded-xl border border-line bg-card p-6">
          <h3 className="text-base">New registrations per day (last 30 days)</h3>
          <div className="mt-5 flex h-32 items-end gap-1" role="img" aria-label="Bar chart of registrations per day">
            {dayRows.map(([k, n]) => (
              <div key={k} title={`${k}: ${n}`} className="flex-1 rounded-t bg-brand" style={{ height: `${n === 0 ? 2 : (n / dayMax) * 100}%`, opacity: n === 0 ? 0.25 : 1 }} />
            ))}
          </div>
          <div className="mt-2 flex justify-between font-mono text-xs text-faint"><span>{dayRows[0][0]}</span><span>{dayRows[dayRows.length - 1][0]}</span></div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-line bg-card p-6">
            <h3 className="mb-4 text-base">By plan</h3>
            <Bars rows={count(workers, (w) => planById(w.plan).name)} empty="No workers yet." />
          </div>
          <div className="rounded-xl border border-line bg-card p-6">
            <h3 className="mb-4 text-base">By trade</h3>
            <Bars rows={count(workers, (w) => w.service.name).slice(0, 8)} empty="No workers yet." />
          </div>
          <div className="rounded-xl border border-line bg-card p-6">
            <h3 className="mb-4 text-base">By city</h3>
            <Bars rows={count(workers, (w) => w.location.city).slice(0, 8)} empty="No workers yet." />
          </div>
        </div>
      </section>

      {/* Income */}
      <section aria-labelledby="inc">
        <h2 id="inc" className="text-xl">Income</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <Stat label="This month" value={usd(incomeIn(thisMonth))} />
          <Stat label="Last month" value={usd(incomeIn(lastMonth))} />
          <Stat label="All time" value={usd(sum(paid))} hint={`${paid.length} payment${paid.length === 1 ? "" : "s"}`} />
        </div>
        {unpriced.length > 0 && (
          <p className="mt-4 rounded-lg border border-line bg-section px-4 py-3 text-sm text-muted">
            The {unpriced.join(" and ")} plan{unpriced.length > 1 ? "s have" : " has"} no price yet, so no money is expected. When payments go live, they appear here automatically. Until then, record any payment you receive by hand below.
          </p>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-line bg-card p-6">
            <h3 className="text-base">Income per month</h3>
            <ul className="mt-4 space-y-3">
              {monthRows.map(([label, n]) => (
                <li key={label} className="text-sm">
                  <div className="flex justify-between"><span>{label}</span><span className="font-mono text-muted">{usd(n)}</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-card-hi"><div className="h-1.5 rounded-full bg-brand" style={{ width: `${(n / monthMax) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-line bg-card p-6">
            <h3 className="text-base">By plan</h3>
            <table className="mt-4 w-full text-sm">
              <thead className="text-left text-muted"><tr><th className="pb-2 font-medium">Plan</th><th className="pb-2 font-medium">Workers</th><th className="pb-2 text-right font-medium">Income</th></tr></thead>
              <tbody className="divide-y divide-line">
                {planRows.map((r) => (
                  <tr key={r.plan.id}><td className="py-2.5">{r.plan.name}</td><td className="py-2.5 font-mono">{r.workers}</td><td className="py-2.5 text-right font-mono">{usd(r.income)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-line bg-card p-6">
          <h3 className="mb-4 text-base">Record a payment</h3>
          <RecordPayment />
        </div>

        <div className="mt-6 overflow-x-auto rounded-xl border border-line bg-card">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-muted">
              <tr><th className="px-5 py-3 font-medium">Date</th><th className="px-5 py-3 font-medium">Worker</th><th className="px-5 py-3 font-medium">Plan</th><th className="px-5 py-3 font-medium">Reference</th><th className="px-5 py-3 text-right font-medium">Amount</th><th className="px-5 py-3" /></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {payments.length === 0 && <tr><td colSpan={6} className="px-5 py-8 text-center text-muted">No payments recorded yet.</td></tr>}
              {payments.slice(0, 25).map((p) => (
                <tr key={p.id} className={p.status === "VOID" ? "text-faint line-through" : ""}>
                  <td className="px-5 py-3">{when(p.paidAt)}</td>
                  <td className="px-5 py-3">{p.worker.user.name}<div className="text-xs text-faint no-underline">{p.worker.user.email}</div></td>
                  <td className="px-5 py-3">{planById(p.plan).name}</td>
                  <td className="px-5 py-3 font-mono text-xs">{p.reference ?? "None"}</td>
                  <td className="px-5 py-3 text-right font-mono">{usd(p.amount)}</td>
                  <td className="px-5 py-3 text-right">{p.status === "PAID" ? <VoidPayment id={p.id} /> : <span className="text-xs">Void</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
