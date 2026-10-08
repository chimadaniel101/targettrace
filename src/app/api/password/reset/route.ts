import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { allow } from "@/lib/auth/throttle";

const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
const BAD_LINK = "This link is invalid or has expired. Please request a new one.";

export async function POST(req: Request) {
  let body: { token?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const token = String(body.token ?? "").slice(0, 200);
  const password = String(body.password ?? "");
  if (password.length < 8) return NextResponse.json({ error: "Your password must be at least 8 characters." }, { status: 400 });
  if (password.length > 200) return NextResponse.json({ error: "That password is too long." }, { status: 400 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`reset-ip:${ip}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const reset = token ? await db.passwordReset.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } }) : null;
  if (!reset || reset.usedAt || reset.expiresAt.getTime() < Date.now() || reset.user.suspended) {
    return NextResponse.json({ error: BAD_LINK }, { status: 400 });
  }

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
