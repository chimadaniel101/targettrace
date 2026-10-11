import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { allow, clientIp } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";
import { readJson } from "@/lib/http";
import { passwordProblem } from "@/lib/auth/password-policy";

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
const BAD_LINK = "This link is invalid or has expired. Please request a new one.";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = await readJson<{ token?: string; password?: string }>(req, 5_000);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.body;
  const token = String(body.token ?? "").slice(0, 200);
  const password = String(body.password ?? "");

  if (!(await allow(`reset-ip:${clientIp(req)}`, 20, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const reset = token ? await db.passwordReset.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } }) : null;
  if (!reset || reset.usedAt || reset.expiresAt.getTime() < Date.now() || reset.user.suspended) {
    return NextResponse.json({ error: BAD_LINK }, { status: 400 });
  }
  const weak = passwordProblem(password, { email: reset.user.email, name: reset.user.name });
  if (weak) return NextResponse.json({ error: weak }, { status: 400 });

  const passwordHash = await hashPassword(password);
  const now = new Date();
  await db.$transaction([
    db.user.update({ where: { id: reset.userId }, data: { passwordHash, passwordChangedAt: now } }),
    db.passwordReset.update({ where: { id: reset.id }, data: { usedAt: now } }),
    db.passwordReset.deleteMany({ where: { userId: reset.userId, usedAt: null } }), // any other open links die too
  ]);

  await startSession(reset.userId); // a new login, issued after the change, so it stays valid
  return NextResponse.json({ ok: true, role: reset.user.role });
}
