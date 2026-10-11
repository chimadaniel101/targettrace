"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = { name: string; role: string; pendingWorkers: number; waitingChats: number };

export default function StaffNav({ name, role, pendingWorkers, waitingChats }: Props) {
  const path = usePathname();
  const tabs = [
    { href: "/staff", label: "Overview", badge: 0, exact: true },
    { href: "/staff/workers", label: "Workers", badge: pendingWorkers },
    { href: "/staff/chats", label: "Chats", badge: waitingChats },
    { href: "/staff/messages", label: "Messages", badge: 0 },
    { href: "/staff/jobs", label: "Jobs", badge: 0 },
    ...(role === "ADMIN" ? [{ href: "/admin/reports", label: "Reports", badge: 0 }] : []),
  ];
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
      <nav className="flex flex-wrap gap-1 text-sm font-medium">
        {tabs.map((t) => {
          const on = t.exact ? path === t.href : path.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 transition-colors ${on ? "bg-brand text-on-brand" : "text-muted hover:bg-card-hi hover:text-fg"}`}
            >
              {t.label}
              {t.badge > 0 && (
                <span className="rounded-md bg-brand px-1.5 py-0.5 text-xs font-semibold text-on-brand">{t.badge}</span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="text-sm text-muted">
        {name} · <span className="font-semibold">{role === "ADMIN" ? "Admin" : "Operator"}</span>
      </div>
    </div>
  );
}
