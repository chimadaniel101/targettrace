import Link from "next/link";

export const metadata = { title: "How it works — BuildLink" };

const customer = [
  { t: "Pick your job", d: "Choose a trade and the exact work you need." },
  { t: "Choose your city", d: "We show you qualified workers near you." },
  { t: "Get it done", d: "Contact the worker you like and agree the work." },
];
const worker = [
  { t: "Register", d: "Create your profile with your trade, city and experience." },
  { t: "Submit qualifications", d: "Upload your certificates and proof of past work." },
  { t: "Get verified", d: "Our team reviews you. Once approved, customers can find you." },
];

function Col({ title, items, tone }: { title: string; items: typeof customer; tone: string }) {
  return (
    <div className="rounded-3xl border border-line bg-card p-7">
      <h2 className="text-2xl font-bold">{title}</h2>
      <ol className="mt-6 space-y-6">
        {items.map((s, i) => (
          <li key={s.t} className="flex gap-4">
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-bold ${tone}`}>{i + 1}</span>
            <div>
              <h3 className="font-semibold">{s.t}</h3>
              <p className="text-muted">{s.d}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function HowItWorks() {
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-14">
      <h1 className="text-4xl font-black tracking-tight md:text-5xl">How BuildLink works</h1>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Col title="For customers" items={customer} tone="bg-violet-500/25 text-violet-700 dark:text-violet-200" />
        <Col title="For workers" items={worker} tone="bg-emerald-500/25 text-emerald-700 dark:text-emerald-200" />
      </div>
      <div className="mt-10 flex gap-3">
        <Link href="/find" className="rounded-xl bg-fg px-5 py-3 font-semibold text-bg hover:opacity-90">Find a worker</Link>
        <Link href="/workers" className="rounded-xl border border-line-hi px-5 py-3 font-semibold hover:bg-card-hi">Register as a worker</Link>
      </div>
    </main>
  );
}
