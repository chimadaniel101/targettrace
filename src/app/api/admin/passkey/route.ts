import { NextResponse } from "next/server";
import { grantPasskey, passkeyConfigured, passkeyMatches, revokePasskey } from "@/lib/auth/passkey";
import { clearFailures, clientIp, recordFailure, tooManyFailures } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";
import { readJson } from "@/lib/http";
import { agentOf, alertLater, ipOf } from "@/lib/security-alerts";

const WINDOW = 10 * 60 * 1000;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!passkeyConfigured()) {
    return NextResponse.json({ error: "No passkey has been set up on the server yet (ADMIN_PASSKEY)." }, { status: 503 });
  }

  const parsed = await readJson<{ passkey?: string; logout?: boolean }>(req, 2_000);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.body;
  if (body.logout) {
    await revokePasskey();
    return NextResponse.json({ ok: true });
  }

  // Brake on guessing: a few wrong tries per visitor, and a higher overall cap across everyone.
  const ipKey = `passkey-ip:${clientIp(req)}`;
  if ((await tooManyFailures(ipKey, 6, WINDOW)) || (await tooManyFailures("passkey-all", 40, WINDOW))) {
    alertLater({
      kind: "passkey-blocked",
      everyMs: 30 * 60 * 1000,
      title: "Admin passkey guessing was blocked",
      lines: ["Someone entered a wrong admin passkey many times, so the admin area is refusing them for about 10 minutes.", `From: ${ipOf(req)}`, `Browser: ${agentOf(req)}`],
    });
    return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  }
  if (!passkeyMatches(String(body.passkey ?? "").slice(0, 200))) {
    await Promise.all([recordFailure(ipKey, WINDOW), recordFailure("passkey-all", WINDOW)]);
    alertLater({
      kind: "passkey-wrong",
      everyMs: 30 * 60 * 1000,
      title: "A wrong admin passkey was entered",
      lines: ["Someone typed a wrong passkey at /admin. It may just be a typo, but repeated alerts mean someone is guessing.", `From: ${ipOf(req)}`, `Browser: ${agentOf(req)}`],
    });
    return NextResponse.json({ error: "That passkey is not right." }, { status: 401 });
  }
  await clearFailures(ipKey);
  await grantPasskey();
  alertLater({
    kind: "passkey-used",
    everyMs: 30 * 60 * 1000,
    title: "The admin area was opened with the passkey",
    lines: ["Someone entered the correct admin passkey and now has access to reports, worker documents and messages.", `From: ${ipOf(req)}`, `Browser: ${agentOf(req)}`, "If this was not you, change ADMIN_PASSKEY in Vercel and redeploy to lock them out."],
  });
  return NextResponse.json({ ok: true });
}
