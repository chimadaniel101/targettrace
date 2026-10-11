import "server-only";
import { randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";

// Passwords are never stored. Only a salted scrypt hash is: a deliberately slow, memory-hungry one-way scramble,
// so a stolen database cannot be turned back into passwords quickly.
//
// Current settings follow the OWASP recommendation for scrypt: N=2^16 (64 MiB of memory), r=8, p=2, random 16-byte salt.
// A hash looks like  scrypt2$N$r$p$salt$key  and carries its own settings, so they can be raised later without
// breaking anyone. Older accounts have  scrypt$salt$key  (Node's weaker defaults); they still work, and
// needsRehash() lets the login route upgrade them the next time that person signs in.
const N = 65536;
const R = 8;
const P = 2;
const KEYLEN = 64;
const MAXMEM = 256 * 1024 * 1024;

const scrypt = (password: string, salt: Buffer, keylen: number, opts: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => scryptCb(password, salt, keylen, opts, (err, key) => (err ? reject(err) : resolve(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, KEYLEN, { N, r: R, p: P, maxmem: MAXMEM });
  return `scrypt2$${N}$${R}$${P}$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const parts = stored.split("$");
  let salt: string, keyHex: string, opts: ScryptOptions;
  if (parts[0] === "scrypt2" && parts.length === 6) {
    const n = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    salt = parts[4];
    keyHex = parts[5];
    // refuse settings that are nonsense or would use huge amounts of memory
    if (!Number.isInteger(n) || n < 1024 || n > 2 ** 20 || (n & (n - 1)) !== 0) return false;
    if (!Number.isInteger(r) || r < 1 || r > 16 || !Number.isInteger(p) || p < 1 || p > 4) return false;
    opts = { N: n, r, p, maxmem: MAXMEM };
  } else if (parts[0] === "scrypt" && parts.length === 3) {
    salt = parts[1];
    keyHex = parts[2];
    opts = {}; // the old accounts used Node's defaults
  } else {
    return false;
  }
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scrypt(password, Buffer.from(salt, "hex"), expected.length, opts);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// True when a stored hash was made with older, weaker settings.
export const needsRehash = (stored: string) => !stored.startsWith(`scrypt2$${N}$${R}$${P}$`);

// For the sign-in form. Checks a password, and takes the same amount of time whether the account is new-format,
// old-format, or does not exist at all, so how long the answer takes reveals nothing about who has an account.
// (Old accounts use cheaper settings, so every case also does the other kind of work and throws the result away.)
// Pass null when there is no such account.
const BURN_SALT = Buffer.alloc(16, 7);
export async function checkPassword(password: string, stored: string | null): Promise<boolean> {
  const old = !!stored && stored.startsWith("scrypt$");
  const current = !!stored && !old;
  const [real] = await Promise.all([
    stored ? verifyPassword(password, stored) : Promise.resolve(false),
    old || !stored ? scrypt(password, BURN_SALT, KEYLEN, { N, r: R, p: P, maxmem: MAXMEM }) : Promise.resolve(null), // stand-in for the current-settings work
    current || !stored ? scrypt(password, BURN_SALT, KEYLEN, {}) : Promise.resolve(null), // stand-in for the old-settings work
  ]);
  return real;
}
