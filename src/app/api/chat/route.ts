import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { randomBytes } from "node:crypto";
import { allow, clientIp } from "@/lib/auth/throttle";
import { sameOrigin } from "@/lib/auth/origin";
import { readJson } from "@/lib/http";
import { cleanMultiline } from "@/lib/text";
import { chatReply } from "@/lib/chat/ai";
import { ruleBasedReply, type BotReply } from "@/lib/chat/rules";

const publicMsg = (m: { id: string; sender: string; body: string; createdAt: Date }) => ({
  id: m.id, sender: m.sender, body: m.body, at: m.createdAt.toISOString(),
});

// GET /api/chat?id=...  -> messages (the widget polls this so operator replies show up)
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ messages: [] });
  // the widget asks every few seconds while it is open; this stops anyone from asking for ids in bulk
  if (!(await allow(`chat-read:${clientIp(req)}`, 600, 10 * 60 * 1000))) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }
  const convo = await db.conversation.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" }, take: 200 } },
  });
  if (!convo) return NextResponse.json({ messages: [] });
  return NextResponse.json({ mode: convo.mode, messages: convo.messages.map(publicMsg) });
}

const MAX_MESSAGES_PER_CHAT = 120;

// POST { conversationId?, message }
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = await readJson<{ conversationId?: string; message?: string }>(req, 10_000);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const body = parsed.body;
  const text = cleanMultiline(body.message, 2000);
  if (!text) return NextResponse.json({ error: "Empty message" }, { status: 400 });

  // Each message can cost money once Claude is on, so one visitor can't send them without limit.
  if (!(await allow(`chat-ip:${clientIp(req)}`, 40, 10 * 60 * 1000))) {
    return NextResponse.json({ error: "You're sending messages very quickly. Please wait a minute and try again." }, { status: 429 });
  }

  let convo = body.conversationId
    ? await db.conversation.findUnique({ where: { id: body.conversationId } })
    : null;
  // The conversation id is what lets a browser read its own chat back, so new ones get a long random id nobody can guess.
  if (!convo) convo = await db.conversation.create({ data: { id: randomBytes(18).toString("base64url") } });

  await db.message.create({ data: { conversationId: convo.id, sender: "CUSTOMER", body: text } });
  if (convo.status === "CLOSED") {
    await db.conversation.update({ where: { id: convo.id }, data: { status: "ACTIVE" } });
  }

  // A very long conversation (or a script) stops here: hand it to the team instead of paying for more replies.
  if ((await db.message.count({ where: { conversationId: convo.id } })) > MAX_MESSAGES_PER_CHAT && convo.mode !== "HUMAN") {
    const saved = await db.message.create({
      data: {
        conversationId: convo.id,
        sender: "BOT",
        body: "This chat has become very long, so I've passed it to our team. They'll reply here. You can also leave your phone number and they'll call you.",
      },
    });
    await db.conversation.update({ where: { id: convo.id }, data: { needsHuman: true } });
    return NextResponse.json({ conversationId: convo.id, reply: publicMsg(saved), workers: [], handoff: true });
  }

  // A human has taken over: store the message and flag it, the operator replies from the staff inbox.
  if (convo.mode === "HUMAN") {
    await db.conversation.update({ where: { id: convo.id }, data: { needsHuman: true } });
    return NextResponse.json({ conversationId: convo.id, reply: null, mode: "HUMAN" });
  }

  const history = await db.message.findMany({
    where: { conversationId: convo.id },
    orderBy: { createdAt: "asc" },
    take: 40,
  });
  const customerTexts = history.filter((m) => m.sender === "CUSTOMER").map((m) => m.body);

  // chatReply decides built-in vs AI, and already falls back to the built-in assistant if an AI call fails
  let reply: BotReply;
  try {
    reply = await chatReply(
      convo.id,
      history.map((m) => ({ role: m.sender === "CUSTOMER" ? ("user" as const) : ("assistant" as const), content: m.body })),
    );
  } catch (err) {
    console.error("chat: unexpected error, using built-in assistant:", err instanceof Error ? err.message : "unknown error");
    reply = await ruleBasedReply(convo.id, customerTexts);
  }

  const saved = await db.message.create({ data: { conversationId: convo.id, sender: "BOT", body: reply.text } });
  return NextResponse.json({
    conversationId: convo.id,
    reply: publicMsg(saved),
    workers: reply.workers ?? [],
    handoff: Boolean(reply.handoff),
  });
}
