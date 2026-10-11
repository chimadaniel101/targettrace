import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Staff can close a conversation (nobody can send in it any more) or open it again.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff(req, { write: true });
  if ("error" in auth) return auth.error;

  let body: { action?: string };
  try {
    body = await req.json();
  } catch {
    return bad("Bad request");
  }
  const { id } = await ctx.params;
  const action = String(body.action ?? "");
  if (action !== "close" && action !== "reopen") return bad("Unknown action");

  const thread = await db.directThread.findUnique({ where: { id }, select: { id: true } });
  if (!thread) return bad("Not found", 404);
  await db.directThread.update({ where: { id }, data: { closed: action === "close" } });
  return NextResponse.json({ ok: true });
}
