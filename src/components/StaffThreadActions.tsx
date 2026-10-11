"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function StaffThreadActions({ threadId, closed }: { threadId: string; closed: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function act(action: "close" | "reopen") {
    if (action === "close" && !window.confirm("Close this conversation? Neither person will be able to send new messages in it.")) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/staff/messages/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const d = await res.json();
      if (!res.ok) setError(d.error ?? "Something went wrong.");
      else router.refresh();
    } catch {
      setError("Could not connect.");
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        disabled={busy}
        onClick={() => act(closed ? "reopen" : "close")}
        className="rounded-lg border border-line-hi px-4 py-2 text-sm font-semibold hover:bg-card-hi disabled:opacity-50"
      >
        {closed ? "Reopen conversation" : "Close conversation"}
      </button>
      {error && <span role="alert" className="text-sm text-red-500">{error}</span>}
    </div>
  );
}
