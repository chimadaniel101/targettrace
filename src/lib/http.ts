import "server-only";

// Reads a JSON request body, but refuses one that is too big, so nobody can make the server chew on a huge payload.
// Returns { ok: true, body } or { ok: false, status, error }.
export async function readJson<T = Record<string, unknown>>(
  req: Request,
  maxBytes = 20_000,
): Promise<{ ok: true; body: T } | { ok: false; status: number; error: string }> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > maxBytes) return { ok: false, status: 413, error: "That request is too large." };
  let text: string;
  try {
    text = await req.text();
  } catch {
    return { ok: false, status: 400, error: "Bad request" };
  }
  if (text.length > maxBytes) return { ok: false, status: 413, error: "That request is too large." };
  try {
    const body = JSON.parse(text);
    if (body === null || typeof body !== "object" || Array.isArray(body)) return { ok: false, status: 400, error: "Bad request" };
    return { ok: true, body: body as T };
  } catch {
    return { ok: false, status: 400, error: "Bad request" };
  }
}

// For uploads: refuse a body that announces itself as larger than `maxBytes` before reading any of it.
export const tooBig = (req: Request, maxBytes: number) => Number(req.headers.get("content-length") ?? "0") > maxBytes;
