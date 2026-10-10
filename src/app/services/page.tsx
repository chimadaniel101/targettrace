import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCatalog } from "@/lib/db";
import { TASKS, GENERIC } from "@/lib/tasks";
import { TradeIcon } from "@/components/TradeIcon";

export const metadata = { title: "Services | TargetTrace" };

export default async function Services() {
  const { services } = await getCatalog();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-14">
      <p data-reveal className="eyebrow">Services</p>
      <h1 data-reveal className="mt-3 text-4xl">All trades</h1>
      <p className="mt-3 max-w-xl text-muted">Pick a trade to see verified workers in your city.</p>

      <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <Link
            key={s.id}
            data-reveal
            href={`/find?service=${s.slug}`}
            className="group flex flex-col bg-card p-6 transition-colors hover:bg-card-hi"
          >
            <TradeIcon slug={s.slug} size={22} className="text-brand-text" />
            <h2 className="mt-4 text-lg">{s.name}</h2>
            <p className="mt-2 flex-1 text-sm text-muted">
              {(TASKS[s.slug] ?? GENERIC).slice(0, 4).join(" · ")}
            </p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-text">
              Find {s.name.toLowerCase()}s
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
