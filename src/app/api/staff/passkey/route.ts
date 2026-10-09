import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth/staff";
import { grantPasskey, passkeyConfigured, passkeyMatches } from "@/lib/auth/passkey";
import { blocked, clearFailures, recordFailure } from "@/lib/auth/throttle";

export async function POST(req: Request) {
  const auth = await requireStaff(req, { write: true, admin: true });
  if ("error" in auth) return auth.error;

  if (!passkeyConfigured()) {
    return NextResponse.json({ error: "No passkey has been set up on the server yet (ADMIN_PASSKEY)." }, { status: 503 });
  }
  const key = `passkey:${auth.user.id}`;
  if (blocked(key)) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  }

  let body: { passkey?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (!passkeyMatches(String(body.passkey ?? "").slice(0, 200))) {
    recordFailure(key);
    return NextResponse.json({ error: "That passkey is not right." }, { status: 401 });
  }
  clearFailures(key);
  await grantPasskey(auth.user.id);
  return NextResponse.json({ ok: true });
}
