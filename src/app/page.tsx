import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCatalog, getTradeStats } from "@/lib/db";
import { testimonials } from "@/lib/testimonials";
import Picker from "@/components/Picker";

// The four trades people ask for most. Photographs are stock images (Pexels licence), to be replaced with photos of
// real TargetTrace workers when there are some.
const FEATURED = [
  { slug: "electrician", photo: "/photos/electrician.jpg", alt: "An electrician in a hi-vis jacket working inside a service cabinet", jobs: "Panel upgrades, rewiring, EV chargers, lighting", cls: "lg:col-span-7", shape: "aspect-[16/10]", tilt: "-rotate-[0.6deg]" },
  { slug: "plumber", photo: "/photos/plumber.jpg", alt: "Hands fitting brass and steel plumbing connections", jobs: "Leaks, water heaters, drains, re-pipes", cls: "lg:col-span-5", shape: "aspect-[4/3]", tilt: "rotate-[0.5deg]" },
  { slug: "general-contractor", photo: "/photos/general-contractor.jpg", alt: "A contractor in a hi-vis vest holding a hard hat on an earthworks site", jobs: "Remodels, additions, full builds", cls: "lg:col-span-5", shape: "aspect-[4/3]", tilt: "rotate-[0.4deg]" },
  { slug: "roofer", photo: "/photos/roofer.jpg", alt: "A roofer fixing asphalt shingles with a nail gun", jobs: "Repairs, re-roofs, flashing and leaks", cls: "lg:col-span-7", shape: "aspect-[16/10]", tilt: "-rotate-[0.4deg]" },
];

const verification = [
  { t: "The worker sends their paperwork", d: "Licenses, certificates, insurance, proof of work: whatever applies to their trade, uploaded to their own account." },
  { t: "Our team reads it", d: "A person on our team reviews what was sent. If something is blurry or missing, we send it back with a note saying what to fix." },
  { t: "Then, and only then, they are listed", d: "Customers only ever see workers who passed review. Documents stay private to the worker and our team." },
  { t: "You talk to them directly", d: "Message a worker on the site. You agree the job and the price with them. We do not take a cut of the job." },
];

const dollars = (n: number) => `$${n.toLocaleString("en-US")}`;

