"use client";

import { useState } from "react";
import Link from "next/link";

const btn =
  "rounded-xl bg-gradient-to-r from-brand to-brand-deep px-5 py-3 text-sm font-bold text-on-brand transition hover:opacity-90 disabled:opacity-50";

export function ConfirmEmailButton({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/email/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const d = await res.json();
      if (!res.ok) setError(d.error ?? "Something went wrong.");
      else setDone(true);
    } catch {
      setError("Could not connect. Please try again.");
    }
    setBusy(false);
  }

  if (done) {
    return (
      <div className="space-y-4">
        <p className="rounded-xl bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
          ✓ Your email is confirmed. Thank you!
        </p>
        <Link href="/dashboard" className={`${btn} inline-block`}>Go to my account</Link>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {error && <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-500">{error}</p>}
      <button onClick={confirm} disabled={busy} className={btn}>{busy ? "Confirming…" : "Confirm my email"}</button>
    </div>
  );
}

export function ResendEmailButton() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function resend() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/email/resend", { method: "POST" });
      const d = await res.json();
      if (!res.ok) setMsg({ ok: false, text: d.error ?? "Something went wrong." });
      else setMsg({ ok: true, text: "Sent. Check your inbox (and spam folder)." });
    } catch {
      setMsg({ ok: false, text: "Could not connect." });
    }
    setBusy(false);
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <button onClick={resend} disabled={busy} className="rounded-lg border border-line-hi px-3.5 py-1.5 text-sm font-semibold hover:bg-card-hi disabled:opacity-50">
        {busy ? "Sending…" : "Resend the email"}
      </button>
      {msg && <span role="status" className={`text-sm ${msg.ok ? "text-emerald-500" : "text-red-500"}`}>{msg.text}</span>}
    </div>
  );
}
