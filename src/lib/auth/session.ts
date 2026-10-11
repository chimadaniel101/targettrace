import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

const isProd = process.env.NODE_ENV === "production";
// On the live site the cookie name starts with __Host-, which makes browsers accept it only over HTTPS, only for this
// exact site (never a subdomain) and only with Path=/. That blocks cookie-planting tricks.
const COOKIE = isProd ? "__Host-bl_session" : "bl_session";
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET is missing or too short (need 32+ chars)");
  return s;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function makeToken(userId: string) {
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({ u: userId, iat: now, exp: now + MAX_AGE })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

// iat = when the login was issued (seconds). Older cookies without it count as 0.
function readToken(token: string): { userId: string; iat: number } | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const good = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (good.length !== given.length || !timingSafeEqual(good, given)) return null;
  try {
    const { u, iat, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof u !== "string" || typeof exp !== "number" || exp <= Date.now() / 1000) return null;
    return { userId: u, iat: typeof iat === "number" ? iat : 0 };
  } catch {
    return null;
  }
}

export async function startSession(userId: string) {
  (await cookies()).set(COOKIE, makeToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  // a __Host- cookie can only be changed by a Set-Cookie that carries the same Secure and Path settings
  (await cookies()).set(COOKIE, "", { httpOnly: true, sameSite: "lax", secure: isProd, path: "/", maxAge: 0 });
}

export async function readSession(): Promise<{ userId: string; iat: number } | null> {
  await connection(); // expiry check uses the clock, so this must run per request, never at prerender
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? readToken(token) : null;
}
