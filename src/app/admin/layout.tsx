import { Suspense } from "react";

export const instant = false;

export const metadata = { title: "Admin — TargetTrace", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>{children}</Suspense>
    </main>
  );
}
