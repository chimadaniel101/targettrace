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

export default function Header({ account }: { account?: React.ReactNode }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-header backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-stretch justify-between gap-6 px-5">
        <Link href="/" className="flex items-center gap-2.5" aria-label="TargetTrace home">
          {/* transparent logo: white-and-gold on dark pages, near-black-and-gold on light pages */}
          <Image src="/logo-mark-dark.png" alt="" width={36} height={31} priority className="hidden h-8 w-auto dark:block" />
          <Image src="/logo-mark-light.png" alt="" width={36} height={31} priority className="h-8 w-auto dark:hidden" />
          <span className="font-display text-[18px] font-extrabold tracking-tight max-[440px]:hidden">TargetTrace</span>
        </Link>

        <nav className="hidden items-stretch gap-1 text-[14px] font-medium md:flex" aria-label="Main">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active(t.href) ? "page" : undefined}
              className={`flex items-center border-b-2 px-3.5 transition-colors ${
                active(t.href) ? "border-brand text-fg" : "border-transparent text-muted hover:text-fg"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          {account}
          <ThemeToggle />
        </div>
      </div>

      {/* phones: the same links in a scrollable row */}
      <nav className="flex overflow-x-auto border-t border-line px-3 text-[14px] font-medium md:hidden" aria-label="Main (phone)">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active(t.href) ? "page" : undefined}
            className={`whitespace-nowrap border-b-2 px-3 py-2.5 ${
              active(t.href) ? "border-brand text-fg" : "border-transparent text-muted"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
