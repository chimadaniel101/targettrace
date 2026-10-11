import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdminPasskey } from "@/lib/auth/passkey";
import { allow, clientIp } from "@/lib/auth/throttle";
import { readJson } from "@/lib/http";
import { cleanLine } from "@/lib/text";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Passkey holders only: record a payment received from a worker, or void a mistaken one.
export async function POST(req: Request) {
  const auth = await requireAdminPasskey(req, { write: true });
  if ("error" in auth) return auth.error;
  if (!(await allow(`payments:${clientIp(req)}`, 30, 60 * 1000))) return bad("Too many requests. Please wait a moment.", 429);

  const parsed = await readJson<{ action?: string; email?: string; amount?: unknown; note?: string; reference?: string; id?: string }>(req, 5_000);
  if (!parsed.ok) return bad(parsed.error, parsed.status);
  const body = parsed.body;

  if (body.action === "void") {
    const id = String(body.id ?? "");
    const p = await db.payment.findUnique({ where: { id } });
    if (!p) return bad("Payment not found", 404);
    await db.payment.update({ where: { id }, data: { status: "VOID" } });
    return NextResponse.json({ ok: true });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const amount = Number(String(body.amount ?? "").replace(/[,\s$]/g, ""));
  const note = cleanLine(body.note, 300);
  const reference = cleanLine(body.reference, 100) || null;

  if (!Number.isInteger(amount) || amount <= 0 || amount > 100_000_000) return bad("Enter the amount in US dollars, as a whole number.");
  const worker = await db.workerProfile.findFirst({ where: { user: { email } } });
  if (!worker) return bad("No worker has that email address.");
  if (reference && (await db.payment.findUnique({ where: { reference } }))) return bad("That reference has already been recorded.");

  await db.payment.create({
    data: { workerId: worker.id, amount, plan: worker.plan, reference, note, method: "MANUAL", recordedById: null },
  });
  return NextResponse.json({ ok: true });
}
