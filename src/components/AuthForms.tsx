"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PLANS } from "@/lib/plans";
import { MapPin } from "lucide-react";
import { OTHER_PLACE } from "@/lib/locations";
import { TradeIcon } from "./TradeIcon";
import Select from "./Select";
import QualificationPicker from "./QualificationPicker";

type Mode = "signin" | "customer" | "register";
type Props = {
  services: { slug: string; name: string }[];
  cities: string[];
  initialMode: Mode;
  initialPlan: string;
  next: string | null; // where to go after signing in (a path on this site)
};

const TABS: { mode: Mode; label: string }[] = [
  { mode: "signin", label: "Sign in" },
  { mode: "customer", label: "Join as a customer" },
  { mode: "register", label: "Join as a worker" },
];

const input =
  "w-full rounded-lg border border-line bg-card px-3.5 py-2.5 text-sm text-fg outline-none placeholder:text-faint focus:border-brand";
const label = "mb-1.5 block text-sm font-medium";
const btn =
  "w-full rounded-lg bg-brand hover:bg-brand-deep px-5 py-3 font-bold text-on-brand transition hover:opacity-90 disabled:opacity-50";

export default function AuthForms({ services, cities, initialMode, initialPlan, next }: Props) {
  const [mode, setMode] = useState<Mode>(initialMode);
  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-6 grid grid-cols-3 gap-1 rounded-lg border border-line bg-card p-1 text-sm font-semibold">
        {TABS.map((t) => (
          <button
            key={t.mode}
            onClick={() => setMode(t.mode)}
            aria-pressed={mode === t.mode}
            className={`rounded-md px-2 py-2.5 leading-tight transition-colors sm:px-4 ${mode === t.mode ? "bg-brand text-on-brand" : "text-muted hover:text-fg"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {mode === "signin" ? (
        <SignIn next={next} />
      ) : mode === "customer" ? (
        <CustomerRegister next={next} />
      ) : (
        <Register services={services} cities={cities} initialPlan={initialPlan} />
      )}
    </div>
  );
}

function CustomerRegister({ next }: { next: string | null }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/register-customer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: f.get("name"), email: f.get("email"), password: f.get("password") }),
      });
      const d = await res.json();
      if (!res.ok) setError(d.error ?? "Could not create your account.");
      else {
        router.push(next ?? "/messages");
        router.refresh();
        return;
      }
    } catch {
      setError("Could not connect. Please try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-line bg-card p-6">
      <div>
        <h1 className="text-2xl font-semibold">Create a customer account</h1>
        <p className="mt-1 text-sm text-muted">A free account lets you message verified workers and keep your conversations in one place.</p>
      </div>
      <div>
        <label className={label} htmlFor="cust-name">Full name</label>
        <input id="cust-name" name="name" autoComplete="name" required maxLength={100} className={input} />
      </div>
      <div>
        <label className={label} htmlFor="cust-email">Email</label>
        <input id="cust-email" name="email" type="email" autoComplete="email" required className={input} />
      </div>
      <div>
        <label className={label} htmlFor="cust-password">Password</label>
        <input id="cust-password" name="password" type="password" autoComplete="new-password" required minLength={8} placeholder="At least 8 characters" className={input} />
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-500/10 px-3.5 py-2.5 text-sm text-red-500">{error}</p>}
      <button disabled={busy} className={btn}>{busy ? "Creating your account…" : "Create account"}</button>
      <p className="text-center text-xs text-faint">
        By creating an account you agree to our <Link href="/terms" className="underline underline-offset-2">terms</Link> and{" "}
        <Link href="/privacy" className="underline underline-offset-2">privacy policy</Link>.
      </p>
    </form>
  );
}

function SignIn({ next }: { next: string | null }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: f.get("email"), password: f.get("password") }),
      });
      const d = await res.json();
      if (!res.ok) setError(d.error ?? "Could not sign in.");
      else {
        // back to where they were going; otherwise customers land on their messages and staff in the staff area
        router.push(next ?? (d.role === "CUSTOMER" ? "/messages" : d.role === "ADMIN" || d.role === "OPERATOR" ? "/staff" : "/dashboard"));
        router.refresh();
        return;
      }
    } catch {
      setError("Could not connect. Please try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-xl border border-line bg-card p-6">
      <h1 className="text-2xl font-semibold">Welcome back</h1>
      <div>
        <label className={label} htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className={input} />
      </div>
      <div>
        <label className={label} htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={input} />
        <Link href="/forgot-password" className="mt-2 inline-block text-sm font-semibold text-brand-text hover:underline">
          Forgot your password?
        </Link>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-500/10 px-3.5 py-2.5 text-sm text-red-500">{error}</p>}
      <button disabled={busy} className={btn}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

function Register({ services, cities, initialPlan }: Pick<Props, "services" | "cities"> & { initialPlan: string }) {
  const router = useRouter();
  const [plan, setPlan] = useState(PLANS.some((p) => p.id.toLowerCase() === initialPlan) ? initialPlan.toUpperCase() : "FREE");
  const [rows, setRows] = useState([0]);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [city, setCity] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const raw = new FormData(e.currentTarget);
    // keep only real uploads; empty file inputs are skipped
    const form = new FormData();
    for (const [k, v] of raw.entries()) {
      if (k === "files" || k === "label" || k.startsWith("_")) continue;
      form.append(k, v);
    }
    const labels = raw.getAll("label");
    raw.getAll("files").forEach((v, i) => {
      if (v instanceof File && v.size > 0) {
        form.append("label", String(labels[i] ?? ""));
        form.append("files", v);
      }
    });
    form.set("plan", plan);
    try {
      const res = await fetch("/api/register", { method: "POST", body: form });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error ?? "Could not create your account.");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        if (d.problems?.length) setNotes(d.problems);
        router.push(d.problems?.length ? "/dashboard?upload=problems" : "/dashboard?welcome=1");
        router.refresh();
      }
    } catch {
      setError("Could not connect. Please try again.");
    }
    setBusy(false);
  }

  const isBusiness = plan === "BUSINESS";

  return (
    <form onSubmit={submit} className="space-y-8">
      {error && <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-500">{error}</p>}
      {notes.length > 0 && <p className="text-sm text-amber-500">{notes.join(" ")}</p>}

      <section className="rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold">1. Choose your plan</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {PLANS.map((p) => (
            <button
              type="button"
              key={p.id}
              onClick={() => setPlan(p.id)}
              aria-pressed={plan === p.id}
              className={`rounded-lg border p-4 text-left transition-colors ${
                plan === p.id ? "border-brand bg-card-hi" : "border-line hover:border-line-hi"
              }`}
            >
              <div className="font-bold">{p.name}</div>
              <div className="mt-1 text-xs text-muted">{p.tagline}</div>
              <div className="mt-2 text-xs font-semibold text-faint">{p.price === 0 ? "Free" : "Pricing coming soon"}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold">2. Your account</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="name">Full name</label>
            <input id="name" name="name" autoComplete="name" required maxLength={100} className={input} />
          </div>
          <div>
            <label className={label} htmlFor="phone">Phone number</label>
            <input id="phone" name="phone" type="tel" autoComplete="tel" required placeholder="(415) 555-0132" className={input} />
          </div>
          <div>
            <label className={label} htmlFor="reg-email">Email</label>
            <input id="reg-email" name="email" type="email" autoComplete="email" required className={input} />
          </div>
          <div>
            <label className={label} htmlFor="reg-password">Password</label>
            <input id="reg-password" name="password" type="password" autoComplete="new-password" required minLength={8} placeholder="At least 8 characters" className={input} />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-line bg-card p-6">
        <h2 className="text-xl font-semibold">3. Your work</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="service">Your trade</label>
            <Select
              id="service"
              name="service"
              required
              placeholder="Choose your trade"
              searchable
              options={services.map((s) => ({ value: s.slug, label: s.name, icon: <TradeIcon slug={s.slug} size={16} /> }))}
            />
          </div>
          <div>
            <label className={label} htmlFor="city">Town or city you work in</label>
            <Select
              id="city"
              name="city"
              required
              searchable
              placeholder="Choose your town"
              onChange={setCity}
              options={[
                ...cities.map((c) => ({ value: c, label: c, icon: <MapPin size={16} strokeWidth={1.75} aria-hidden="true" /> })),
                { value: OTHER_PLACE, label: "Other (type your own)", icon: <MapPin size={16} strokeWidth={1.75} aria-hidden="true" /> },
              ]}
            />
            {city === OTHER_PLACE && (
              <input
                name="cityOther"
                required
                maxLength={60}
                autoComplete="off"
                placeholder="Type your town or city, e.g. Fresno"
                aria-label="Your town or city"
                className={`${input} mt-2`}
              />
            )}
          </div>
          <div>
            <label className={label} htmlFor="yearsExp">Years of experience</label>
            <input id="yearsExp" name="yearsExp" type="number" min={0} max={60} defaultValue={0} className={input} />
          </div>
          <div>
            <label className={label} htmlFor="priceFrom">Typical starting price ($)</label>
            <input id="priceFrom" name="priceFrom" inputMode="numeric" placeholder="e.g. 85" className={input} />
          </div>
          {isBusiness && (
            <>
              <div>
                <label className={label} htmlFor="businessName">Business name</label>
                <input id="businessName" name="businessName" required maxLength={120} className={input} />
              </div>
              <div>
                <label className={label} htmlFor="rcNumber">Business license or entity number</label>
                <input id="rcNumber" name="rcNumber" maxLength={40} placeholder="e.g. CSLB license no." className={input} />
              </div>
            </>
          )}
        </div>
        <div>
          <label className={label} htmlFor="bio">About your work</label>
          <textarea id="bio" name="bio" rows={3} maxLength={1000} placeholder="What you do, the kind of jobs you take on…" className={input} />
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-line bg-card p-6">
        <div>
          <h2 className="text-xl font-semibold">4. Your qualifications</h2>
          <p className="mt-1 text-sm text-muted">
            Certificates, licences, ID or photos of past work. PDF, JPG or PNG, up to 5 MB each. Only you and the TargetTrace team can see them. You can also add them later.
          </p>
        </div>
        {rows.map((r) => (
          <div key={r} className="grid gap-3 sm:grid-cols-[1fr_1.2fr]">
            <QualificationPicker idPrefix={`reg-doc-${r}`} />
            <input name="files" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" className={`${input} file:mr-3 file:rounded-lg file:border-0 file:bg-card-hi file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-fg`} aria-label="Document file" />
          </div>
        ))}
        {rows.length < 5 && (
          <button type="button" onClick={() => setRows((r) => [...r, r.length])} className="text-sm font-semibold text-brand-text hover:underline">
            + Add another document
          </button>
        )}
        <p className="text-xs text-faint">
          {plan === "FREE"
            ? "The Free plan lets you upload qualifications at no cost."
            : "Pricing for this plan hasn't been set yet, so you can register and upload now. You'll be told before any charge."}
        </p>
      </section>

      <p className="text-sm text-muted">
        By creating an account you agree to our <Link href="/terms" className="font-medium text-brand-text underline underline-offset-4">terms</Link> and confirm you have read our <Link href="/privacy" className="font-medium text-brand-text underline underline-offset-4">privacy policy</Link>.
      </p>
      <button disabled={busy} className={btn}>{busy ? "Creating your account…" : "Create my account"}</button>
    </form>
  );
}
