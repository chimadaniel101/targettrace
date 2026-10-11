import Link from "next/link";
import { ArrowRight, BadgeCheck, MapPin, MessageSquare, Target } from "lucide-react";
import { getCatalog } from "@/lib/db";
import Picker from "@/components/Picker";
import { TradeIcon } from "@/components/TradeIcon";

const reasons = [
  { icon: BadgeCheck, t: "Verified workers", d: "Every worker submits qualifications, and our team reviews them before the profile appears in search." },
  { icon: Target, t: "An exact match", d: "Choose the trade, the type of job and your city. You only see people who do that work." },
  { icon: MapPin, t: "Local to you", d: "Workers are listed by city, so the person you contact can actually get to your site." },
  { icon: MessageSquare, t: "Support around the clock", d: "Ask the chat assistant anything. A member of the team can take over when you need a person." },
];

const steps = [
  { t: "Pick the job", d: "Choose a trade and, if you like, the exact kind of work you need done." },
  { t: "Choose your city", d: "We list the verified workers who cover that city, with experience and starting prices." },
  { t: "Leave your request", d: "Tell the chat assistant what you need and leave a phone number. Our team follows up to connect you with a worker, and you agree the scope and price with them directly." },
];

export default async function Home() {
  const { services, cities } = await getCatalog();

  return (
    <main className="flex flex-1 flex-col">
      {/* Hero */}
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-6xl items-start gap-12 px-5 pb-16 pt-14 md:grid-cols-[1fr_1.05fr] md:gap-14 md:pb-24 md:pt-20">
          <div>
            <p data-reveal className="eyebrow">Construction marketplace · California</p>
            <h1 data-reveal className="mt-5 text-4xl leading-[1.1] md:text-[3.25rem]">
              Hire verified tradespeople <span className="text-brand-text">in your city.</span>
            </h1>
            <p data-reveal className="mt-5 max-w-md text-[17px] text-muted">
              Tell us what you need built or fixed. We show you plumbers, electricians, masons, engineers and more whose qualifications have been checked.
            </p>
            <dl data-reveal className="mt-9 grid max-w-md grid-cols-3 border-t border-line pt-5 text-sm">
              {[
                ["Checked", "Qualifications reviewed"],
                ["Free", "To search and contact"],
                ["Local", "Listed by city"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="font-semibold text-fg">{k}</dt>
                  <dd className="mt-0.5 text-[13px] text-muted">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div data-reveal>
            <Picker services={services.map((s) => ({ slug: s.slug, name: s.name }))} cities={cities.map((c) => c.city)} />
          </div>
        </div>
      </section>

      {/* Trades */}
      <section className="mx-auto w-full max-w-6xl px-5 py-20">
        <div data-reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Trades</p>
            <h2 className="mt-3 text-3xl">Every skill your project needs</h2>
          </div>
          <Link href="/services" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-text hover:underline">
            All services <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <ul data-reveal className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
          {services.slice(0, 8).map((s) => (
            <li key={s.slug} className="bg-card">
              <Link
                href={`/find?service=${s.slug}`}
                className="flex h-full items-center gap-3 px-5 py-5 text-[15px] font-medium transition-colors hover:bg-card-hi"
              >
                <TradeIcon slug={s.slug} size={20} className="text-brand-text" />
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Why */}
      <section className="border-y border-line bg-section">
        <div className="mx-auto w-full max-w-6xl px-5 py-20">
          <p data-reveal className="eyebrow">Why TargetTrace</p>
          <h2 data-reveal className="mt-3 max-w-xl text-3xl">Built around trust, so you can hire with less guesswork</h2>
          <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-2">
            {reasons.map((r) => (
              <div key={r.t} data-reveal className="bg-card p-7">
                <r.icon size={22} strokeWidth={1.75} className="text-brand-text" aria-hidden="true" />
                <h3 className="mt-4 text-lg">{r.t}</h3>
                <p className="mt-2 text-[15px] text-muted">{r.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto w-full max-w-6xl px-5 py-20">
        <p data-reveal className="eyebrow">How it works</p>
        <h2 data-reveal className="mt-3 text-3xl">Three steps from problem to person</h2>
        <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map((s, i) => (
            <li key={s.t} data-reveal className="border-t border-line-hi pt-5">
              <span className="font-mono text-sm text-brand-text">0{i + 1}</span>
              <h3 className="mt-3 text-lg">{s.t}</h3>
              <p className="mt-2 text-[15px] text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
