import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { claudeEnabled, claudeReply } from "@/lib/chat/claude";
import { ruleBasedReply, type BotReply } from "@/lib/chat/rules";

const publicMsg = (m: { id: string; sender: string; body: string; createdAt: Date }) => ({
  id: m.id, sender: m.sender, body: m.body, at: m.createdAt.toISOString(),
});

// GET /api/chat?id=...  -> messages (the widget polls this so operator replies show up)
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ messages: [] });
  const convo = await db.conversation.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" }, take: 200 } },
  });
  if (!convo) return NextResponse.json({ messages: [] });
  return NextResponse.json({ mode: convo.mode, messages: convo.messages.map(publicMsg) });
}

// POST { conversationId?, message }
export async function POST(req: Request) {
  let body: { conversationId?: string; message?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  const text = (body.message ?? "").trim().slice(0, 2000);
  if (!text) return NextResponse.json({ error: "Empty message" }, { status: 400 });

  let convo = body.conversationId
    ? await db.conversation.findUnique({ where: { id: body.conversationId } })
    : null;
  if (!convo) convo = await db.conversation.create({ data: {} });

  await db.message.create({ data: { conversationId: convo.id, sender: "CUSTOMER", body: text } });
  if (convo.status === "CLOSED") {
    await db.conversation.update({ where: { id: convo.id }, data: { status: "ACTIVE" } });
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

  let reply: BotReply;
  try {
    reply = claudeEnabled()
      ? await claudeReply(
          convo.id,
          history.map((m) => ({ role: m.sender === "CUSTOMER" ? ("user" as const) : ("assistant" as const), content: m.body })),
        )
      : await ruleBasedReply(convo.id, customerTexts);
  } catch (err) {
    console.error("chat bot error, using built-in assistant:", err);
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
