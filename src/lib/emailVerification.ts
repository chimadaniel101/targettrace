import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { appUrl, sendMail } from "@/lib/mailer";

export const VERIFY_HOURS = 24;
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

// Makes a fresh one-time link (older unused links stop working) and emails it. Never throws.
export async function sendVerificationEmail(user: { id: string; name: string; email: string }) {
  try {
    const token = randomBytes(32).toString("base64url");
    await db.emailVerification.deleteMany({ where: { userId: user.id, usedAt: null } });
    await db.emailVerification.create({
      data: { userId: user.id, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + VERIFY_HOURS * 3600 * 1000) },
    });

    const link = `${appUrl()}/verify-email?token=${token}`;
    const first = (user.name.split(" ")[0] || "there").replace(/[<>&"]/g, "");
    await sendMail({
      to: user.email,
      subject: "Confirm your email for TargetTrace",
      text:
        `Hi ${first},\n\nWelcome to TargetTrace. Please confirm this is your email address. ` +
        `The link works for ${VERIFY_HOURS} hours:\n\n${link}\n\n` +
        `If you didn't create a TargetTrace account, you can ignore this email.\n\n- TargetTrace`,
      html:
        `<p>Hi ${first},</p><p>Welcome to TargetTrace. Please confirm this is your email address.</p>` +
        `<p><a href="${link}" style="background:#f6ad08;color:#1a1204;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Confirm my email</a></p>` +
        `<p style="color:#666;font-size:13px">The link works for ${VERIFY_HOURS} hours. If the button doesn't work, paste this into your browser:<br>${link}</p>` +
        `<p style="color:#666;font-size:13px">If you didn't create a TargetTrace account, you can ignore this email.</p>`,
    });
  } catch (err) {
    console.error("verification email failed:", err instanceof Error ? err.message : "unknown error");
  }
}
