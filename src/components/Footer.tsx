import Image from "next/image";
import Link from "next/link";

const cols = [
  {
    title: "For customers",
    links: [
      { href: "/find", label: "Find a worker" },
      { href: "/services", label: "Browse trades" },
      { href: "/how-it-works", label: "How it works" },
    ],
  },
  {
    title: "For workers",
    links: [
      { href: "/workers", label: "Plans and registration" },
      { href: "/signin", label: "Sign in" },
      { href: "/how-it-works", label: "How verification works" },
    ],
  },
  {
    title: "Popular trades",
    links: [
      { href: "/find?service=plumber", label: "Plumbers" },
      { href: "/find?service=electrician", label: "Electricians" },
      { href: "/find?service=engineer", label: "Engineers" },
      { href: "/find?service=tiler", label: "Tilers" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-line bg-section">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <Image src="/logo-mark-dark.png" alt="" width={36} height={31} className="hidden h-7 w-auto dark:block" />
            <Image src="/logo-mark-light.png" alt="" width={36} height={31} className="h-7 w-auto dark:hidden" />
            <span className="text-[17px] font-semibold tracking-tight">TargetTrace</span>
          </div>
          <p className="mt-4 max-w-xs text-[14px] text-muted">
            Verified tradespeople, matched to your city. Prices are agreed directly between you and the worker.
          </p>
        </div>
        {cols.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="eyebrow !font-medium">{c.title}</h2>
            <ul className="mt-4 space-y-2.5 text-[14px]">
              {c.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-soft transition-colors hover:text-fg">{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-5 text-[13px] text-faint">
          <span>© TargetTrace. All rights reserved.</span>
          <span className="flex flex-wrap gap-x-5 gap-y-1">
            <Link href="/privacy" className="hover:text-fg">Privacy policy</Link>
            <Link href="/terms" className="hover:text-fg">Terms and conditions</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
