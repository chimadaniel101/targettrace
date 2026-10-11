import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/auth/staff";
import { allow } from "@/lib/auth/throttle";
import { readJson } from "@/lib/http";
import { cleanMultiline } from "@/lib/text";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

const view = (m: { id: string; sender: string; body: string; createdAt: Date }) => ({
  id: m.id, sender: m.sender, body: m.body, at: m.createdAt.toISOString(),
});

// Live transcript for the staff chat screen.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff(req);
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const c = await db.conversation.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" }, take: 500 } },
  });
  if (!c) return bad("Not found", 404);
  return NextResponse.json({ mode: c.mode, needsHuman: c.needsHuman, status: c.status, messages: c.messages.map(view) });
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireStaff(req, { write: true });
  if ("error" in auth) return auth.error;
  if (!(await allow(`staff-write:${auth.user.id}`, 60, 60 * 1000))) return bad("Too many actions. Please wait a moment.", 429);

  const parsed = await readJson<{ action?: string; body?: string }>(req, 10_000);
  if (!parsed.ok) return bad(parsed.error, parsed.status);
  const body = parsed.body;
  const { id } = await ctx.params;
  const c = await db.conversation.findUnique({ where: { id } });
  if (!c) return bad("Not found", 404);

  const action = String(body.action ?? "");
  if (action === "reply") {
    const text = cleanMultiline(body.body, 2000);
    if (!text) return bad("Write a message first.");
    // The first human reply takes the conversation over from the bot.
    const msg = await db.message.create({ data: { conversationId: id, sender: "OPERATOR", body: text } });
    await db.conversation.update({
      where: { id },
      data: { mode: "HUMAN", needsHuman: false, status: "ACTIVE", operatorId: auth.user.id },
    });
    return NextResponse.json({ ok: true, message: view(msg) });
  }
  if (action === "handback") {
    await db.conversation.update({ where: { id }, data: { mode: "BOT", needsHuman: false } });
    return NextResponse.json({ ok: true });
  }
  if (action === "resolve") {
    await db.conversation.update({ where: { id }, data: { needsHuman: false, status: "CLOSED" } });
    return NextResponse.json({ ok: true });
  }
  return bad("Unknown action");
}
