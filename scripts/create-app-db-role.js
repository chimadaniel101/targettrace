// Creates (or refreshes) the LIMITED database account the running website uses, so a bug or a stolen link cannot
// drop tables or change the database's structure. The account may only read and change rows.
//
// It also proves the limits by trying forbidden things (create/drop/truncate/alter, reading the migration history,
// creating accounts or databases) and refuses to save anything unless every check behaves as intended.
//
// Usage (from the project folder):
//   node scripts/create-app-db-role.js <env file with the OWNER links> <label> <output file for the new links>
// The env file must hold DATABASE_URL (pooled) and DIRECT_URL (direct), both owner links, for the branch to protect.
// Nothing secret is printed. The output file is JSON { pooled, direct } for the new account: put `pooled` in
// DATABASE_URL (what the site uses). Keep DIRECT_URL as the OWNER link: `prisma migrate deploy` needs it.
// Safe to run again: it just sets a new password and re-applies the same permissions.
// Tables added by later migrations get row access automatically (ALTER DEFAULT PRIVILEGES).
const fs = require("fs");
const crypto = require("crypto");
const { PrismaClient } = require("@prisma/client");

const [envFile, label, outFile] = process.argv.slice(2);
if (!envFile || !label || !outFile) {
  console.log("usage: node scripts/create-app-db-role.js <env file with the OWNER links> <label> <output file>");
  process.exit(1);
}
const read = (k) => (fs.readFileSync(envFile, "utf8").match(new RegExp("^" + k + '="?([^"\\r\\n]+)"?', "m")) || [])[1];
const ownerDirect = read("DIRECT_URL");
const ownerPooled = read("DATABASE_URL");
const ROLE = process.env.APP_DB_ROLE || "app_runtime"; // the name can be changed with APP_DB_ROLE (used for testing the script)
const pw = crypto.randomBytes(24).toString("hex");
const swap = (link) => { const u = new URL(link); u.username = ROLE; u.password = pw; return u.toString(); };
const ownerName = decodeURIComponent(new URL(ownerDirect).username);
const q = (s) => '"' + s.replace(/"/g, '""') + '"';

const log = (s) => console.log(s);

(async () => {
  const owner = new PrismaClient({ datasources: { db: { url: ownerDirect } } });
  // 1) the account: can log in, nothing else (no superuser, no creating databases or roles, no bypassing row security)
  const exists = await owner.$queryRawUnsafe(`SELECT 1 FROM pg_roles WHERE rolname = '${ROLE}'`);
  if (exists.length) {
    // already there from an earlier run: just a new password (its limits were set when it was created and are re-checked below)
    await owner.$executeRawUnsafe(`ALTER ROLE ${q(ROLE)} WITH LOGIN PASSWORD '${pw}'`);
  } else {
    await owner.$executeRawUnsafe(`CREATE ROLE ${q(ROLE)} WITH LOGIN PASSWORD '${pw}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS`);
  }
  // make sure it did not inherit the platform's all-powerful group
  await owner.$executeRawUnsafe(`DO $$ BEGIN IF pg_has_role('${ROLE}', 'neon_superuser', 'member') THEN EXECUTE 'REVOKE neon_superuser FROM ${ROLE}'; END IF; EXCEPTION WHEN undefined_object THEN NULL; END $$`);

  // 2) what it may do: read and change rows in the site's tables. Nothing else.
  await owner.$executeRawUnsafe(`GRANT USAGE ON SCHEMA public TO ${q(ROLE)}`);
  await owner.$executeRawUnsafe(`REVOKE CREATE ON SCHEMA public FROM ${q(ROLE)}`);
  await owner.$executeRawUnsafe(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${q(ROLE)}`);
  await owner.$executeRawUnsafe(`REVOKE ALL ON TABLE "_prisma_migrations" FROM ${q(ROLE)}`);
  // tables added by future migrations (run as the owner) get the same row access automatically
  await owner.$executeRawUnsafe(`ALTER DEFAULT PRIVILEGES FOR ROLE ${q(ownerName)} IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${q(ROLE)}`);
  const attrs = await owner
    .$queryRawUnsafe(`SELECT rolsuper, rolcreatedb, rolcreaterole, rolbypassrls, pg_has_role('${ROLE}','neon_superuser','member') AS in_neon_superuser FROM pg_roles WHERE rolname='${ROLE}'`)
    .catch(async () => owner.$queryRawUnsafe(`SELECT rolsuper, rolcreatedb, rolcreaterole, rolbypassrls, false AS in_neon_superuser FROM pg_roles WHERE rolname='${ROLE}'`));
  log(`[${label}] role attributes: superuser=${attrs[0].rolsuper} createdb=${attrs[0].rolcreatedb} createrole=${attrs[0].rolcreaterole} bypassrls=${attrs[0].rolbypassrls} neon_superuser=${attrs[0].in_neon_superuser}`);
  const risky = attrs[0].rolsuper || attrs[0].rolcreatedb || attrs[0].rolcreaterole || attrs[0].rolbypassrls || attrs[0].in_neon_superuser;
  await owner.$disconnect();
  if (risky) { log(`[${label}] RESULT: the account has powers it should not have, nothing saved`); process.exit(3); }

  // 3) prove it, through the same pooled route the website uses
  const pooled = swap(ownerPooled);
  const direct = swap(ownerDirect);
  const app = new PrismaClient({ datasources: { db: { url: pooled } } });
  const short = (e) => String(e.message || e).split("\n").slice(-1)[0].slice(0, 90);
  // shouldWork = true: the action must succeed. shouldWork = false: it must be refused.
  const attempt = async (name, fn, shouldWork) => {
    try {
      await fn();
      log(`[${label}] ${shouldWork ? "OK     " : "BAD    "}${name}: ${shouldWork ? "allowed (as intended)" : "ALLOWED (should have been refused)"}`);
      return shouldWork;
    } catch (e) {
      log(`[${label}] ${shouldWork ? "BAD    " : "OK     "}${name}: ${shouldWork ? "refused (should have worked: " + short(e) + ")" : "refused (as intended)"}`);
      return !shouldWork;
    }
  };
  let good = true;
  good = (await attempt("read the User table", () => app.$queryRaw`SELECT count(*)::int FROM "User"`, true)) && good;
  good = (await attempt("write rows (insert, update, delete, then undone)", async () => {
    await app.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`INSERT INTO "RateLimit" ("key","count") VALUES ('role-check-${Date.now()}', 1)`);
      await tx.$executeRawUnsafe(`UPDATE "RateLimit" SET "count" = 2 WHERE "key" LIKE 'role-check-%'`);
      await tx.$executeRawUnsafe(`DELETE FROM "RateLimit" WHERE "key" LIKE 'role-check-%'`);
      throw new Error("rollback on purpose");
    }).catch((e) => { if (!/rollback on purpose/.test(e.message)) throw e; });
  }, true)) && good;
  good = (await attempt("create a table", () => app.$executeRawUnsafe(`CREATE TABLE zz_should_fail (id int)`), false)) && good;
  good = (await attempt("drop the User table", () => app.$executeRawUnsafe(`DROP TABLE "User"`), false)) && good;
  good = (await attempt("truncate the User table", () => app.$executeRawUnsafe(`TRUNCATE TABLE "User" CASCADE`), false)) && good;
  good = (await attempt("alter the User table", () => app.$executeRawUnsafe(`ALTER TABLE "User" ADD COLUMN zz_should_fail int`), false)) && good;
  good = (await attempt("read the migration history table", () => app.$queryRaw`SELECT count(*) FROM "_prisma_migrations"`, false)) && good;
  good = (await attempt("create another login account", () => app.$executeRawUnsafe(`CREATE ROLE zz_should_fail LOGIN`), false)) && good;
  good = (await attempt("create a database", () => app.$executeRawUnsafe(`CREATE DATABASE zz_should_fail`), false)) && good;
  await app.$disconnect();

  if (!good) { log(`[${label}] RESULT: NOT SAFE TO USE, nothing saved`); process.exit(3); }
  fs.writeFileSync(outFile, JSON.stringify({ pooled, direct }));
  log(`[${label}] RESULT: all checks as intended; limited links saved to the output file`);
})().catch((e) => {
  console.log("FAILED:", String(e.message || e).split("\n").slice(-2).join(" ").replace(/postgres(ql)?:\/\/\S+/g, "[link hidden]"));
  process.exit(1);
});
