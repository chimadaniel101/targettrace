"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";

type Msg = { id: string; mine: boolean; body: string; at: string };

// Times are shown in California time so the page looks the same on the server and in the browser.
const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" });

export default function ThreadView({ threadId, initial, closed: initialClosed }: { threadId: string; initial: Msg[]; closed: boolean }) {
  const router = useRouter();
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [closed, setClosed] = useState(initialClosed);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef<string | null>(initial.length ? initial[initial.length - 1].at : null);

  const merge = useCallback((incoming: Msg[]) => {
    setMsgs((cur) => {
      const have = new Set(cur.map((m) => m.id));
      const add = incoming.filter((m) => !have.has(m.id));
      return add.length ? [...cur, ...add].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0)) : cur;
    });
  }, []);

  useEffect(() => {
    latest.current = msgs.length ? msgs[msgs.length - 1].at : null;
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  // ask for anything new every few seconds while this page is open (the first ask also marks the conversation as read)
  const poll = useCallback(async () => {
    try {
      const q = latest.current ? `?after=${encodeURIComponent(latest.current)}` : "";
      const res = await fetch(`/api/messages/${threadId}${q}`, { cache: "no-store" });
      if (!res.ok) return;
      const d = await res.json();
      if (d.messages?.length) merge(d.messages);
      setClosed(!!d.closed);
      if (d.markedRead) router.refresh(); // updates the unread number in the page header
    } catch {}
  }, [threadId, merge, router]);

  useEffect(() => {
    poll();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") poll();
    }, 5000);
    const onShow = () => document.visibilityState === "visible" && poll();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [poll]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    const t = text.trim();
    if (!t || busy || closed) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/messages/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: t }),
      });
      const d = await res.json();
      if (!res.ok) setError(d.error ?? "Could not send your message.");
      else {
        merge([d.message]);
        setText("");
      }
    } catch {
      setError("Could not connect. Please try again.");
    }
    setBusy(false);
  }

  return (
    <div className="rounded-xl border border-line bg-card">
      <div ref={box} className="h-[min(60vh,520px)] space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {msgs.length === 0 && <p className="text-sm text-muted">No messages yet.</p>}
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[85%]">
              <div
                className={`whitespace-pre-wrap break-words rounded-lg px-3.5 py-2 text-sm ${
                  m.mine ? "bg-brand text-on-brand" : "border border-line bg-card-hi text-fg"
                }`}
              >
                {m.body}
              </div>
              <div className={`mt-1 text-xs text-faint ${m.mine ? "text-right" : ""}`}>{fmt.format(new Date(m.at))}</div>
            </div>
          </div>
        ))}
      </div>

      {closed ? (
        <p className="border-t border-line px-4 py-3 text-sm text-muted">This conversation was closed by the TargetTrace team, so no new messages can be sent.</p>
      ) : (
        <form onSubmit={send} className="border-t border-line p-3">
          {error && <p role="alert" className="mb-2 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-500">{error}</p>}
          <div className="flex items-end gap-2">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) send();
              }}
              rows={2}
              maxLength={2000}
              aria-label="Your message"
              placeholder="Write a message…"
              className="min-w-0 flex-1 resize-none rounded-lg border border-line bg-card px-3.5 py-2.5 text-sm text-fg outline-none placeholder:text-faint focus:border-brand"
            />
            <button
              disabled={busy || !text.trim()}
              className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-deep disabled:opacity-40"
            >
              <Send size={16} strokeWidth={1.75} aria-hidden="true" />
              Send
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
