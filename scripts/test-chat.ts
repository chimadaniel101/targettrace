// Tries the chat assistant from the command line, using the SAME code the website uses.
//
//   npm run test-chat                                   (default sample question)
//   npm run test-chat -- "I need a plumber in Abuja"
//
// With ANTHROPIC_API_KEY set in .env it asks Claude; without it, it uses the built-in assistant.
// Makes a temporary conversation and deletes it afterwards. Never prints your key.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { claudeEnabled, claudeReply } from "../src/lib/chat/claude";
import { ruleBasedReply } from "../src/lib/chat/rules";

const db = new PrismaClient();

async function main() {
  const question = process.argv.slice(2).join(" ").trim() || "I am looking for an engineer in Lagos";
  const useClaude = claudeEnabled();
  console.log(useClaude
    ? `Using CLAUDE (model: ${process.env.CHAT_MODEL?.trim() || "claude-opus-5-5"})`
    : "No ANTHROPIC_API_KEY in .env, so this is the built-in assistant, not Claude.");
  console.log(`\nCustomer: ${question}\n`);

  const convo = await db.conversation.create({ data: {} });
  try {
    await db.message.create({ data: { conversationId: convo.id, sender: "CUSTOMER", body: question } });
    const started = Date.now();
    const reply = useClaude
      ? await claudeReply(convo.id, [{ role: "user", content: question }])
      : await ruleBasedReply(convo.id, [question]);
    console.log(`Assistant (${((Date.now() - started) / 1000).toFixed(1)}s): ${reply.text}`);
    if (reply.workers?.length) {
      console.log("\nWorkers shown:");
      for (const w of reply.workers) console.log(`  - ${w.name} | ${w.service} | ${w.city} | ${w.plan}`);
    } else {
      console.log("\n(no workers shown)");
    }
    if (reply.handoff) console.log("(this reply handed the chat to a human)");
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("\nFAILED:", msg.split("\n")[0]);
    if (/401|authentication|invalid x-api-key|api key/i.test(msg)) console.error("-> The API key was rejected. Check ANTHROPIC_API_KEY in .env (no spaces, no quotes inside).");
    else if (/credit|billing|balance|402|payment/i.test(msg)) console.error("-> The Anthropic account has no credit. Add a payment method or credit in the Anthropic console.");
    else if (/429|rate/i.test(msg)) console.error("-> Rate limited. Wait a minute and try again.");
    else if (/404|model/i.test(msg)) console.error("-> The model name wasn't accepted. Check CHAT_MODEL in .env, or remove that line to use the default.");
    process.exitCode = 1;
  } finally {
    await db.message.deleteMany({ where: { conversationId: convo.id } });
    await db.conversation.delete({ where: { id: convo.id } }).catch(() => {});
    await db.$disconnect();
  }
}

main();
