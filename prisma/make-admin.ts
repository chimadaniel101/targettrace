// Create or promote a staff account. Runs on YOUR computer only; there is no public way to become staff.
//
//   npm run make-admin -- you@example.com
//   npm run make-admin -- you@example.com "Your Name"
//   npm run make-admin -- you@example.com "Your Name" OPERATOR     (role: ADMIN is the default)
//
// If the email already has an account, it is promoted. Otherwise a new account is created
// with a random password that is printed ONCE. Set ADMIN_PASSWORD in the environment to choose your own.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;
const db = new PrismaClient();

// Same settings and format as src/lib/auth/password.ts (scrypt2$N$r$p$salt$key)
async function hash(password: string) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64, { N: 65536, r: 8, p: 2, maxmem: 256 * 1024 * 1024 });
  return `scrypt2$65536$8$2$${salt.toString("hex")}$${key.toString("hex")}`;
}

async function main() {
  const [emailArg, nameArg, roleArg] = process.argv.slice(2);
  const email = (emailArg ?? "").trim().toLowerCase();
  const role = (roleArg ?? "ADMIN").toUpperCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !["ADMIN", "OPERATOR"].includes(role)) {
    console.error('Usage: npm run make-admin -- you@example.com ["Your Name"] [ADMIN|OPERATOR]');
    process.exit(1);
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    await db.user.update({
      where: { id: existing.id },
      data: { role, suspended: false, emailVerifiedAt: existing.emailVerifiedAt ?? new Date() },
    });
    console.log(`${email} is now ${role}. Sign in with your existing password, then open /staff`);
    return;
  }

  const password = process.env.ADMIN_PASSWORD || randomBytes(12).toString("base64url");
  if (password.length < 8) {
    console.error("ADMIN_PASSWORD must be at least 8 characters.");
    process.exit(1);
  }
  await db.user.create({
    data: { email, name: nameArg?.trim() || "TargetTrace staff", role, passwordHash: await hash(password), emailVerifiedAt: new Date() },
  });
  console.log(`Created ${role} account for ${email}`);
  if (!process.env.ADMIN_PASSWORD) {
    console.log(`\n  Temporary password (shown once, save it now):  ${password}\n`);
  }
  console.log("Sign in at /signin, then open /staff");
}

main().finally(() => db.$disconnect());
