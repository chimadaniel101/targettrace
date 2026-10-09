import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";

// An extra "passkey" in front of the money pages. It is set as ADMIN_PASSKEY in the environment (never in code).
// Entering it correctly gives this admin a short-lived signed cookie. If ADMIN_PASSKEY is not set, nobody gets in.
const COOKIE = "bl_passkey";
const MAX_AGE = 60 * 60 * 8; // 8 hours

const configured = () => (process.env.ADMIN_PASSKEY ?? "").length >= 8;
export const passkeyConfigured = configured;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET is missing or too short (need 32+ chars)");
  return s;
}
const sign = (payload: string) => createHmac("sha256", secret()).update(`passkey:${payload}`).digest("base64url");
const digest = (s: string) => createHash("sha256").update(s).digest();

export function passkeyMatches(input: string) {
  if (!configured()) return false;
  return timingSafeEqual(digest(input), digest(process.env.ADMIN_PASSKEY!));
}

// The cookie is tied to one user id, so it can't be reused by another account.
export async function grantPasskey(userId: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = Buffer.from(JSON.stringify({ u: userId, exp })).toString("base64url");
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function hasPasskey(userId: string) {
  await connection(); // expiry uses the clock: per request only
  if (!configured()) return false;
  const token = (await cookies()).get(COOKIE)?.value;
  const [payload, sig] = (token ?? "").split(".");
  if (!payload || !sig) return false;
  const good = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (good.length !== given.length || !timingSafeEqual(good, given)) return false;
  try {
    const { u, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return u === userId && typeof exp === "number" && exp > Date.now() / 1000;
  } catch {
    return false;
  }
}
