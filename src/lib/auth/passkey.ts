import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { NextResponse } from "next/server";

// The admin area (/admin) is opened with a passkey alone: no account sign-in needed.
// The passkey is ADMIN_PASSKEY in the environment (never in code). A correct entry gives the browser a short-lived
// signed cookie. If ADMIN_PASSKEY is missing or too short, nobody gets in.
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-bl_passkey" : "bl_passkey"; // __Host-: HTTPS and this exact site only
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days, so the owner is not asked for it every few hours
const MIN_LENGTH = 12;

export const passkeyConfigured = () => (process.env.ADMIN_PASSKEY ?? "").length >= MIN_LENGTH;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET is missing or too short (need 32+ chars)");
  return s;
}
const sign = (payload: string) => createHmac("sha256", secret()).update(`passkey:${payload}`).digest("base64url");
const digest = (s: string) => createHash("sha256").update(s).digest();

export function passkeyMatches(input: string) {
  if (!passkeyConfigured()) return false;
  return timingSafeEqual(digest(input), digest(process.env.ADMIN_PASSKEY!));
}

export async function grantPasskey() {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = Buffer.from(JSON.stringify({ a: "admin", exp })).toString("base64url");
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function revokePasskey() {
  (await cookies()).set(COOKIE, "", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });
}

export async function hasPasskey() {
  await connection(); // expiry uses the clock: per request only
  if (!passkeyConfigured()) return false;
  const token = (await cookies()).get(COOKIE)?.value;
  const [payload, sig] = (token ?? "").split(".");
  if (!payload || !sig) return false;
  const good = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (good.length !== given.length || !timingSafeEqual(good, given)) return false;
  try {
    const { a, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return a === "admin" && typeof exp === "number" && exp > Date.now() / 1000;
  } catch {
    return false;
  }
}

// For admin API routes: the request must come from our own site AND carry a valid passkey cookie.
export async function requireAdminPasskey(req: Request, opts: { write?: boolean } = {}) {
  if (opts.write) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    let ok = false;
    try {
      ok = !!origin && !!host && new URL(origin).host === host;
    } catch {}
    if (!ok) return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  if (!(await hasPasskey())) return { error: NextResponse.json({ error: "Enter your passkey first." }, { status: 403 }) };
  return { ok: true as const };
}
