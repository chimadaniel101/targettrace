"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { MessageSquare, Send, X } from "lucide-react";
import { usePathname } from "next/navigation";

type Msg = { id: string; sender: "CUSTOMER" | "BOT" | "OPERATOR"; body: string };
type Worker = {
  id: string; name: string; service: string; city: string;
  yearsExp: number; priceFrom: number | null; plan: string; rating: number | null;
};

const GREETING: Msg = {
  id: "greeting",
  sender: "BOT",
  body: "Hello. Tell me what you need and where. For example: “I need an engineer in Los Angeles”.",
};
const planLabel: Record<string, string> = { FREE: "", PROFESSIONAL: "Independent pro", BUSINESS: "Business" };

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([GREETING]);
  const [cards, setCards] = useState<Record<string, Worker[]>>({});
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [convoId, setConvoId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const path = usePathname();
  // on the home page the launcher stays out of the hero and appears once the visitor has scrolled past it
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    if (path !== "/") return;
    const onScroll = () => setPastHero(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);

  const merge = useCallback((incoming: Msg[]) => {
    setMsgs((cur) => {
      const have = new Set(cur.map((m) => m.id));
      const add = incoming.filter((m) => !have.has(m.id));
      return add.length ? [...cur, ...add] : cur;
    });
  }, []);

  // restore conversation
  useEffect(() => {
    try {
      const id = localStorage.getItem("chatId");
      if (!id) return;
      setConvoId(id);
      fetch(`/api/chat?id=${id}`)
        .then((r) => r.json())
        .then((d) => d.messages?.length && setMsgs([GREETING, ...d.messages]))
        .catch(() => {});
    } catch {}
  }, []);

  // poll so replies from a human operator appear
  useEffect(() => {
    if (!open || !convoId) return;
    const t = setInterval(() => {
      fetch(`/api/chat?id=${convoId}`)
        .then((r) => r.json())
        .then((d) => d.messages && merge(d.messages))
        .catch(() => {});
    }, 5000);
    return () => clearInterval(t);
  }, [open, convoId, merge]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy, open]);

  async function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    setInput("");
    setBusy(true);
    const temp: Msg = { id: `tmp-${Date.now()}`, sender: "CUSTOMER", body: t };
    setMsgs((c) => [...c, temp]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: convoId, message: t }),
      });
      const d = await res.json();
      if (!res.ok) {
        // e.g. "you're sending messages very quickly": show it instead of silently doing nothing
        setMsgs((c) => [...c, { id: `err-${Date.now()}`, sender: "BOT", body: d.error ?? "Something went wrong. Please try again." }]);
        return;
      }
      if (d.conversationId && d.conversationId !== convoId) {
        setConvoId(d.conversationId);
        try { localStorage.setItem("chatId", d.conversationId); } catch {}
      }
      if (d.reply) {
        setMsgs((c) => [...c, d.reply]);
        if (d.workers?.length) setCards((c) => ({ ...c, [d.reply.id]: d.workers }));
      }
    } catch {
      setMsgs((c) => [...c, { id: `err-${Date.now()}`, sender: "BOT", body: "Sorry, I couldn't connect. Please try again." }]);
    } finally {
      setBusy(false);
    }
  }

  // staff have their own inbox; the customer chat bubble doesn't belong in that area
  if (path.startsWith("/staff")) return null;

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-4 z-50 flex h-[min(600px,78vh)] w-[min(380px,calc(100vw-2rem))] animate-fade-up flex-col overflow-hidden rounded-xl border border-line-hi glass-pop">
          <div className="flex items-center justify-between border-b border-line bg-section px-4 py-3">
            <div className="flex items-center gap-3">
              <Image src="/logo-mark-dark.png" alt="" width={36} height={31} className="hidden h-7 w-auto dark:block" /><Image src="/logo-mark-light.png" alt="" width={36} height={31} className="h-7 w-auto dark:hidden" />
              <div>
                <div className="text-sm font-semibold">TargetTrace assistant</div>
                <div className="flex items-center gap-1.5 text-xs text-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online 24/7
                </div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-card-hi hover:text-fg"><X size={18} strokeWidth={1.75} aria-hidden="true" /></button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {msgs.map((m) => (
              <div key={m.id}>
                <div className={`flex ${m.sender === "CUSTOMER" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-3.5 py-2 text-sm ${
                      m.sender === "CUSTOMER"
                        ? "bg-brand text-on-brand"
                        : "border border-line bg-card-hi text-fg"
                    }`}
                  >
                    {m.sender === "OPERATOR" && <div className="mb-0.5 text-xs font-semibold text-emerald-500">TargetTrace team</div>}
                    {m.body}
                  </div>
                </div>
                {cards[m.id]?.map((w) => (
                  <div key={w.id} className="mt-2 max-w-[85%] rounded-xl border border-line bg-card p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold">{w.name}</div>
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">Verified</span>
                    </div>
                    <div className="text-muted">
                      {w.service} · {w.city}
                      {planLabel[w.plan] ? ` · ${planLabel[w.plan]}` : ""}
                    </div>
                    <div className="mt-1 text-xs text-faint">
                      {w.yearsExp} yrs experience
                      {w.rating != null ? ` · rated ${w.rating}` : ""}
                      {w.priceFrom != null ? ` · from $${w.priceFrom.toLocaleString("en-US")}` : ""}
                    </div>
                    <a href={`/messages/new?worker=${w.id}`} className="mt-2 inline-block font-semibold text-brand-text hover:underline">
                      Message this worker
                    </a>
                  </div>
                ))}
              </div>
            ))}
            {busy && (
              <div className="flex">
                <div className="rounded-lg border border-line bg-card-hi px-3.5 py-2 text-sm text-muted">Typing…</div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {msgs.length <= 1 && (
            <div className="flex flex-wrap gap-2 px-4 pb-2">
              {["I need an engineer in Los Angeles", "Find me a plumber in San Diego", "I need a tiler in Sacramento"].map((q) => (
                <button key={q} onClick={() => send(q)} className="rounded-md border border-line px-2.5 py-1 text-xs text-soft hover:bg-card-hi">
                  {q}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => { e.preventDefault(); send(input); }}
            className="flex gap-2 border-t border-line p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message…"
              maxLength={2000}
              className="min-w-0 flex-1 rounded-lg border border-line bg-card px-3.5 py-2.5 text-sm text-fg outline-none placeholder:text-faint focus:border-brand"
            />
            <button
              disabled={busy || !input.trim()}
              className="grid w-10 place-items-center rounded-lg bg-brand text-on-brand hover:bg-brand-deep disabled:opacity-40"
            >
              <Send size={16} strokeWidth={1.75} aria-label="Send" />
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close chat" : "Open chat"}
        className={`block-shadow-sm fixed bottom-5 right-4 z-50 items-center gap-2 border-2 border-ink bg-brand px-4 py-2.5 text-sm font-bold text-on-brand transition-colors hover:bg-brand-deep ${
          path === "/" && !pastHero && !open ? "hidden" : "flex"
        }`}
      >
        {open ? <X size={16} strokeWidth={2.25} aria-hidden="true" /> : <MessageSquare size={16} strokeWidth={2.25} aria-hidden="true" />}
        {open ? "Close" : "Questions?"}
      </button>
    </>
  );
}
