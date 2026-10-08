import Link from "next/link";
import { getCatalog } from "@/lib/db";
import { TASKS, GENERIC } from "@/lib/tasks";

export const metadata = { title: "Services — BuildLink" };

export default async function Services() {
  const { services } = await getCatalog();

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-14">
      <h1 className="text-4xl font-black tracking-tight md:text-5xl">All services</h1>
      <p className="mt-3 max-w-xl text-muted">Pick a trade to see qualified workers in your city.</p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <Link
            key={s.id}
            href={`/find?service=${s.slug}`}
            className="group rounded-3xl border border-line bg-card p-6 transition hover:border-violet-400/40"
          >
            <h2 className="text-xl font-bold">{s.name}</h2>
            <p className="mt-2 text-sm text-muted">
              {(TASKS[s.slug] ?? GENERIC).slice(0, 4).join(" · ")}
            </p>
            <span className="mt-4 inline-block text-sm font-semibold text-violet-600 dark:text-violet-300 group-hover:translate-x-1 transition">
              Find {s.name.toLowerCase()}s →
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
