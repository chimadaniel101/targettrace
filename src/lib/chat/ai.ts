import { claudeEnabled, claudeReply } from "./claude";
import { groqEnabled, groqModel, groqReply } from "./groq";
import { ruleBasedReply, type BotReply } from "./rules";

// Picks which assistant answers customers.
//   CHAT_PROVIDER=builtin|groq|claude forces one (anything else = automatic)
//   automatic: Claude if ANTHROPIC_API_KEY is set, else Groq (free) if GROQ_API_KEY is set, else the built-in assistant
//
// AI_USE decides WHEN the AI is asked:
//   unclear  the built-in assistant answers whatever it understands; the AI only gets messages it doesn't. (default for Groq)
//   always   the AI sees every message. (default for Claude)
// Whatever happens (AI down, free allowance used up, odd output) the customer still gets the built-in assistant's answer.
export type Provider = "claude" | "groq" | null;

export function aiProvider(): Provider {
  const pick = process.env.CHAT_PROVIDER?.trim().toLowerCase();
  if (pick === "builtin") return null;
  if (pick === "groq") return groqEnabled() ? "groq" : null;
  if (pick === "claude") return claudeEnabled() ? "claude" : null;
  if (claudeEnabled()) return "claude";
  if (groqEnabled()) return "groq";
  return null;
}

export function aiMode(): "always" | "unclear" {
  const v = process.env.AI_USE?.trim().toLowerCase();
  if (v === "always" || v === "unclear") return v;
  return aiProvider() === "claude" ? "always" : "unclear";
}

export function describeProvider(): string {
  const p = aiProvider();
  const mode = aiMode() === "always" ? "asked about every message" : "asked only when the built-in assistant is confused";
  if (p === "claude") return `Claude (model: ${process.env.CHAT_MODEL?.trim() || "claude-opus-5-5"}), ${mode}`;
  if (p === "groq") return `Groq, free (model: ${groqModel()}), ${mode}`;
  return "the built-in assistant (no AI key set)";
}

type History = { role: "user" | "assistant"; content: string }[];

// The one function the website calls for every customer message.
export async function chatReply(conversationId: string, history: History): Promise<BotReply> {
  const customerTexts = history.filter((h) => h.role === "user").map((h) => h.content);
  const provider = aiProvider();
  if (!provider) return ruleBasedReply(conversationId, customerTexts);

  const ask = () => (provider === "claude" ? claudeReply(conversationId, history) : groqReply(conversationId, history));
  const fail = (err: unknown) => console.error(`chat: ${provider} failed, using built-in assistant:`, err instanceof Error ? err.message : "unknown error");

  if (aiMode() === "unclear") {
    const builtIn = await ruleBasedReply(conversationId, customerTexts);
    if (!builtIn.unclear) return builtIn; // understood: answer instantly, no AI call, no AI cost
    try {
      return await ask();
    } catch (err) {
      fail(err);
      return builtIn;
    }
  }
  try {
    return await ask();
  } catch (err) {
    fail(err);
    return ruleBasedReply(conversationId, customerTexts);
  }
}
