// Places workers and customers can choose. The towns themselves live in the database (see prisma/seed.ts and the
// migration that added them); anyone whose town is not listed picks "Other" and types it.
export const OTHER_PLACE = "__other__";
export const DEFAULT_COUNTRY = "United States";

// Clean up a typed place name: letters, spaces and a few marks only, tidy spacing, each word capitalised.
// Returns null when it does not look like a place name.
export function cleanPlace(raw: string): string | null {
  const s = raw
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim();
  if (s.length < 2 || s.length > 60) return null;
  if (!/^[\p{L}][\p{L} .,'’-]*$/u.test(s)) return null;
  return s
    .split(" ")
    .map((w) => (w.length > 3 || /^[a-z]/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}
