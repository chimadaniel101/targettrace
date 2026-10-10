import type { ReactNode } from "react";

export const LEGAL_UPDATED = "10 October 2026";
export const CONTACT_EMAIL = "targettracenet@gmail.com";

export function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-14">
      <p className="eyebrow">Legal</p>
      <h1 className="mt-3 text-4xl">{title}</h1>
      <p className="mt-3 text-sm text-faint">Last updated {LEGAL_UPDATED}</p>
      <p className="mt-6 text-[17px] text-soft">{intro}</p>
      <div className="mt-10 space-y-10 text-[15px] leading-7 text-soft">{children}</div>
    </main>
  );
}

export function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-xl text-fg">
        <span className="mr-3 font-mono text-sm text-brand-text">{String(n).padStart(2, "0")}</span>
        {title}
      </h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

export function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-faint">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}
