import { getCatalog } from "@/lib/db";
import Picker from "@/components/Picker";

const features = [
  { i: "🛡️", t: "Verified workers", d: "Every worker submits their qualifications and is checked before they appear in search.", span: "md:col-span-2" },
  { i: "🎯", t: "Exact match", d: "Choose the trade, the type of job and your city. No scrolling through the wrong people.", span: "" },
  { i: "💬", t: "24/7 support chat", d: "Get help any time. A real person steps in when you need one.", span: "" },
  { i: "📍", t: "Local to you", d: "Workers in your own city, so they can actually show up.", span: "md:col-span-2" },
];

const steps = [
  { t: "Pick your job", d: "Choose a trade and the exact work you need." },
  { t: "Choose your city", d: "We show you qualified workers near you." },
  { t: "Get it done", d: "Contact the worker you like and agree the work." },
];

export default async function Home() {
  const { services, cities } = await getCatalog();
  const names = services.map((s) => s.name);

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      {/* background glow */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[700px]">
        <div className="bg-grid absolute inset-0" />
        <div className="absolute -top-40 left-1/4 h-[500px] w-[500px] rounded-full bg-glow-a blur-[120px]" />
        <div className="absolute -top-20 right-1/4 h-[400px] w-[400px] rounded-full bg-glow-b blur-[120px]" />
      </div>

      {/* Hero */}
      <section id="start" className="relative">
        <div className="mx-auto grid max-w-6xl items-start gap-12 px-5 pb-20 pt-16 md:grid-cols-[1.05fr_1fr] md:pt-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs text-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Now onboarding workers in Nigeria
            </span>
            <h1 className="mt-6 text-5xl font-black leading-[1.05] tracking-tight md:text-7xl">
              Build it with the{" "}
              <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-orange-300 bg-clip-text text-transparent">
                right hands.
              </span>
            </h1>
            <p className="mt-6 max-w-md text-lg text-muted">
              Tell us what you need built or fixed. We&apos;ll show you qualified plumbers, electricians, masons, architects and more.
            </p>
            <div className="mt-8 flex flex-wrap gap-6 text-sm text-muted">
              <span>✓ Verified</span>
              <span>✓ Free to search</span>
              <span>✓ Local to you</span>
            </div>
          </div>

          <div className="animate-fade-up [animation-delay:120ms]">
            <Picker services={services.map((s) => ({ slug: s.slug, name: s.name }))} cities={cities.map((c) => c.city)} />
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="relative border-y border-line bg-card py-4">
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap text-sm font-medium text-faint">
          {[...names, ...names].map((n, i) => (
            <span key={i} className="flex items-center gap-10">
              {n} <span className="text-violet-500">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* Features bento */}
      <section id="why" className="relative mx-auto w-full max-w-6xl px-5 py-24">
        <h2 className="max-w-xl text-4xl font-black tracking-tight md:text-5xl">Built for trust, made for speed.</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.t}
              className={`${f.span} group rounded-3xl border border-line bg-card p-7 transition hover:border-violet-400/40`}
            >
              <div className="text-3xl">{f.i}</div>
              <h3 className="mt-5 text-xl font-bold">{f.t}</h3>
              <p className="mt-2 text-muted">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="relative mx-auto w-full max-w-6xl px-5 pb-24">
        <h2 className="text-4xl font-black tracking-tight md:text-5xl">Three steps. That&apos;s it.</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <div key={s.t} className="relative rounded-3xl border border-line p-7">
              <div className="bg-gradient-to-br from-violet-400 to-fuchsia-400 bg-clip-text text-6xl font-black text-transparent">
                0{i + 1}
              </div>
              <h3 className="mt-4 text-xl font-bold">{s.t}</h3>
              <p className="mt-2 text-muted">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto border-t border-line py-8 text-center text-sm text-faint">
        © BuildLink. All rights reserved.
      </footer>
    </div>
  );
}
