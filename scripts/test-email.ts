// Checks your email settings and sends one real test email.
//
//   npm run test-email -- you@example.com
//
// Reads SMTP_* from .env. Never prints your password.
import "dotenv/config";
import nodemailer from "nodemailer";

async function main() {
  const to = (process.argv[2] ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) {
    console.error("Usage: npm run test-email -- you@example.com   (the address that should receive the test)");
    process.exit(1);
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
  const missing = (["SMTP_HOST", "SMTP_USER", "SMTP_PASS"] as const).filter((k) => !process.env[k]?.trim());
  if (missing.length) {
    console.error(`Not set yet in .env: ${missing.join(", ")}`);
    console.error("Open .env, fill them in, save the file, and run this again.");
    process.exit(1);
  }

  const port = Number(SMTP_PORT || 465);
  const pass = SMTP_PASS!.replace(/\s+/g, ""); // Google shows app passwords in groups of 4; spaces don't matter
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465, // on 587 etc., refuse to send the login unless the connection is encrypted
    auth: { user: SMTP_USER, pass },
  });

  console.log(`Connecting to ${SMTP_HOST}:${port} as ${SMTP_USER} ...`);
  try {
    await transport.verify();
    console.log("Login worked.");
    await transport.sendMail({
      from: MAIL_FROM || `TargetTrace <${SMTP_USER}>`,
      to,
      subject: "TargetTrace test email",
      text: "If you can read this, TargetTrace can send email. Password-reset and confirmation emails will now arrive.",
    });
    console.log(`Sent a test email to ${to}. Check the inbox (and spam folder).`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("\nFAILED:", msg.split("\n")[0]);
    if (/535|Invalid login|BadCredentials|Username and Password not accepted/i.test(msg)) {
      console.error("-> Google rejected the login. Use a 16-character APP PASSWORD (not your normal Gmail password),");
      console.error("   and SMTP_USER must be the same Gmail address the app password was created for.");
    } else if (/534|Application-specific password/i.test(msg)) {
      console.error("-> Turn on 2-step verification for the Google account, then create an app password.");
    } else if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ESOCKET/i.test(msg)) {
      console.error("-> Couldn't reach the mail server. Check SMTP_HOST (smtp.gmail.com), SMTP_PORT (465) and your internet.");
    }
    process.exit(1);
  }
}

main();
