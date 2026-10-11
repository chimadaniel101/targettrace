import { NextResponse, after } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { allow, clientIp } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";
import { readJson } from "@/lib/http";
import { appUrl, sendMail } from "@/lib/mailer";

const RESET_MINUTES = 60;
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

// Always answers the same way, whether or not the email has an account (so it can't be used to find accounts).
const SAME = { ok: true, message: "If that email has an account, we've sent a link to reset the password." };

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = await readJson<{ email?: string }>(req, 5_000);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.body;
  const email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  if (!(await allow(`forgot-ip:${clientIp(req)}`, 10, 60 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
  }
  // Per-email cap: extra requests are silently ignored, so nobody can flood an inbox.
  if (!(await allow(`forgot:${email}`, 3, 60 * 60 * 1000))) return NextResponse.json(SAME);

  // The slow part (database + email) runs after the reply, so response time doesn't reveal whether the account exists.
  after(async () => {
    try {
      const user = await db.user.findUnique({ where: { email } });
      if (!user || user.suspended) return;

      const token = randomBytes(32).toString("base64url");
      await db.passwordReset.deleteMany({ where: { userId: user.id, usedAt: null } }); // only the newest link works
      await db.passwordReset.create({
        data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60 * 1000) },
      });

      const link = `${appUrl()}/reset-password?token=${token}`;
      const first = user.name.split(" ")[0] || "there";
      await sendMail({
        to: user.email,
        subject: "Reset your TargetTrace password",
        text:
          `Hi ${first},\n\nSomeone asked to reset the password for your TargetTrace account. ` +
          `Use this link within ${RESET_MINUTES} minutes:\n\n${link}\n\n` +
          `If this wasn't you, ignore this email. Your password won't change.\n\n- TargetTrace`,
        html:
          `<p>Hi ${first.replace(/[<>&"]/g, "")},</p>` +
          `<p>Someone asked to reset the password for your TargetTrace account. Use the button below within ${RESET_MINUTES} minutes.</p>` +
          `<p><a href="${link}" style="background:#f6ad08;color:#1a1204;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Reset my password</a></p>` +
          `<p style="color:#666;font-size:13px">If the button doesn't work, paste this into your browser:<br>${link}</p>` +
          `<p style="color:#666;font-size:13px">If this wasn't you, ignore this email. Your password won't change.</p>`,
      });
    } catch (err) {
      console.error("password reset request failed:", err instanceof Error ? err.message : "unknown error");
    }
  });

  return NextResponse.json(SAME);
}
