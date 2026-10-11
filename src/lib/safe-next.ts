// "Take me back to where I was" after signing in. Only a path on this same site is accepted,
// so a crafted link can never send someone to another website.
export function safeNext(v: unknown): string | null {
  if (typeof v !== "string") return null;
  if (v.length === 0 || v.length > 300) return null;
  if (!v.startsWith("/") || v.startsWith("//") || v.includes("\\")) return null;
  if (/[\u0000-\u001F\u007F]/.test(v)) return null;
  return v;
}
