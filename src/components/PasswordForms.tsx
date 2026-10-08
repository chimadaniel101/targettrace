"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const input =
  "w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm text-fg outline-none placeholder:text-faint focus:border-violet-400";
const label = "mb-1.5 block text-sm font-semibold";
const btn =
  "w-full rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 py-3 font-bold text-white transition hover:opacity-90 disabled:opacity-50";

export function ForgotForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    try {
      const res = await fetch("/api/password/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const d = await res.json();
      if (!res.ok) setError(d.error ?? "Something went wrong.");
      else setSentTo(email);
    } catch {
      setError("Could not connect. Please try again.");
    }
    setBusy(false);
  }

  if (sentTo) {
    return (
      <div className="space-y-4 rounded-3xl border border-line bg-card p-6">
        <h1 className="text-2xl font-black">Check your email</h1>
        <p className="text-sm text-muted">
          If <strong className="text-fg">{sentTo}</strong> has a BuildLink account, we&apos;ve sent a link to reset the password. It works for 60 minutes and can only be used once.
        </p>
        <p className="text-sm text-muted">Nothing arrived? Check your spam folder, or try again in a few minutes.</p>
        <Link href="/signin" className="inline-block text-sm font-semibold text-violet-500 hover:underline">← Back to sign in</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-line bg-card p-6">
      <div>
        <h1 className="text-2xl font-black">Forgot your password?</h1>
        <p className="mt-1 text-sm text-muted">Enter your email and we&apos;ll send you a link to choose a new one.</p>
      </div>
      <div>
        <label className={label} htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className={input} />
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-500/10 px-3.5 py-2.5 text-sm text-red-500">{error}</p>}
      <button disabled={busy} className={btn}>{busy ? "Sending…" : "Send reset link"}</button>
      <Link href="/signin" className="block text-center text-sm font-semibold text-muted hover:text-fg">← Back to sign in</Link>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password") ?? "");
    if (password !== String(f.get("confirm") ?? "")) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const d = await res.json();
      if (!res.ok) setError(d.error ?? "Something went wrong.");
      else router.push(d.role === "ADMIN" || d.role === "OPERATOR" ? "/staff" : "/dashboard");
    } catch {
      setError("Could not connect. Please try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-4 rounded-3xl border border-line bg-card p-6">
      <div>
        <h1 className="text-2xl font-black">Choose a new password</h1>
        <p className="mt-1 text-sm text-muted">You&apos;ll be signed in, and signed out everywhere else.</p>
      </div>
      <div>
        <label className={label} htmlFor="password">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} placeholder="At least 8 characters" className={input} />
      </div>
      <div>
        <label className={label} htmlFor="confirm">Type it again</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required minLength={8} className={input} />
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-500/10 px-3.5 py-2.5 text-sm text-red-500">{error}</p>}
      <button disabled={busy} className={btn}>{busy ? "Saving…" : "Save new password"}</button>
    </form>
  );
}
