import Link from "next/link";
import { PLANS, priceLabel } from "@/lib/plans";

export const metadata = { title: "For workers — BuildLink" };

export default function ForWorkers() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-14">
      <h1 className="max-w-2xl text-4xl font-black tracking-tight md:text-6xl">
        Looking for jobs?{" "}
        <span className="bg-gradient-to-r from-violet-400 to-orange-300 bg-clip-text text-transparent">Get found.</span>
      </h1>
      <p className="mt-4 max-w-xl text-lg text-muted">
        Register your work, show your qualifications, and let customers come to you. Pick the plan that fits you.
      </p>

      <div className="mt-12 grid gap-5 lg:grid-cols-3">
        {PLANS.map((p) => (
          <div
            key={p.id}
            className={`relative flex flex-col rounded-3xl border p-7 ${
              p.highlight ? "border-violet-400/60 bg-card-hi shadow-xl shadow-violet-500/10" : "border-line bg-card"
            }`}
          >
            {p.highlight && (
              <span className="absolute -top-3 left-7 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-3 py-1 text-xs font-bold text-white">
                Most popular
              </span>
            )}
            <h2 className="text-2xl font-bold">{p.name}</h2>
            <p className="mt-1 text-sm text-muted">{p.tagline}</p>

            <div className="mt-5 text-3xl font-black">
              {p.price == null ? <span className="text-xl font-bold text-soft">{priceLabel(p)}</span> : priceLabel(p)}
            </div>
            <p className="mt-1 text-xs text-faint">{p.who}</p>

            <ul className="mt-6 flex-1 space-y-3 text-sm">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2.5">
                  <span className="text-emerald-500">✓</span>
                  <span className="text-soft">{f}</span>
                </li>
              ))}
            </ul>

            <Link
              href={`/signin?mode=register&plan=${p.id.toLowerCase()}`}
              className={`mt-8 rounded-xl px-5 py-3 text-center font-bold transition ${
                p.highlight
                  ? "bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white hover:opacity-90"
                  : "border border-line-hi hover:bg-card-hi"
              }`}
            >
              {p.id === "FREE" ? "Register for free" : p.id === "BUSINESS" ? "Register a business" : "Register as a professional"}
            </Link>
          </div>
        ))}
      </div>

      <p className="mt-6 text-center text-sm text-faint">
        Already registered?{" "}
        <Link href="/signin" className="font-semibold text-fg underline underline-offset-4">Sign in</Link>
      </p>
    </main>
  );
}
