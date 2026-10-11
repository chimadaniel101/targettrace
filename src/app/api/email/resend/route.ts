import { NextResponse, after } from "next/server";
import { getCurrentUser } from "@/lib/auth/user";
import { allow } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";
import { sendVerificationEmail } from "@/lib/emailVerification";

// A signed-in user asks for a new confirmation link for their own address.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  if (user.emailVerifiedAt) return NextResponse.json({ ok: true, already: true });

  if (!(await allow(`verify-resend:${user.id}`, 3, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "You've asked for several emails already. Please wait a while and check your spam folder." }, { status: 429 });
  }
  after(() => sendVerificationEmail(user));
  return NextResponse.json({ ok: true });
}
