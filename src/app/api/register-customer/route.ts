import { NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/emailVerification";
import { hashPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { allow } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

// A simple customer account: just enough to message workers.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Forbidden", 403);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`register-ip:${ip}`, 6, 60 * 60 * 1000)) return fail("Too many sign-ups from your connection. Please try again later.", 429);

  let body: { name?: string; email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return fail("Bad request");
  }
  const name = String(body.name ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
  const password = String(body.password ?? "").slice(0, 200);

  if (name.length < 2) return fail("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail("Please enter a valid email address.");
  if (password.length < 8) return fail("Your password must be at least 8 characters.");
  if (await db.user.findUnique({ where: { email } })) {
    return fail("An account with this email already exists. Try signing in instead.", 409);
  }

  const user = await db.user.create({
    data: { name, email, role: "CUSTOMER", passwordHash: await hashPassword(password) },
  });
  after(() => sendVerificationEmail(user));
  await startSession(user.id);
  return NextResponse.json({ ok: true });
}
