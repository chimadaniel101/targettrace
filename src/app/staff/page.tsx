import Link from "next/link";
import { db } from "@/lib/db";
import { assertStaff } from "@/lib/auth/staff";

// Signed-in staff area: always rendered per request, so navigations may wait on the server.
export const instant = false;

export default async function StaffHome() {
  await assertStaff();
  const [pending, unverified, verified, workers, waiting, activeChats, openJobs] = await Promise.all([
    db.workerProfile.count({ where: { verification: "PENDING" } }),
    db.workerProfile.count({ where: { verification: "UNVERIFIED" } }),
    db.workerProfile.count({ where: { verification: "VERIFIED" } }),
    db.workerProfile.count(),
    db.conversation.count({ where: { needsHuman: true, status: "ACTIVE" } }),
    db.conversation.count({ where: { status: "ACTIVE" } }),
    db.jobRequest.count({ where: { status: "OPEN" } }),
  ]);

  const cards = [
    { href: "/staff/workers?status=PENDING", label: "Workers waiting for review", n: pending, hot: pending > 0, hint: "Check their documents and approve or send back" },
    { href: "/staff/chats", label: "Chats waiting for a person", n: waiting, hot: waiting > 0, hint: "Customers who asked for help or wrote to a human" },
    { href: "/staff/jobs", label: "Open job requests", n: openJobs, hot: false, hint: "Requests customers have logged" },
    { href: "/staff/workers?status=VERIFIED", label: "Verified workers", n: verified, hot: false, hint: `${workers} workers in total, ${unverified} not yet submitted` },
  ];

  return (
    <div>
      <h1 className="text-3xl font-black tracking-tight">Staff overview</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className={`rounded-3xl border p-6 transition hover:border-line-hi ${c.hot ? "border-fuchsia-500/50 bg-fuchsia-500/5" : "border-line bg-card"}`}
          >
            <div className="text-4xl font-black">{c.n}</div>
            <div className="mt-2 font-bold">{c.label}</div>
            <div className="mt-1 text-sm text-muted">{c.hint}</div>
          </Link>
        ))}
      </div>
      <p className="mt-6 text-sm text-faint">{activeChats} chat{activeChats === 1 ? "" : "s"} currently active.</p>
    </div>
  );
}
