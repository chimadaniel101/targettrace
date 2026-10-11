import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { allow, clientIp } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";
import { hashToken } from "@/lib/emailVerification";

const BAD = "This link is invalid or has expired. Sign in and ask for a new one.";

// Confirming is a POST (the page shows a button), so email scanners that "pre-click" links can't use one up.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  let body: { token?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const token = String(body.token ?? "").slice(0, 200);

  if (!(await allow(`verify-ip:${clientIp(req)}`, 20, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
  }

  const row = token ? await db.emailVerification.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } }) : null;
  if (!row || row.usedAt || row.expiresAt.getTime() < Date.now() || row.user.suspended) {
    return NextResponse.json({ error: BAD }, { status: 400 });
  }

  const now = new Date();
  await db.$transaction([
    db.user.update({ where: { id: row.userId }, data: { emailVerifiedAt: row.user.emailVerifiedAt ?? now } }),
    db.emailVerification.update({ where: { id: row.id }, data: { usedAt: now } }),
    db.emailVerification.deleteMany({ where: { userId: row.userId, usedAt: null } }),
  ]);
  return NextResponse.json({ ok: true });
}
