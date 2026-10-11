import "server-only";
import { after } from "next/server";
import { allow } from "@/lib/auth/throttle";
import { appUrl, sendMail } from "@/lib/mailer";

// Emails the site owner when something security-related or broken happens (an attack, an admin sign-in, a server error).
// The address is ALERT_EMAIL in the environment settings; this default is used when it is not set.
// Rules: never put passwords, passkeys or message text in an alert, never slow a request down, never throw,
// and send each kind of alert at most once per time window so a real attack cannot fill the inbox.
const DEFAULT_TO = "snt.dicey@gmail.com";

export type Alert = {
  kind: string; // short label, e.g. "passkey-blocked"
  title: string; // email subject (after the site name)
  lines: string[]; // what happened, one fact per line
  key?: string; // narrows the "once per window" rule (for example per account or per route)
  everyMs?: number; // the window; default one hour
};

const recent = new Map<string, number>(); // backup when the database is unreachable (one server only)

const pacific = (d: Date) =>
  new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "medium", timeZone: "America/Los_Angeles" }).format(d) + " (California time)";

export async function sendSecurityAlert(a: Alert) {
  try {
    const key = `alert:${a.kind}:${a.key ?? ""}`;
    const every = a.everyMs ?? 60 * 60 * 1000;
    const now = Date.now();
    if (now - (recent.get(key) ?? 0) < every) return;
    recent.set(key, now);
    if (recent.size > 500) recent.clear();
    // shared check, so the limit also holds across servers; if the database cannot be reached, the local check above still applies
    try {
      if (!(await allow(key, 1, every))) return;
    } catch {}

    const to = process.env.ALERT_EMAIL || DEFAULT_TO;
    const text =
      `${a.title}\n\n${a.lines.join("\n")}\n\nTime: ${pacific(new Date())}\nSite: ${appUrl()}\n\n` +
      `You get at most one email like this per ${Math.round(every / 60000)} minutes. This message never contains passwords or passkeys.`;
    await sendMail({ to, subject: `[TargetTrace security] ${a.title}`, text });
  } catch (err) {
    console.error("security alert failed:", err instanceof Error ? err.message : "unknown error");
  }
}

// For use inside a request: sends after the reply has gone out, so it never slows the visitor down.
export function alertLater(a: Alert) {
  try {
    after(() => sendSecurityAlert(a));
  } catch {
    void sendSecurityAlert(a);
  }
}

export const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
export const agentOf = (req: Request) => (req.headers.get("user-agent") ?? "unknown").replace(/[\r\n]/g, " ").slice(0, 120);
