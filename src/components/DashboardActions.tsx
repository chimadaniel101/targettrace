"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import QualificationPicker from "./QualificationPicker";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/logout", { method: "POST" });
        router.push("/");
        router.refresh();
      }}
      className="rounded-xl border border-line-hi px-4 py-2 text-sm font-semibold hover:bg-card-hi"
    >
      Sign out
    </button>
  );
}

export function UploadForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [round, setRound] = useState(0); // changes after each upload so the picker starts empty again

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/qualifications", { method: "POST", body: new FormData(formEl) });
      const d = await res.json();
      if (!res.ok) setMsg({ ok: false, text: d.error ?? "Upload failed." });
      else {
        const problems = d.problems?.length ? ` ${d.problems.join(" ")}` : "";
        setMsg({ ok: d.saved > 0, text: `${d.saved} file${d.saved === 1 ? "" : "s"} uploaded.${problems}` });
        formEl.reset();
        setRound((n) => n + 1);
        router.refresh();
      }
    } catch {
      setMsg({ ok: false, text: "Could not connect. Please try again." });
    }
    setBusy(false);
  }

  const field = "rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm text-fg outline-none focus:border-brand";
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr_auto]">
        <QualificationPicker key={round} required idPrefix="dash-doc" />
        <input
          name="files"
          type="file"
          required
          accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
          className={`${field} file:mr-3 file:rounded-lg file:border-0 file:bg-card-hi file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-fg`}
          aria-label="Document file"
        />
        <button disabled={busy} className="rounded-xl bg-brand hover:bg-brand-deep px-5 py-2.5 text-sm font-bold text-on-brand disabled:opacity-50">
          {busy ? "Uploading…" : "Upload"}
        </button>
      </div>
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-emerald-500" : "text-red-500"}`}>{msg.text}</p>}
    </form>
  );
}
