import "server-only";
import nodemailer from "nodemailer";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type Mail = { to: string; subject: string; text: string; html?: string };

export const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");

// Picks the first provider that is configured:
//   1. SMTP (Gmail app password, or any SMTP service): SMTP_HOST, SMTP_USER, SMTP_PASS
//   2. Resend: RESEND_API_KEY and MAIL_FROM
//   3. Development only: write the email to storage/outbox/ so it can be read and tested locally
// Never throws: callers must behave the same whether or not the email was delivered.
export async function sendMail(mail: Mail): Promise<{ sent: boolean; via: string }> {
  // MAIL_MODE=outbox (development only): send nothing, save emails to storage/outbox/ instead. Used when testing.
  const outboxOnly = process.env.MAIL_MODE === "outbox" && process.env.NODE_ENV !== "production";
  try {
    if (!outboxOnly && process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const port = Number(process.env.SMTP_PORT || 465);
      const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        requireTLS: port !== 465, // on 587 etc., refuse to send the login unless the connection is encrypted
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS.replace(/\s+/g, "") },
      });
      await transport.sendMail({
        from: process.env.MAIL_FROM || `TargetTrace <${process.env.SMTP_USER}>`,
        to: mail.to,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      });
      return { sent: true, via: "smtp" };
    }

    if (!outboxOnly && process.env.RESEND_API_KEY && process.env.MAIL_FROM) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: process.env.MAIL_FROM, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html }),
      });
      if (!res.ok) throw new Error(`Resend responded ${res.status}`);
      return { sent: true, via: "resend" };
    }

    if (process.env.NODE_ENV !== "production") {
      const dir = path.join(process.cwd(), "storage", "outbox");
      await mkdir(dir, { recursive: true });
      const safe = mail.to.replace(/[^\w.@-]/g, "_");
      await writeFile(
        path.join(dir, `${Date.now()}-${safe}.txt`),
        `To: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n`,
      );
      return { sent: true, via: "dev-outbox" };
    }

    console.error("No email provider configured (set SMTP_* or RESEND_API_KEY + MAIL_FROM). Email was not sent.");
    return { sent: false, via: "none" };
  } catch (err) {
    console.error("Email sending failed:", err instanceof Error ? err.message : "unknown error");
    return { sent: false, via: "error" };
  }
}
