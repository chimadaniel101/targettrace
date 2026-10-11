import "server-only";
import { after } from "next/server";
import { db } from "@/lib/db";
import { appUrl, sendMail } from "@/lib/mailer";
import { cleanMultiline } from "@/lib/text";
import { allow } from "@/lib/auth/throttle";

// Private messages between a customer and a worker (see DirectThread in prisma/schema.prisma).

export const MAX_BODY = 2000;
export const MAX_SHOWN = 300; // most recent messages shown when a conversation is opened

// Plain text only: no control or hidden direction characters, tidy line breaks, limited length.
export const cleanBody = (raw: unknown) => cleanMultiline(raw, MAX_BODY);

type Who = { id: string; workerProfile?: { id: string } | null };
export type Side = "customer" | "worker";

export function sideOf(thread: { customerId: string; workerId: string }, user: Who): Side | null {
  if (thread.customerId === user.id) return "customer";
  if (user.workerProfile && user.workerProfile.id === thread.workerId) return "worker";
  return null;
}

type ReadState = {
  customerId: string;
  lastSenderId: string | null;
  lastMessageAt: Date;
  customerReadAt: Date | null;
  workerReadAt: Date | null;
};

// Does this user have something in this conversation they have not seen yet?
export function isUnread(t: ReadState, userId: string) {
  if (!t.lastSenderId || t.lastSenderId === userId) return false;
  const readAt = t.customerId === userId ? t.customerReadAt : t.workerReadAt;
  return !readAt || readAt < t.lastMessageAt;
}

export async function unreadThreadCount(user: Who) {
  const where = [{ customerId: user.id }, ...(user.workerProfile ? [{ workerId: user.workerProfile.id }] : [])];
  const threads = await db.directThread.findMany({
    where: { OR: where },
    select: { customerId: true, lastSenderId: true, lastMessageAt: true, customerReadAt: true, workerReadAt: true },
    orderBy: { lastMessageAt: "desc" },
    take: 200,
  });
  return threads.filter((t) => isUnread(t, user.id)).length;
}

export const viewOf = (m: { id: string; senderId: string; body: string; createdAt: Date }, userId: string) => ({
  id: m.id,
  mine: m.senderId === userId,
  body: m.body,
  at: m.createdAt.toISOString(),
});

type Person = { id: string; name: string; email: string; emailVerifiedAt: Date | null; suspended: boolean };
type ThreadFull = ReadState & {
  id: string;
  workerId: string;
  customer: Person;
  worker: { user: Person };
};

// Adds a message to an existing conversation and emails the other person, unless they already have an unread
// message waiting from the same sender (so a burst of messages sends one email, not ten). notifyNewMessage then
// applies a further cooldown per conversation, so a live chat does not send an email per message either.
export async function appendMessage(thread: ThreadFull, sender: Person, side: Side, body: string) {
  const now = new Date();
  const recipient = side === "customer" ? thread.worker.user : thread.customer;
  const recipientReadAt = side === "customer" ? thread.workerReadAt : thread.customerReadAt;
  const alreadyWaiting =
    thread.lastSenderId === sender.id && (!recipientReadAt || recipientReadAt < thread.lastMessageAt);

  const [msg] = await db.$transaction([
    db.directMessage.create({ data: { threadId: thread.id, senderId: sender.id, body, createdAt: now } }),
    db.directThread.update({
      where: { id: thread.id },
      data: {
        lastMessageAt: now,
        lastSenderId: sender.id,
        ...(side === "customer" ? { customerReadAt: now } : { workerReadAt: now }),
      },
    }),
  ]);
  if (!alreadyWaiting) after(() => notifyNewMessage(recipient, sender.name, thread.id));
  return msg;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// How often one person is emailed about one conversation. In a live back-and-forth chat every message is read within
// seconds, so without this each message would send an email; with it, the first message emails and the next ones in
// the following minutes do not (the person is already in the conversation, and they still see everything on the site).
const MAIL_COOLDOWN_MS = 35 * 60 * 1000;
const MAIL_PER_PERSON_PER_HOUR = 20;

// Tells someone they have a new message. The text of the message is never put in the email.
// Never throws, and only goes to addresses that have been confirmed.
export async function notifyNewMessage(
  to: { id: string; name: string; email: string; emailVerifiedAt: Date | null; suspended: boolean },
  fromName: string,
  threadId: string,
) {
  try {
    if (!to.emailVerifiedAt || to.suspended) return;
    if (!(await allow(`dm-mail:${threadId}:${to.id}`, 1, MAIL_COOLDOWN_MS))) return; // already emailed about this conversation recently
    if (!(await allow(`dm-mail-all:${to.id}`, MAIL_PER_PERSON_PER_HOUR, 60 * 60 * 1000))) return; // never a flood, whoever writes
    const first = (to.name.split(" ")[0] || "there").replace(/[\r\n]/g, " ");
    const from = fromName.replace(/[\r\n]/g, " ");
    const link = `${appUrl()}/messages/${threadId}`;
    await sendMail({
      to: to.email,
      subject: "You have a new message on TargetTrace",
      text:
        `Hi ${first},\n\n${from} sent you a message on TargetTrace.\n\nRead it and reply here:\n${link}\n\n` +
        `For your safety, keep your conversations on TargetTrace and never share passwords or card numbers.\n\nTargetTrace`,
      html:
        `<p>Hi ${esc(first)},</p><p>${esc(from)} sent you a message on TargetTrace.</p>` +
        `<p><a href="${link}" style="background:#f6ad08;color:#1a1204;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">Read and reply</a></p>` +
        `<p style="color:#666;font-size:13px">For your safety, keep your conversations on TargetTrace and never share passwords or card numbers.</p>`,
    });
  } catch (err) {
    console.error("message notification failed:", err instanceof Error ? err.message : "unknown error");
  }
}
