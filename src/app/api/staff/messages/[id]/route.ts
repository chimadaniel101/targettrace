import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { allow } from "@/lib/auth/throttle";
import { readJson } from "@/lib/http";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Staff can close a conversation (nobody can send in it any more) or open it again.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff(req, { write: true });
  if ("error" in auth) return auth.error;

  if (!(await allow(`staff-write:${auth.user.id}`, 60, 60 * 1000))) return bad("Too many actions. Please wait a moment.", 429);
  const parsed = await readJson<{ action?: string }>(req, 2_000);
  if (!parsed.ok) return bad(parsed.error, parsed.status);
  const { id } = await ctx.params;
  const action = String(parsed.body.action ?? "");
  if (action !== "close" && action !== "reopen") return bad("Unknown action");

  const thread = await db.directThread.findUnique({ where: { id }, select: { id: true } });
  if (!thread) return bad("Not found", 404);
  await db.directThread.update({ where: { id }, data: { closed: action === "close" } });
  return NextResponse.json({ ok: true });
}
