import "server-only";

// Simple in-memory brake on repeated failures (per key). Resets on server restart.
// Good enough for one server; use a shared store (e.g. Redis) when you run several.
const fails = new Map<string, { n: number; first: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX = 8;

export function blocked(key: string) {
  const f = fails.get(key);
  if (!f) return false;
  if (Date.now() - f.first > WINDOW_MS) {
    fails.delete(key);
    return false;
  }
  return f.n >= MAX;
}

export function recordFailure(key: string) {
  const f = fails.get(key);
  if (!f || Date.now() - f.first > WINDOW_MS) fails.set(key, { n: 1, first: Date.now() });
  else f.n++;
}

export function clearFailures(key: string) {
  fails.delete(key);
}

// Generic "allow at most `max` events per `windowMs`" counter. Returns false once the limit is hit.
const hits = new Map<string, number[]>();
export function allow(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}
