import Link from "next/link";

export const metadata = { title: "How it works | TargetTrace" };

const customer = [
  { t: "Pick your job", d: "Choose a trade and the exact work you need." },
  { t: "Choose your city", d: "We show you verified workers near you." },
  { t: "Leave your request", d: "Tell the chat assistant what you need and leave a phone number. Our team follows up to connect you with a worker, and you agree the work and price with them directly." },
];
const worker = [
  { t: "Register", d: "Create your profile with your trade, city and experience." },
  { t: "Submit qualifications", d: "Upload your certificates and proof of past work." },
  { t: "Get verified", d: "Our team reviews you. Once approved, customers can find you." },
];

function Col({ title, items }: { title: string; items: typeof customer }) {
  return (
    <div data-reveal className="rounded-xl border border-line bg-card p-7">
      <h2 className="text-xl">{title}</h2>
      <ol className="mt-6 divide-y divide-line">
        {items.map((s, i) => (
          <li key={s.t} className="flex gap-5 py-5 first:pt-0 last:pb-0">
            <span className="pt-0.5 font-mono text-sm text-brand-text">0{i + 1}</span>
            <div>
              <h3 className="text-base">{s.t}</h3>
              <p className="mt-1 text-[15px] text-muted">{s.d}</p>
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
      <p data-reveal className="eyebrow">How it works</p>
      <h1 data-reveal className="mt-3 text-4xl">How TargetTrace works</h1>
      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <Col title="For customers" items={customer} />
        <Col title="For workers" items={worker} />
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/find" className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand transition-colors hover:bg-brand-deep">Find a worker</Link>
        <Link href="/workers" className="rounded-lg border border-line-hi px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-card-hi">Register as a worker</Link>
      </div>
    </main>
  );
}
