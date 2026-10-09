import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { hasPasskey } from "@/lib/auth/passkey";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Admin only: record a payment received from a worker, or void a mistaken one.
export async function POST(req: Request) {
  const auth = await requireStaff(req, { write: true, admin: true });
  if ("error" in auth) return auth.error;
  if (!(await hasPasskey(auth.user.id))) return bad("Enter your passkey first.", 403);

  let body: { action?: string; email?: string; amount?: unknown; note?: string; reference?: string; id?: string };
  try {
    body = await req.json();
  } catch {
    return bad("Bad request");
  }

  if (body.action === "void") {
    const id = String(body.id ?? "");
    const p = await db.payment.findUnique({ where: { id } });
    if (!p) return bad("Payment not found", 404);
    await db.payment.update({ where: { id }, data: { status: "VOID" } });
    return NextResponse.json({ ok: true });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const amount = Number(String(body.amount ?? "").replace(/[,\s₦]/g, ""));
  const note = String(body.note ?? "").trim().slice(0, 300);
  const reference = String(body.reference ?? "").trim().slice(0, 100) || null;

  if (!Number.isInteger(amount) || amount <= 0 || amount > 100_000_000) return bad("Enter the amount in naira, as a whole number.");
  const worker = await db.workerProfile.findFirst({ where: { user: { email } } });
  if (!worker) return bad("No worker has that email address.");
  if (reference && (await db.payment.findUnique({ where: { reference } }))) return bad("That reference has already been recorded.");

  await db.payment.create({
    data: { workerId: worker.id, amount, plan: worker.plan, reference, note, method: "MANUAL", recordedById: auth.user.id },
  });
  return NextResponse.json({ ok: true });
}
