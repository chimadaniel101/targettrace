"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ThemeToggle from "./ThemeToggle";

const tabs = [
  { href: "/", label: "Home" },
  { href: "/find", label: "Find a worker" },
  { href: "/services", label: "Services" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/workers", label: "For workers" },
];

export default function Header() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-header backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
          {/* transparent logo: white-and-gold on dark pages, near-black-and-gold on light pages */}
          <Image src="/logo-mark-dark.png" alt="" width={42} height={36} priority className="hidden h-9 w-auto dark:block" />
          <Image src="/logo-mark-light.png" alt="" width={42} height={36} priority className="h-9 w-auto dark:hidden" />
          TargetTrace
        </Link>

        <nav className="hidden items-center gap-1 rounded-full border border-line bg-card p-1 text-sm md:flex">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={`rounded-full px-4 py-1.5 font-medium outline-none transition-colors duration-150 ${
                active(t.href)
                  ? "bg-fg text-bg"
                  : "text-muted hover:bg-brand/20 hover:text-fg focus-visible:bg-brand/20 focus-visible:text-fg"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <ThemeToggle />
      </div>

      {/* mobile tabs */}
      <nav className="flex gap-1 overflow-x-auto px-4 pb-2 text-sm md:hidden">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={`whitespace-nowrap rounded-full px-3.5 py-1.5 transition-colors ${
              active(t.href) ? "bg-fg text-bg" : "bg-card text-muted hover:bg-brand/20 hover:text-fg active:bg-brand/20"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
