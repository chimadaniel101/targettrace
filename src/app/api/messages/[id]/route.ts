import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/user";
import { allow } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";
import { appendMessage, cleanBody, isUnread, MAX_SHOWN, sideOf, viewOf } from "@/lib/messages";
import { readJson } from "@/lib/http";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function load(id: string) {
  return db.directThread.findUnique({
    where: { id },
    include: { customer: true, worker: { include: { user: true } } },
  });
}

// New messages since `after` (for the live updates on the conversation page). Opening it also marks it as read.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return bad("Please sign in.", 401);
  const { id } = await ctx.params;
  const thread = await load(id);
  const side = thread ? sideOf(thread, user) : null;
  if (!thread || !side) return bad("Not found", 404);

  const afterRaw = new URL(req.url).searchParams.get("after");
  const after = afterRaw ? new Date(afterRaw) : null;
  const rows = await db.directMessage.findMany({
    where: { threadId: id, ...(after && !Number.isNaN(after.getTime()) ? { createdAt: { gte: after } } : {}) },
    orderBy: { createdAt: "desc" },
    take: MAX_SHOWN,
  });
  rows.reverse();

  const markedRead = isUnread(thread, user.id);
  if (markedRead) {
    await db.directThread.update({
      where: { id },
      data: side === "customer" ? { customerReadAt: new Date() } : { workerReadAt: new Date() },
    });
  }
  return NextResponse.json(
    { messages: rows.map((m) => viewOf(m, user.id)), closed: thread.closed, markedRead },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

// Send a message in a conversation you are part of.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return bad("Forbidden", 403);
  const user = await getCurrentUser();
  if (!user) return bad("Please sign in.", 401);
  const { id } = await ctx.params;
  const thread = await load(id);
  const side = thread ? sideOf(thread, user) : null;
  if (!thread || !side) return bad("Not found", 404);

  const parsed = await readJson<{ body?: string }>(req, 10_000);
  if (!parsed.ok) return bad(parsed.error, parsed.status);
  const text = cleanBody(parsed.body.body);
  if (!text) return bad("Write a message first.");
  if (thread.closed) return bad("This conversation was closed by the TargetTrace team.", 403);
  const other = side === "customer" ? thread.worker.user : thread.customer;
  if (other.suspended) return bad("This person can't receive messages right now.", 403);
  if (!(await allow(`dm-msg:${user.id}`, 20, 60 * 1000))) return bad("You are sending messages very quickly. Please wait a moment.", 429);

  const msg = await appendMessage(thread, user, side, text);
  return NextResponse.json({ ok: true, message: viewOf(msg, user.id) });
}
