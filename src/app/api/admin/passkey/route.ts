import { NextResponse } from "next/server";
import { grantPasskey, passkeyConfigured, passkeyMatches, revokePasskey } from "@/lib/auth/passkey";
import { blocked, clearFailures, recordFailure } from "@/lib/auth/throttle";

const clientIp = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";

function sameSite(req: Request) {
  try {
    const origin = req.headers.get("origin");
    return !!origin && new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  if (!sameSite(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!passkeyConfigured()) {
    return NextResponse.json({ error: "No passkey has been set up on the server yet (ADMIN_PASSKEY)." }, { status: 503 });
  }

  let body: { passkey?: string; logout?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (body.logout) {
    await revokePasskey();
    return NextResponse.json({ ok: true });
  }

  // Brake on guessing: a few wrong tries per visitor, and a lower overall cap across everyone.
  const ipKey = `passkey-ip:${clientIp(req)}`;
  if (blocked(ipKey) || blocked("passkey-all")) {
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  }
  if (!passkeyMatches(String(body.passkey ?? "").slice(0, 200))) {
    recordFailure(ipKey);
    recordFailure("passkey-all");
    return NextResponse.json({ error: "That passkey is not right." }, { status: 401 });
  }
  clearFailures(ipKey);
  await grantPasskey();
  return NextResponse.json({ ok: true });
}
