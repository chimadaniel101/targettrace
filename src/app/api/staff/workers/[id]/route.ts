import { NextResponse, after } from "next/server";
import { db } from "@/lib/db";
import { sendDecisionEmail } from "@/lib/decisionEmails";
import { allow } from "@/lib/auth/throttle";
import { readJson } from "@/lib/http";
import { cleanMultiline } from "@/lib/text";
import { requireStaff } from "@/lib/auth/staff";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const parsed = await readJson<{ action?: string; note?: string }>(req, 5_000);
  if (!parsed.ok) return bad(parsed.error, parsed.status);
  const action = String(parsed.body.action ?? "");
  const note = cleanMultiline(parsed.body.note, 500);

  // suspending an account is admin-only
  const needsAdmin = action === "suspend" || action === "unsuspend";
  const auth = await requireStaff(req, { write: true, admin: needsAdmin });
  if ("error" in auth) return auth.error;
  if (!(await allow(`staff-write:${auth.user.id}`, 60, 60 * 1000))) return bad("Too many actions. Please wait a moment.", 429);

  const { id } = await ctx.params;
  const w = await db.workerProfile.findUnique({
    where: { id },
    include: { qualifications: { select: { id: true } }, user: { select: { name: true, email: true, emailVerifiedAt: true } } },
  });
  if (!w) return bad("Worker not found", 404);

  if (action === "approve") {
    if (!w.user.emailVerifiedAt) return bad("This worker hasn't confirmed their email address yet.");
    if (w.qualifications.length === 0) return bad("This worker hasn't uploaded any qualifications yet.");
    await db.workerProfile.update({
      where: { id },
      data: { verification: "VERIFIED", verificationNote: note || null, verifiedAt: new Date(), verifiedById: auth.user.id },
    });
    after(() => sendDecisionEmail(w.user, "approved", note));
  } else if (action === "reject" || action === "unverify") {
    if (note.length < 5) return bad("Please write a short note explaining why, so the worker knows what to fix.");
    await db.workerProfile.update({
      where: { id },
      data: { verification: "UNVERIFIED", verificationNote: note, verifiedAt: null, verifiedById: auth.user.id },
    });
    after(() => sendDecisionEmail(w.user, action === "reject" ? "sent_back" : "unverified", note));
  } else if (action === "suspend" || action === "unsuspend") {
    await db.user.update({ where: { id: w.userId }, data: { suspended: action === "suspend" } });
    after(() => sendDecisionEmail(w.user, action === "suspend" ? "suspended" : "restored", note));
  } else {
    return bad("Unknown action");
  }
  return NextResponse.json({ ok: true });
}
