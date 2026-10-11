"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const input =
  "w-full rounded-lg border border-line bg-card px-3.5 py-2.5 text-sm text-fg outline-none placeholder:text-faint focus:border-brand";

async function post(body: unknown) {
  const res = await fetch("/api/admin/payments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const d = await res.json().catch(() => ({}));
  return res.ok ? "" : (d.error ?? "Something went wrong.");
}

export function RecordPayment() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true);
    setError("");
    const err = await post({ email: f.get("email"), amount: f.get("amount"), reference: f.get("reference"), note: f.get("note") });
    setBusy(false);
    if (err) return setError(err);
    form.reset();
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <input name="email" type="email" required placeholder="Worker's email" aria-label="Worker's email" className={input} />
      <input name="amount" required inputMode="numeric" placeholder="Amount ($)" aria-label="Amount in US dollars" className={input} />
      <input name="reference" placeholder="Reference (optional)" aria-label="Reference" maxLength={100} className={input} />
      <input name="note" placeholder="Note (optional)" aria-label="Note" maxLength={300} className={input} />
      <div className="sm:col-span-2 lg:col-span-4">
        {error && <p role="alert" className="mb-3 rounded-lg bg-red-500/10 px-3.5 py-2.5 text-sm text-red-500">{error}</p>}
        <button disabled={busy} className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand transition-colors hover:bg-brand-deep disabled:opacity-50">
          {busy ? "Saving…" : "Record payment"}
        </button>
      </div>
    </form>
  );
}

export function VoidPayment({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => {
        if (!confirm("Void this payment? It will stop counting towards income.")) return;
        setBusy(true);
        const err = await post({ action: "void", id });
        setBusy(false);
        if (err) alert(err);
        else router.refresh();
      }}
      className="text-xs font-medium text-red-500 hover:underline disabled:opacity-50"
    >
      Void
    </button>
  );
}
