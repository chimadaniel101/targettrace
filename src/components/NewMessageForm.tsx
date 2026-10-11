"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";

export default function NewMessageForm({ workerId, workerName }: { workerId: string; workerName: string }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerId, body: t }),
      });
      const d = await res.json();
      if (!res.ok) setError(d.error ?? "Could not send your message.");
      else {
        router.push(`/messages/${d.threadId}`);
        router.refresh();
        return;
      }
    } catch {
      setError("Could not connect. Please try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-line bg-card p-5">
      {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-500">{error}</p>}
      <label htmlFor="first-message" className="block text-sm font-medium">
        Your message to {workerName}
      </label>
      <textarea
        id="first-message"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        maxLength={2000}
        required
        placeholder="Say what you need done, where, and when you would like it started."
        className="w-full rounded-lg border border-line bg-card px-3.5 py-2.5 text-sm text-fg outline-none placeholder:text-faint focus:border-brand"
      />
      <button
        disabled={busy || !text.trim()}
        className="flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-deep disabled:opacity-40"
      >
        <Send size={16} strokeWidth={1.75} aria-hidden="true" />
        {busy ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
