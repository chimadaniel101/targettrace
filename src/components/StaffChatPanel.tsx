"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Msg = { id: string; sender: "CUSTOMER" | "BOT" | "OPERATOR"; body: string; at: string };
type State = { mode: string; needsHuman: boolean; status: string };

const LABEL = { CUSTOMER: "Customer", BOT: "Assistant", OPERATOR: "Staff" } as const;
const time = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" }).format(new Date(iso));

export default function StaffChatPanel({ chatId, initial, initialState }: { chatId: string; initial: Msg[]; initialState: State }) {
  const router = useRouter();
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [state, setState] = useState<State>(initialState);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const poll = useCallback(async () => {
    try {
      const r = await fetch(`/api/staff/chats/${chatId}`, { cache: "no-store" });
      if (!r.ok) return;
      const d = await r.json();
      setMsgs(d.messages);
      setState({ mode: d.mode, needsHuman: d.needsHuman, status: d.status });
    } catch {}
  }, [chatId]);

  useEffect(() => {
    const t = setInterval(poll, 4000);
    return () => clearInterval(t);
  }, [poll]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs.length]);

  async function call(action: string, body?: string) {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`/api/staff/chats/${chatId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, body }),
      });
      const d = await r.json();
      if (!r.ok) setError(d.error ?? "Something went wrong.");
      else {
        if (action === "reply") setText("");
        await poll();
        router.refresh();
      }
    } catch {
      setError("Could not connect.");
    }
    setBusy(false);
  }

  return (
    <div className="flex h-[min(640px,70vh)] flex-col overflow-hidden rounded-3xl border border-line bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3 text-sm">
        <div className="flex items-center gap-2">
          {state.needsHuman && state.status === "ACTIVE" && <span className="rounded-full bg-fuchsia-500 px-2.5 py-0.5 text-xs font-bold text-white">Needs a person</span>}
          <span className="font-semibold">{state.mode === "HUMAN" ? "Staff are handling this chat" : "The assistant is handling this chat"}</span>
          {state.status === "CLOSED" && <span className="text-faint">· Resolved</span>}
        </div>
        <div className="flex gap-2">
          {state.mode === "HUMAN" && (
            <button disabled={busy} onClick={() => call("handback")} className="rounded-lg border border-line-hi px-3 py-1.5 text-xs font-semibold hover:bg-card-hi">
              Hand back to assistant
            </button>
          )}
          {state.status !== "CLOSED" && (
            <button disabled={busy} onClick={() => call("resolve")} className="rounded-lg border border-line-hi px-3 py-1.5 text-xs font-semibold hover:bg-card-hi">
              Mark resolved
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.sender === "OPERATOR" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm ${
                m.sender === "OPERATOR"
                  ? "rounded-br-sm bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white"
                  : m.sender === "BOT"
                    ? "rounded-bl-sm border border-dashed border-line-hi text-muted"
                    : "rounded-bl-sm bg-card-hi text-fg"
              }`}
            >
              <div className={`mb-0.5 text-[11px] font-semibold uppercase tracking-wide ${m.sender === "OPERATOR" ? "text-white/80" : "text-faint"}`}>
                {LABEL[m.sender]} · {time(m.at)}
              </div>
              {m.body}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) call("reply", text);
        }}
        className="border-t border-line p-3"
      >
        {error && <p role="alert" className="mb-2 text-sm text-red-500">{error}</p>}
        <div className="flex gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (text.trim() && !busy) call("reply", text);
              }
            }}
            rows={2}
            maxLength={2000}
            placeholder="Reply to the customer… (Enter to send, Shift+Enter for a new line)"
            className="min-w-0 flex-1 resize-none rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm text-fg outline-none placeholder:text-faint focus:border-violet-400"
          />
          <button disabled={busy || !text.trim()} className="rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-5 text-sm font-bold text-white disabled:opacity-40">
            Send
          </button>
        </div>
        <p className="mt-1.5 text-xs text-faint">Your first reply takes the chat over from the assistant. The customer sees it in their chat window within a few seconds.</p>
      </form>
    </div>
  );
}
