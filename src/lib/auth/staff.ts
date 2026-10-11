import "server-only";
import { NextResponse } from "next/server";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "./user";
import { hasPasskey } from "./passkey";

export const isStaffRole = (role: string) => role === "OPERATOR" || role === "ADMIN";

// For pages: returns the staff user, or null.
// A signed-in staff account counts. So does a valid admin passkey (see passkey.ts): the passkey holder acts as the
// oldest admin account, so approvals and chat replies are recorded against a real user.
export async function getStaff() {
  const user = await getCurrentUser();
  if (user && isStaffRole(user.role)) return user;
  if (await hasPasskey()) {
    return db.user.findFirst({ where: { role: "ADMIN", suspended: false }, orderBy: { createdAt: "asc" } });
  }
  return null;
}

// For staff pages. Call this FIRST in every staff page, before reading any data.
// (A layout is not a security boundary: pages render alongside it, so each page must check for itself.)
export async function assertStaff() {
  const user = await getStaff();
  if (!user) notFound();
  return user;
}

// For API routes. Checks, on the server, that the caller is staff AND that the request came from our own site
// (blocks other websites from making a signed-in staff member's browser do things).
export async function requireStaff(req: Request, opts: { admin?: boolean; write?: boolean } = {}) {
  if (opts.write) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    let ok = false;
    try {
      ok = !!origin && !!host && new URL(origin).host === host;
    } catch {}
    if (!ok) return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  const user = await getStaff();
  if (!user) return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  if (opts.admin && user.role !== "ADMIN") {
    return { error: NextResponse.json({ error: "Only an admin can do this." }, { status: 403 }) };
  }
  return { user };
}
