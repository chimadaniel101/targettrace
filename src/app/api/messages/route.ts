import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/user";
import { allow } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";
import { appendMessage, cleanBody, notifyNewMessage } from "@/lib/messages";
import { readJson } from "@/lib/http";
import { after } from "next/server";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// A customer writes to a verified worker. The first message creates the conversation.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return bad("Forbidden", 403);
  const user = await getCurrentUser();
  if (!user) return bad("Please sign in first.", 401);
  if (user.role !== "CUSTOMER") {
    return bad("Only customer accounts can start a conversation. Workers reply to the customers who write to them.", 403);
  }

  const parsed = await readJson<{ workerId?: string; body?: string }>(req, 10_000);
  if (!parsed.ok) return bad(parsed.error, parsed.status);
  const body = parsed.body;
  const text = cleanBody(body.body);
  if (!text) return bad("Write a message first.");
  if (!(await allow(`dm-msg:${user.id}`, 20, 60 * 1000))) return bad("You are sending messages very quickly. Please wait a moment.", 429);

  const worker = await db.workerProfile.findUnique({
    where: { id: String(body.workerId ?? "") },
    include: { user: true },
  });
  if (!worker || worker.verification !== "VERIFIED" || worker.user.suspended) {
    return bad("This worker is not available for messages.", 404);
  }

  const existing = await db.directThread.findUnique({
    where: { customerId_workerId: { customerId: user.id, workerId: worker.id } },
    include: { customer: true, worker: { include: { user: true } } },
  });
  if (existing) {
    if (existing.closed) return bad("This conversation was closed by the TargetTrace team.", 403);
    await appendMessage(existing, user, "customer", text);
    return NextResponse.json({ ok: true, threadId: existing.id });
  }

  // limits on opening NEW conversations, so one account cannot write to every worker
  if (!(await allow(`dm-new:${user.id}`, 5, 60 * 60 * 1000)) || !(await allow(`dm-new-day:${user.id}`, 15, 24 * 60 * 60 * 1000))) {
    return bad("You have started a lot of conversations. Please try again later.", 429);
  }

  const now = new Date();
  let thread;
  try {
    thread = await db.directThread.create({
      data: {
        customerId: user.id,
        workerId: worker.id,
        lastMessageAt: now,
        lastSenderId: user.id,
        customerReadAt: now,
        messages: { create: { senderId: user.id, body: text, createdAt: now } },
      },
    });
  } catch {
    // two taps at once can try to open the same conversation twice; the second one just needs a retry
    return bad("Something went wrong. Please try again.", 409);
  }
  after(() => notifyNewMessage(worker.user, user.name, thread.id));
  return NextResponse.json({ ok: true, threadId: thread.id });
}
