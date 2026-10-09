"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PasskeyForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/admin/passkey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passkey: f.get("passkey") }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setError(d.error ?? "Something went wrong.");
      else router.push("/admin/reports");
    } catch {
      setError("Could not connect. Please try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="passkey" className="mb-1.5 block text-sm font-medium">Passkey</label>
        <input
          id="passkey"
          name="passkey"
          type="password"
          autoComplete="off"
          required
          autoFocus
          className="w-full rounded-lg border border-line bg-card px-3.5 py-2.5 text-sm text-fg outline-none focus:border-brand"
        />
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3.5 py-2.5 text-sm text-red-500">{error}</p>}
      <button disabled={busy} className="w-full rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand transition-colors hover:bg-brand-deep disabled:opacity-50">
        {busy ? "Checking…" : "Unlock reports"}
      </button>
    </form>
  );
}

export function LockButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/admin/passkey", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ logout: true }) });
        router.push("/admin");
        router.refresh();
      }}
      className="rounded-lg border border-line-hi px-4 py-2 text-sm font-medium transition-colors hover:bg-card-hi"
    >
      Lock reports
    </button>
  );
}