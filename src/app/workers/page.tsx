import Link from "next/link";
import { Check } from "lucide-react";
import { PLANS, priceLabel } from "@/lib/plans";

export const metadata = { title: "For workers — TargetTrace" };

export default function ForWorkers() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-14">
      <p data-reveal className="eyebrow">For workers</p>
      <h1 data-reveal className="mt-3 max-w-2xl text-4xl md:text-5xl">
        Looking for jobs? <span className="text-brand-text">Get found.</span>
      </h1>
      <p className="mt-4 max-w-xl text-[17px] text-muted">
        Register your work, show your qualifications, and let customers come to you. Pick the plan that fits you.
      </p>

      <div className="mt-12 grid gap-5 lg:grid-cols-3">
        {PLANS.map((p) => (
          <div
            key={p.id}
            data-reveal
            className={`relative flex flex-col rounded-xl border p-7 ${
              p.highlight ? "border-brand bg-card-hi" : "border-line bg-card"
            }`}
          >
            {p.highlight && (
              <span className="absolute -top-3 left-7 rounded-md bg-brand px-2.5 py-1 text-xs font-semibold text-on-brand">
                Most popular
              </span>
            )}
            <h2 className="text-xl">{p.name}</h2>
            <p className="mt-1 text-sm text-muted">{p.tagline}</p>

            <div className="mt-5 text-3xl font-semibold tracking-tight">
              {p.price == null ? <span className="text-xl text-soft">{priceLabel(p)}</span> : priceLabel(p)}
            </div>
            <p className="mt-1 text-xs text-faint">{p.who}</p>

            <ul className="mt-6 flex-1 space-y-3 border-t border-line pt-6 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <Check size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-brand-text" aria-hidden="true" />
                  <span className="text-soft">{f}</span>
                </li>
              ))}
            </ul>

            <Link
              href={`/signin?mode=register&plan=${p.id.toLowerCase()}`}
              className={`mt-8 rounded-lg px-5 py-2.5 text-center text-sm font-semibold transition-colors ${
                p.highlight ? "bg-brand text-on-brand hover:bg-brand-deep" : "border border-line-hi hover:bg-card-hi"
              }`}
            >
              {p.id === "FREE" ? "Register for free" : p.id === "BUSINESS" ? "Register a business" : "Register as a professional"}
            </Link>
          </div>
        ))}
      </div>

      <p className="mt-8 text-center text-sm text-faint">
        Already registered?{" "}
        <Link href="/signin" className="font-medium text-fg underline underline-offset-4">Sign in</Link>
      </p>
    </main>
  );
}
