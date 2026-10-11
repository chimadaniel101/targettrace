import "server-only";

// For routes that change data: the request must come from our own pages (Origin matches Host).
// This stops other websites from making a signed-in visitor's browser send things on their behalf.
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  try {
    return !!origin && !!host && new URL(origin).host === host;
  } catch {
    return false;
  }
}
