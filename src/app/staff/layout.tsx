import { Suspense } from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getStaff } from "@/lib/auth/staff";
import StaffNav from "@/components/StaffNav";

// Signed-in staff area: always rendered per request, so navigations may wait on the server.
export const instant = false;

export const metadata = { title: "Staff | TargetTrace", robots: { index: false, follow: false } };

async function Gate({ children }: { children: React.ReactNode }) {
  const staff = await getStaff();
  if (!staff) notFound(); // the staff area doesn't exist for anyone else
  const [pendingWorkers, waitingChats] = await Promise.all([
    db.workerProfile.count({ where: { verification: "PENDING" } }),
    db.conversation.count({ where: { needsHuman: true, status: "ACTIVE" } }),
  ]);
  return (
    <>
      <StaffNav name={staff.name} role={staff.role} pendingWorkers={pendingWorkers} waitingChats={waitingChats} />
      {children}
    </>
  );
}

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Gate>{children}</Gate>
      </Suspense>
    </main>
  );
}