export default async function Home() {
  const [{ services, cities }, stats] = await Promise.all([getCatalog(), getTradeStats()]);
  const nameOf = (slug: string) => services.find((s) => s.slug === slug)?.name;

  return (
    <main className="flex flex-1 flex-col">
      {/* Hero: text on the left, one big photograph on the right, a little crooked */}
      <section className="relative overflow-hidden border-b-2 border-ink">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-12 lg:grid-cols-[1.08fr_1fr] lg:gap-10 lg:pb-24 lg:pt-20">
          <div className="lg:pr-6">
            <p data-hero className="eyebrow flex items-center gap-3">
              <span className="inline-block h-2.5 w-2.5 bg-brand" aria-hidden="true" />
              California · plumbers, electricians, roofers and more
            </p>
            <h1 data-hero className="mt-6 text-[clamp(2.1rem,8.2vw,3.4rem)] font-extrabold leading-[1.02] md:text-[clamp(2.6rem,4.7vw,4.5rem)]">
              Hire tradespeople near you that{" "}
              <span className="hand-underline">
                you can trust.
                <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true">
                  <path pathLength="1" d="M4 13 C 38 4, 70 18, 112 9 S 188 3, 228 12 S 280 7, 296 11" />
                </svg>
              </span>
            </h1>
            <p data-hero className="mt-8 max-w-xl text-[18px] leading-relaxed text-soft">
              Plumbers, electricians and roofers in Los Angeles, San Diego and the Bay Area. Before anyone is listed, our team reads the licenses and certificates they upload.
            </p>
            <div data-hero className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
              <a
                href="#find"
                className="block-shadow-sm inline-flex items-center gap-2 border-2 border-ink bg-brand px-6 py-3.5 text-[15px] font-bold text-on-brand transition-transform hover:translate-x-px hover:translate-y-px"
              >
                Find a tradesperson
                <ArrowRight size={17} strokeWidth={2.25} aria-hidden="true" />
              </a>
              <Link href="/workers" className="text-[15px] font-semibold text-fg underline decoration-brand decoration-2 underline-offset-[6px] hover:text-brand-text">
                I run a trade business, list me
              </Link>
            </div>
            <p data-hero className="mt-5 text-[13px] text-faint">Free to search and message. We take no cut of your job.</p>
          </div>

          <div data-hero-photo className="relative mx-auto w-full max-w-xl px-1.5 lg:mx-0 lg:max-w-none lg:pl-4 lg:pr-3">
            <div className="block-shadow relative rotate-[1.4deg] border-2 border-ink bg-card p-2.5">
              <div className="photo-wrap aspect-[5/4]">
                <Image
                  src="/photos/hero-rebar-crew.jpg"
                  alt="Two construction workers in hard hats and hi-vis vests tying steel rebar on a building site"
                  fill
                  priority
                  sizes="(min-width: 1024px) 560px, 92vw"
                  className="photo object-cover object-[50%_40%]"
                />
              </div>
              <span className="tape -top-3 left-8 -rotate-[16deg]" aria-hidden="true" />
              <span className="tape -top-3 right-10 rotate-[12deg]" aria-hidden="true" />
            </div>
            <span className="absolute -bottom-3 left-2 -rotate-[4deg] bg-brand px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-on-brand lg:left-6">
              California only, for now
            </span>
          </div>
        </div>
      </section>

      {/* Trust bar: three plain facts, inverted so it reads as a strip across the page */}
      <section className="border-b-2 border-ink bg-ink text-bg" aria-label="What we check">
        <ul className="mx-auto grid max-w-7xl gap-y-3 px-5 py-5 text-[14px] font-semibold md:grid-cols-3 md:gap-0">
          {[
            stats.total > 0 ? `${stats.total} verified ${stats.total === 1 ? "worker" : "workers"} listed` : "Reviewed before they are listed",
            "Licenses and certificates checked by our team",
            "No referral fees",
          ].map((t, i) => (
            <li key={t} className={`flex items-center gap-3 md:px-6 ${i > 0 ? "md:border-l md:border-bg/25" : "md:pl-0"}`}>
              <span className="inline-block h-2.5 w-2.5 shrink-0 bg-brand" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
      </section>

      {/* Find: the working part of the page */}
      <section id="find" className="mx-auto w-full max-w-7xl scroll-mt-24 px-5 py-20">
        <div className="grid gap-10 lg:grid-cols-12">
          <div data-reveal className="lg:col-span-4">
            <p className="eyebrow">Start here</p>
            <h2 className="mt-3 text-3xl md:text-4xl">Tell us the job.</h2>
            <p className="mt-4 max-w-sm text-[16px] text-muted">
              Pick the trade, then the kind of work, then your town. You will see the people who have passed review in your area, and you can message them straight away.
            </p>
            <div className="ruler mt-8 hidden max-w-[16rem] lg:block" aria-hidden="true" />
          </div>
          <div data-reveal className="lg:col-span-8">
            <Picker services={services.map((s) => ({ slug: s.slug, name: s.name }))} cities={cities.map((c) => c.city)} />
          </div>
        </div>
      </section>

      {/* Four trades, big, with real numbers (or an honest "not yet") */}
      <section className="border-y-2 border-ink bg-section">
        <div className="mx-auto w-full max-w-7xl px-5 py-20">
          <div data-reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Most asked for</p>
              <h2 className="mt-3 max-w-xl text-3xl md:text-4xl">Four trades, and the people behind them</h2>
            </div>
          </div>

          <div className="mt-12 grid gap-x-8 gap-y-14 lg:grid-cols-12">
            {FEATURED.map((f) => {
              const name = nameOf(f.slug);
              if (!name) return null;
              const s = stats.byTrade[f.slug];
              return (
                <Link
                  key={f.slug}
                  href={`/find?service=${f.slug}`}
                  data-reveal
                  className={`group block ${f.cls} ${f.tilt} transition-transform duration-300 hover:rotate-0`}
                >
                  <div className="block-shadow-sm border-2 border-ink bg-card">
                    <div className={`photo-wrap ${f.shape} border-b-2 border-ink`}>
                      <Image
                        src={f.photo}
                        alt={f.alt}
                        fill
                        sizes="(min-width: 1024px) 640px, 92vw"
                        className="photo object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-5 md:p-6">
                      <div className="flex items-baseline justify-between gap-4">
                        <h3 className="text-2xl md:text-[1.7rem]">{name}</h3>
                        <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-text">
                          See them <ArrowRight size={15} strokeWidth={2.25} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                        </span>
                      </div>
                      <p className="mt-2 text-[15px] text-muted">{f.jobs}</p>
                      <dl className="mt-5 grid grid-cols-3 gap-3 border-t-2 border-dashed border-line-hi pt-4 font-mono text-[12px]">
                        <div>
                          <dt className="text-faint">Listed</dt>
                          <dd className="mt-0.5 font-medium text-fg">{s ? `${s.count} verified` : "Opening soon"}</dd>
                        </div>
                        <div>
                          <dt className="text-faint">Rating</dt>
                          <dd className="mt-0.5 font-medium text-fg">{s?.rating != null ? `${s.rating.toFixed(1)} (${s.reviews})` : "No reviews yet"}</dd>
                        </div>
                        <div>
                          <dt className="text-faint">Starting at</dt>
                          <dd className="mt-0.5 font-medium text-fg">{s?.from != null ? dollars(s.from) : "Set by each worker"}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          <details data-reveal className="group mt-14 border-t-2 border-ink pt-6">
            <summary className="flex items-center gap-2 text-[17px] font-bold text-fg hover:text-brand-text">
              <ArrowRight size={18} strokeWidth={2.5} className="chevron transition-transform" aria-hidden="true" />
              Browse all {services.length} trades
            </summary>
            <ul className="mt-6 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((s) => (
                <li key={s.slug} className="border-b border-line">
                  <Link href={`/find?service=${s.slug}`} className="flex items-center justify-between py-3 text-[15px] font-medium text-soft hover:text-brand-text">
                    {s.name}
                    <span className="font-mono text-xs text-faint">{stats.byTrade[s.slug]?.count ? `${stats.byTrade[s.slug].count} listed` : ""}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </section>

      {/* How verification works, told straight */}
      <section className="mx-auto w-full max-w-7xl px-5 py-24">
        <div className="grid gap-12 lg:grid-cols-12">
          <div data-reveal className="lg:col-span-5">
            <p className="eyebrow">What &ldquo;verified&rdquo; means here</p>
            <h2 className="mt-3 text-3xl md:text-4xl">We read the paperwork, so you don&apos;t have to.</h2>
            <p className="mt-5 max-w-md text-[15px] text-muted">
              Verified means a person on our team reviewed what the worker sent us and found it acceptable at the time. It is not a guarantee of the work, so ask for references and check the license number too.
            </p>
          </div>
          <ol className="lg:col-span-7 lg:pl-8">
            {verification.map((v, i) => (
              <li key={v.t} data-reveal className="grid grid-cols-[3.5rem_1fr] gap-4 border-t-2 border-ink py-6 first:border-t-0 first:pt-0 lg:first:border-t-2 lg:first:pt-6">
                <span className="font-display text-4xl font-extrabold leading-none text-brand-text">0{i + 1}</span>
                <div>
                  <h3 className="text-xl">{v.t}</h3>
                  <p className="mt-2 text-[15px] text-muted">{v.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Real testimonials, shown only when there are some (see src/lib/testimonials.ts) */}
      {testimonials.length > 0 && (
        <section className="border-y-2 border-ink bg-section">
          <div className="mx-auto w-full max-w-7xl px-5 py-20">
            <p data-reveal className="eyebrow">What people say</p>
            <div className="mt-8 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((t) => (
                <figure key={t.name + t.job} data-reveal className="border-l-4 border-brand pl-5">
                  <blockquote className="text-[17px] leading-relaxed text-fg">&ldquo;{t.quote}&rdquo;</blockquote>
                  <figcaption className="mt-4 text-sm text-muted">
                    <span className="font-semibold text-fg">{t.name}</span>, {t.city}. {t.job}.
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* For workers */}
      <section className="border-t-2 border-ink bg-ink text-bg">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-5 py-16 md:grid-cols-[1fr_auto] md:items-center md:gap-14">
          <div data-reveal>
            <p className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-bg/70">For tradespeople</p>
            <h2 className="mt-3 max-w-2xl text-3xl text-bg md:text-4xl">Run a trade business in California? Get found by people who need you.</h2>
            <p className="mt-4 max-w-xl text-[16px] text-bg/80">
              A free plan is available. Show your licenses and certificates, pass our review, and customers can message you directly.
            </p>
          </div>
          <div data-reveal>
            <Link
              href="/signin?mode=register"
              className="inline-flex items-center gap-2 border-2 border-bg bg-brand px-7 py-4 text-[15px] font-bold text-on-brand transition-transform hover:translate-x-px hover:translate-y-px"
            >
              List your business
              <ArrowRight size={17} strokeWidth={2.25} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
