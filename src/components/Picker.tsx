"use client";

import { useState } from "react";
import { ArrowRight, Check, MapPin } from "lucide-react";
import { GENERIC, TASKS } from "@/lib/tasks";
import { TradeIcon } from "./TradeIcon";
import { OTHER_PLACE } from "@/lib/locations";

type Props = { services: { slug: string; name: string }[]; cities: string[] };

const chip = "flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm transition-colors";
const chipOff = "border-line bg-card text-soft hover:border-line-hi hover:bg-card-hi";
const chipOn = "border-brand bg-brand text-on-brand font-medium";

export default function Picker({ services, cities }: Props) {
  const [service, setService] = useState("");
  const [tasks, setTasks] = useState<string[]>([]);
  const [picked, setCity] = useState("");
  const [typed, setTyped] = useState("");
  // "Other" lets a customer type a town that is not in the list
  const other = picked === OTHER_PLACE;
  const city = other ? typed.trim() : picked;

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
    <div className="rounded-xl border border-line bg-card p-5 md:p-6">
      <Step n={1} title="What do you need?" done={!!service} />
      <div className="mt-3 flex flex-wrap gap-2">
        {services.map((s) => (
          <button
            key={s.slug}
            onClick={() => pick(s.slug)}
            aria-pressed={service === s.slug}
            className={`${chip} ${service === s.slug ? chipOn : chipOff}`}
          >
            <TradeIcon slug={s.slug} size={16} />
            {s.name}
          </button>
        ))}
      </div>

      {service && (
        <div className="animate-fade-up mt-6 border-t border-line pt-5">
          <Step n={2} title={`What kind of ${chosen?.name.toLowerCase()} work?`} done={tasks.length > 0} hint="Optional. Pick any that apply" />
          <div className="mt-3 flex flex-wrap gap-2">
            {(TASKS[service] ?? GENERIC).map((t) => (
              <button
                key={t}
                onClick={() => toggle(t)}
                aria-pressed={tasks.includes(t)}
                className={`${chip} ${tasks.includes(t) ? "border-brand bg-card-hi text-fg" : chipOff}`}
              >
                {tasks.includes(t) && <Check size={14} strokeWidth={2.25} className="text-brand-text" aria-hidden="true" />}
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {service && (
        <div className="animate-fade-up mt-6 border-t border-line pt-5">
          <Step n={3} title="Where is the job?" done={!!city} />
          <div className="mt-3 flex flex-wrap gap-2">
            {cities.map((c) => (
              <button
                key={c}
                onClick={() => setCity(c)}
                aria-pressed={city === c}
                className={`${chip} ${city === c ? chipOn : chipOff}`}
              >
                <MapPin size={14} strokeWidth={1.75} aria-hidden="true" />
                {c}
              </button>
            ))}
            <button
              onClick={() => setCity(OTHER_PLACE)}
              aria-pressed={other}
              className={`${chip} ${other ? chipOn : chipOff}`}
            >
              <MapPin size={14} strokeWidth={1.75} aria-hidden="true" />
              Other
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
              className="mt-3 w-full rounded-lg border border-line bg-card px-3.5 py-2.5 text-sm text-fg outline-none placeholder:text-faint focus:border-brand sm:max-w-xs"
            />
          )}
        </div>
      )}

      <a
        href={href}
        aria-disabled={!ready}
        onClick={(e) => !ready && e.preventDefault()}
        className={`mt-6 flex items-center justify-center gap-2 rounded-lg px-6 py-3.5 text-[15px] font-semibold transition-colors ${
          ready ? "bg-brand text-on-brand hover:bg-brand-deep" : "cursor-not-allowed bg-card-hi text-faint"
        }`}
      >
        {ready ? (
          <>
            Find {chosen?.name.toLowerCase()}s in {city}
            <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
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
        className={`grid h-6 w-6 place-items-center rounded-md font-mono text-xs ${
          done ? "bg-brand text-on-brand" : "border border-line-hi text-muted"
        }`}
      >
        {done ? <Check size={13} strokeWidth={2.5} aria-label="done" /> : n}
      </span>
      <h3 className="text-[15px] font-semibold text-fg">{title}</h3>
      {hint && <span className="text-xs text-faint">{hint}</span>}
    </div>
  );
}
