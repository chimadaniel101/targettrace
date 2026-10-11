import "server-only";
import { appUrl, sendMail } from "@/lib/mailer";
import { CONTACT_EMAIL } from "@/components/LegalPage";

// Emails a worker when staff make a decision about their account. Never throws (sendMail never throws either),
// so a mail problem can never undo or block the decision itself.
export type Decision = "approved" | "sent_back" | "unverified" | "suspended" | "restored";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

type Copy = { subject: string; lines: string[]; noteLabel?: string; cta?: { label: string; path: string } };

function copyFor(kind: Decision): Copy {
  switch (kind) {
    case "approved":
      return {
        subject: "You are verified on TargetTrace",
        lines: [
          "Good news. Your application has been reviewed and approved. You are now a verified worker, and customers can find you in search.",
        ],
        noteLabel: "A note from our team",
        cta: { label: "Open my dashboard", path: "/dashboard" },
      };
    case "sent_back":
      return {
        subject: "Your TargetTrace application needs changes",
        lines: [
          "We reviewed your application and could not approve it yet. Please read the note below, fix what it asks for, and upload your documents again. We will review it again as soon as you do.",
        ],
        noteLabel: "What to fix",
        cta: { label: "Update my application", path: "/dashboard" },
      };
    case "unverified":
      return {
        subject: "Your TargetTrace verification has been removed",
        lines: [
          "Your verified status has been removed, so you no longer appear in customer search. Please read the reason below. Once the problem is fixed, you can upload your documents again and ask for another review.",
        ],
        noteLabel: "Reason",
        cta: { label: "Open my dashboard", path: "/dashboard" },
      };
    case "suspended":
      return {
        subject: "Your TargetTrace account has been suspended",
        lines: [
          "Your account has been suspended. You cannot sign in, and you are hidden from customer search until it is restored.",
          `If you think this is a mistake, reply to us at ${CONTACT_EMAIL}.`,
        ],
        noteLabel: "Reason",
      };
    case "restored":
      return {
        subject: "Your TargetTrace account has been restored",
        lines: ["Your account has been restored. You can sign in again."],
        noteLabel: "A note from our team",
        cta: { label: "Sign in", path: "/signin" },
      };
  }
}

export async function sendDecisionEmail(user: { name: string; email: string }, kind: Decision, note?: string | null) {
  try {
    const c = copyFor(kind);
    const first = user.name.split(" ")[0] || "there";
    const cleanNote = (note ?? "").trim();
    const link = c.cta ? `${appUrl()}${c.cta.path}` : null;

    const text =
      `Hi ${first},\n\n${c.lines.join("\n\n")}\n\n` +
      (cleanNote ? `${c.noteLabel}: ${cleanNote}\n\n` : "") +
      (link ? `${c.cta!.label}: ${link}\n\n` : "") +
      `TargetTrace`;

    const html =
      `<p>Hi ${esc(first)},</p>` +
      c.lines.map((l) => `<p>${esc(l)}</p>`).join("") +
      (cleanNote
        ? `<p style="border-left:3px solid #f6ad08;padding:8px 14px;background:#faf6ea;color:#222"><strong>${esc(c.noteLabel ?? "Note")}:</strong><br>${esc(cleanNote).replace(/\n/g, "<br>")}</p>`
        : "") +
      (link
        ? `<p><a href="${link}" style="background:#f6ad08;color:#1a1204;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold">${esc(c.cta!.label)}</a></p>`
        : "") +
      `<p style="color:#666;font-size:13px">TargetTrace</p>`;

    await sendMail({ to: user.email, subject: c.subject, text, html });
  } catch (err) {
    console.error("decision email failed:", err instanceof Error ? err.message : "unknown error");
  }
}
