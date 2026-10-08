import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { blocked, clearFailures, recordFailure } from "@/lib/auth/throttle";

// Same message for "no such email" and "wrong password", so the form can't be used to find accounts.
const BAD = "Wrong email or password.";

export async function POST(req: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(body.password ?? "").slice(0, 200);
  if (!email || !password) return NextResponse.json({ error: BAD }, { status: 400 });

  if (blocked(email)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  }

  const user = await db.user.findUnique({ where: { email } });
  const ok = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !ok || user.suspended) {
    recordFailure(email);
    return NextResponse.json({ error: BAD }, { status: 401 });
  }

  clearFailures(email);
  await startSession(user.id);
  return NextResponse.json({ ok: true, role: user.role });
}
