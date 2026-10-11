// Tries the chat assistant from the command line, using the SAME code the website uses.
//
//   npm run test-chat                                   (default sample question)
//   npm run test-chat -- "I need a plumber in Abuja"
//
// Uses whichever assistant .env selects: Claude (ANTHROPIC_API_KEY), free Groq (GROQ_API_KEY),
// or the built-in one. Makes a temporary conversation and deletes it afterwards. Never prints keys.
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { chatReply, describeProvider } from "../src/lib/chat/ai";

const db = new PrismaClient();

async function main() {
  const question = process.argv.slice(2).join(" ").trim() || "I am looking for an engineer in Los Angeles";
  console.log(`Using ${describeProvider()}`);
  console.log(`\nCustomer: ${question}\n`);

  const convo = await db.conversation.create({ data: {} });
  try {
    await db.message.create({ data: { conversationId: convo.id, sender: "CUSTOMER", body: question } });
    const started = Date.now();
    const reply = await chatReply(convo.id, [{ role: "user", content: question }]);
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
    if (/401|authentication|invalid.*key|api key/i.test(msg)) console.error("-> The key was rejected. Check the key in .env (no spaces, nothing extra inside the quotes).");
    else if (/credit|billing|balance|402|payment/i.test(msg)) console.error("-> The account has no credit. Add credit, or use the free Groq key instead.");
    else if (/429|rate|quota|limit/i.test(msg)) console.error("-> Rate limited, or today's free allowance is used up. Wait and try again. On the live site, customers get the built-in assistant meanwhile.");
    else if (/404|model/i.test(msg)) console.error("-> The model name wasn't accepted. Check GROQ_MODEL / CHAT_MODEL in .env, or remove that line to use the default.");
    process.exitCode = 1;
  } finally {
    await db.message.deleteMany({ where: { conversationId: convo.id } });
    await db.conversation.delete({ where: { id: convo.id } }).catch(() => {});
    await db.$disconnect();
  }
}

main();
