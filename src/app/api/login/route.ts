import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { checkPassword, hashPassword, needsRehash } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { clearFailures, clientIp, recordFailure, tooManyFailures } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";
import { agentOf, alertLater, ipOf } from "@/lib/security-alerts";
import { readJson } from "@/lib/http";

// Same message for "no such email" and "wrong password", so the form can't be used to find accounts.
const BAD = "Wrong email or password.";
const WINDOW = 10 * 60 * 1000;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = await readJson<{ email?: string; password?: string }>(req);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.body;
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
  // takes the same time whether or not the account exists (see checkPassword)
  const ok = await checkPassword(password, user ? user.passwordHash : null);
  if (!user || !ok || user.suspended) {
    await Promise.all([recordFailure(emailKey, WINDOW), recordFailure(ipKey, WINDOW)]);
    return NextResponse.json({ error: BAD }, { status: 401 });
  }

  // an account made before the stronger settings gets its password re-scrambled now, while we have the password
  if (needsRehash(user.passwordHash)) {
    await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(password) } });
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
