"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = { workerId: string; verification: string; suspended: boolean; isAdmin: boolean; fileCount: number; emailVerified: boolean };

export default function WorkerReviewActions({ workerId, verification, suspended, isAdmin, fileCount, emailVerified }: Props) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function act(action: string, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/staff/workers/${workerId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note }),
      });
      const d = await res.json();
      if (!res.ok) setMsg({ ok: false, text: d.error ?? "Something went wrong." });
      else {
        setNote("");
        setMsg({ ok: true, text: "Saved." });
        router.refresh();
      }
    } catch {
      setMsg({ ok: false, text: "Could not connect." });
    }
    setBusy(false);
  }

  const btn = "rounded-xl px-5 py-2.5 text-sm font-bold transition disabled:opacity-50";
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="note" className="mb-1.5 block text-sm font-semibold">
          Note to the worker <span className="font-normal text-faint">(required when sending back or removing verification; it is emailed to them and shown on their dashboard)</span>
        </label>
        <textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder="e.g. The certificate photo is blurry. Please upload a clearer copy."
          className="w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm text-fg outline-none placeholder:text-faint focus:border-brand"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        {verification !== "VERIFIED" && (
          <button
            disabled={busy || fileCount === 0 || !emailVerified}
            onClick={() => act("approve", "Approve this worker? They will appear in customer search straight away.")}
            className={`${btn} bg-emerald-600 text-white hover:bg-emerald-500`}
            title={!emailVerified ? "Email not confirmed yet" : fileCount === 0 ? "No documents uploaded yet" : undefined}
          >
            ✓ Approve
          </button>
        )}
        {verification !== "VERIFIED" ? (
          <button disabled={busy} onClick={() => act("reject")} className={`${btn} border border-line-hi hover:bg-card-hi`}>
            Send back
          </button>
        ) : (
          <button
            disabled={busy}
            onClick={() => act("unverify", "Remove this worker's verified status? They will disappear from search.")}
            className={`${btn} border border-line-hi hover:bg-card-hi`}
          >
            Remove verification
          </button>
        )}
        {isAdmin && (
          <button
            disabled={busy}
            onClick={() =>
              suspended
                ? act("unsuspend")
                : act("suspend", "Suspend this account? They won't be able to sign in and will be hidden from search.")
            }
            className={`${btn} ml-auto border border-red-500/50 text-red-500 hover:bg-red-500/10`}
          >
            {suspended ? "Restore account" : "Suspend account"}
          </button>
        )}
      </div>
      {verification !== "VERIFIED" && !emailVerified && (
        <p className="text-xs text-amber-500">Approval is disabled until the worker confirms their email address.</p>
      )}
      {verification !== "VERIFIED" && emailVerified && fileCount === 0 && (
        <p className="text-xs text-amber-500">Approval is disabled until the worker uploads at least one document.</p>
      )}
      {msg && <p role="status" className={`text-sm ${msg.ok ? "text-emerald-500" : "text-red-500"}`}>{msg.text}</p>}
    </div>
  );
}
