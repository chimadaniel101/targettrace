"use client";

import { useState } from "react";
import { GENERIC, TASKS } from "@/lib/tasks";

const icons: Record<string, string> = {
  plumber: "🚰", electrician: "💡", mason: "🧱", carpenter: "🪚", welder: "🔥",
  painter: "🎨", tiler: "◻️", roofer: "🏠", "hvac-technician": "❄️",
  architect: "📐", engineer: "⚙️", "quantity-surveyor": "📊",
  "interior-worker": "🛋️", "general-contractor": "🏗️",
};

type Props = { services: { slug: string; name: string }[]; cities: string[] };

export default function Picker({ services, cities }: Props) {
  const [service, setService] = useState("");
  const [tasks, setTasks] = useState<string[]>([]);
  const [city, setCity] = useState("");

  const pick = (slug: string) => {
    setService(slug);
    setTasks([]);
  };
  const toggle = (t: string) =>
    setTasks((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));

  const ready = service && city;
  const href = ready
    ? `/find?${new URLSearchParams({ service, city, ...(tasks.length && { q: tasks.join(", ") }) })}`
    : "#";
  const chosen = services.find((s) => s.slug === service);

  return (
    <div className="rounded-3xl border border-line bg-card p-5 shadow-2xl backdrop-blur-xl md:p-7">
      {/* Step 1 */}
      <Step n={1} title="What do you need?" done={!!service} />
      <div className="mt-3 flex flex-wrap gap-2">
        {services.map((s) => (
          <button
            key={s.slug}
            onClick={() => pick(s.slug)}
            className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
              service === s.slug
                ? "border-transparent bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-lg shadow-violet-500/30"
                : "border-line-hi text-soft hover:border-line-hi hover:text-fg"
            }`}
          >
            <span>{icons[s.slug] ?? "🔧"}</span>
            {s.name}
          </button>
        ))}
      </div>

      {/* Step 2 */}
      {service && (
        <div className="animate-fade-up mt-6">
          <Step n={2} title={`What kind of ${chosen?.name.toLowerCase()} work?`} done={tasks.length > 0} hint="Pick any that apply" />
          <div className="mt-3 flex flex-wrap gap-2">
            {(TASKS[service] ?? GENERIC).map((t) => (
              <button
                key={t}
                onClick={() => toggle(t)}
                className={`rounded-xl border px-3.5 py-2 text-sm transition ${
                  tasks.includes(t)
                    ? "border-violet-400 bg-violet-500/20 text-fg"
                    : "border-line bg-card text-soft hover:border-line-hi"
                }`}
              >
                {tasks.includes(t) ? "✓ " : "+ "}
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 3 */}
      {service && (
        <div className="animate-fade-up mt-6">
          <Step n={3} title="Where is the job?" done={!!city} />
          <div className="mt-3 flex flex-wrap gap-2">
            {cities.map((c) => (
              <button
                key={c}
                onClick={() => setCity(c)}
                className={`rounded-xl border px-4 py-2 text-sm transition ${
                  city === c
                    ? "border-emerald-400 bg-emerald-500/20 text-fg"
                    : "border-line bg-card text-soft hover:border-line-hi"
                }`}
              >
                📍 {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* CTA */}
      <a
        href={href}
        aria-disabled={!ready}
        onClick={(e) => !ready && e.preventDefault()}
        className={`mt-7 flex items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold transition ${
          ready
            ? "bg-gradient-to-r from-violet-500 via-fuchsia-500 to-orange-400 text-white shadow-xl shadow-fuchsia-500/25 hover:scale-[1.01]"
            : "cursor-not-allowed bg-card text-faint"
        }`}
      >
        {ready
          ? `Find ${chosen?.name.toLowerCase()}s in ${city} →`
          : service
            ? "Choose your city to continue"
            : "Choose a trade to get started"}
      </a>
    </div>
  );
}

function Step({ n, title, done, hint }: { n: number; title: string; done: boolean; hint?: string }) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${
          done ? "bg-emerald-400 text-zinc-950" : "bg-card-hi text-soft"
        }`}
      >
        {done ? "✓" : n}
      </span>
      <h3 className="font-semibold text-fg">{title}</h3>
      {hint && <span className="text-xs text-faint">{hint}</span>}
    </div>
  );
}
