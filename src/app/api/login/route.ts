import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { clearFailures, clientIp, recordFailure, tooManyFailures } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";
import { agentOf, alertLater, ipOf } from "@/lib/security-alerts";

// Same message for "no such email" and "wrong password", so the form can't be used to find accounts.
const BAD = "Wrong email or password.";
const WINDOW = 10 * 60 * 1000;

// When the email has no account we still do the same amount of password work, so the reply takes the same time
// and cannot be used to tell which emails have accounts.
let decoyHash: Promise<string> | null = null;
const decoy = () => (decoyHash ??= hashPassword("decoy-password-for-timing-only"));

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(body.password ?? "").slice(0, 200);
  if (!email || !password) return NextResponse.json({ error: BAD }, { status: 400 });

  // Two brakes: a few wrong tries for one account, and a larger number from one connection (many accounts).
  const emailKey = `login-email:${email}`;
  const ipKey = `login-ip:${clientIp(req)}`;
  const byEmail = await tooManyFailures(emailKey, 8, WINDOW);
  if (byEmail || (await tooManyFailures(ipKey, 30, WINDOW))) {
    alertLater({
      kind: "signin-blocked",
      key: byEmail ? email : ipOf(req),
      title: "Repeated failed sign-ins were blocked",
      lines: [
        byEmail ? `Someone has guessed wrong passwords for ${email} too many times.` : "One connection has failed to sign in too many times (many accounts).",
        `From: ${ipOf(req)}`,
        `Browser: ${agentOf(req)}`,
        "They are locked out for about 10 minutes. If this was you, no action is needed.",
      ],
    });
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  }

  const user = await db.user.findUnique({ where: { email } });
  const ok = await verifyPassword(password, user ? user.passwordHash : await decoy());
  if (!user || !ok || user.suspended) {
    await Promise.all([recordFailure(emailKey, WINDOW), recordFailure(ipKey, WINDOW)]);
    return NextResponse.json({ error: BAD }, { status: 401 });
  }

  await clearFailures(emailKey);
  await startSession(user.id);
  if (user.role === "ADMIN" || user.role === "OPERATOR") {
    alertLater({
      kind: "staff-signin",
      key: user.id,
      title: "A team account signed in",
      lines: [`Account: ${user.email} (${user.role === "ADMIN" ? "admin" : "operator"})`, `From: ${ipOf(req)}`, `Browser: ${agentOf(req)}`, "If this was not you, change that account's password and the ADMIN_PASSKEY right away."],
    });
  }
  return NextResponse.json({ ok: true, role: user.role });
}
