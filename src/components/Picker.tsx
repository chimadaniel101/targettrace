"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { GENERIC, TASKS } from "@/lib/tasks";
import { OTHER_PLACE } from "@/lib/locations";
import Select from "./Select";

type Props = { services: { slug: string; name: string }[]; cities: string[] };

// The four trades people ask for most get a button each; every other trade is in one dropdown (not a wall of tags).
const FEATURED = ["electrician", "plumber", "general-contractor", "roofer"];

const tile = "border-2 px-4 py-3 text-left text-[15px] font-semibold transition-colors";
const tileOff = "border-ink bg-card text-fg hover:bg-card-hi";
const tileOn = "border-ink bg-brand text-on-brand";
const chip = "flex items-center gap-2 border px-3.5 py-2 text-sm transition-colors";
const chipOff = "border-line-hi bg-card text-soft hover:border-ink hover:bg-card-hi";
const chipOn = "border-ink bg-brand text-on-brand font-semibold";

export default function Picker({ services, cities }: Props) {
  const [service, setService] = useState("");
  const [tasks, setTasks] = useState<string[]>([]);
  const [picked, setCity] = useState("");
  const [typed, setTyped] = useState("");
  // "Other" lets a customer type a town that is not in the list
  const other = picked === OTHER_PLACE;
  const city = other ? typed.trim() : picked;

  const featured = FEATURED.map((slug) => services.find((s) => s.slug === slug)).filter((s): s is { slug: string; name: string } => !!s);
  const rest = services.filter((s) => !FEATURED.includes(s.slug));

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
    <div className="border-2 border-ink bg-card p-5 md:p-7">
      <Step n={1} title="What do you need?" done={!!service} />
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {featured.map((s) => (
          <button key={s.slug} onClick={() => pick(s.slug)} aria-pressed={service === s.slug} className={`${tile} ${service === s.slug ? tileOn : tileOff}`}>
            {s.name}
          </button>
        ))}
      </div>
      {rest.length > 0 && (
        <div className="mt-3 max-w-xs">
          <Select
            name="other-trade"
            value={rest.some((s) => s.slug === service) ? service : ""}
            onChange={pick}
            searchable={rest.length > 8}
            placeholder={`Another trade (${rest.length} more)`}
            options={rest.map((s) => ({ value: s.slug, label: s.name }))}
          />
        </div>
      )}

      {service && (
        <div className="animate-fade-up mt-7 border-t-2 border-dashed border-line-hi pt-5">
          <Step n={2} title={`What kind of ${chosen?.name.toLowerCase()} work?`} done={tasks.length > 0} hint="Optional. Pick any that apply" />
          <div className="mt-3 flex flex-wrap gap-2">
            {(TASKS[service] ?? GENERIC).map((t) => (
              <button key={t} onClick={() => toggle(t)} aria-pressed={tasks.includes(t)} className={`${chip} ${tasks.includes(t) ? chipOn : chipOff}`}>
                {tasks.includes(t) && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {service && (
        <div className="animate-fade-up mt-7 border-t-2 border-dashed border-line-hi pt-5">
          <Step n={3} title="Where is the job?" done={!!city} />
          <div className="mt-3 flex flex-wrap gap-2">
            {cities.map((c) => (
              <button key={c} onClick={() => setCity(c)} aria-pressed={picked === c} className={`${chip} ${picked === c ? chipOn : chipOff}`}>
                {c}
              </button>
            ))}
            <button onClick={() => setCity(OTHER_PLACE)} aria-pressed={other} className={`${chip} ${other ? chipOn : chipOff}`}>
              Somewhere else
            </button>
          </div>
          {other && (
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              maxLength={60}
              autoComplete="off"
              placeholder="Type your town or city"
              aria-label="Your town or city"
              className="mt-3 w-full border-2 border-ink bg-card px-3.5 py-2.5 text-sm text-fg outline-none placeholder:text-faint focus:border-brand sm:max-w-xs"
            />
          )}
        </div>
      )}

      <a
        href={href}
        aria-disabled={!ready}
        onClick={(e) => !ready && e.preventDefault()}
        className={`mt-7 flex items-center justify-center gap-2 border-2 border-ink px-6 py-3.5 text-[15px] font-bold transition-colors ${
          ready ? "bg-brand text-on-brand hover:bg-brand-deep" : "cursor-not-allowed bg-card-hi text-faint"
        }`}
      >
        {ready ? (
          <>
            Find {chosen?.name.toLowerCase()}s in {city}
            <ArrowRight size={17} strokeWidth={2.25} aria-hidden="true" />
          </>
        ) : service ? (
          "Choose your city to continue"
        ) : (
          "Choose a trade to get started"
        )}
      </a>
    </div>
  );
}

function Step({ n, title, done, hint }: { n: number; title: string; done: boolean; hint?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span
        className={`grid h-7 w-7 place-items-center border-2 border-ink font-mono text-xs font-medium ${
          done ? "bg-brand text-on-brand" : "bg-transparent text-fg"
        }`}
      >
        {done ? <Check size={14} strokeWidth={3} aria-label="done" /> : n}
      </span>
      <h3 className="text-[17px] font-bold text-fg">{title}</h3>
      {hint && <span className="text-xs text-faint">{hint}</span>}
    </div>
  );
}
