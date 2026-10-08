// Lists the Groq chat models your key can use right now. Groq renames and retires models often.
//   npm run groq-models
import "dotenv/config";

async function main() {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) {
    console.error("No GROQ_API_KEY in .env");
    process.exit(1);
  }
  const res = await fetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: `Bearer ${key}` } });
  if (!res.ok) {
    console.error("Groq responded", res.status);
    process.exit(1);
  }
  const data = (await res.json()) as { data: { id: string; owned_by?: string; active?: boolean; context_window?: number }[] };
  const rows = data.data
    .filter((m) => m.active !== false && !/whisper|orpheus|guard|allam/i.test(m.id))
    .sort((a, b) => a.id.localeCompare(b.id));
  console.log("Chat models available to your key (put one in GROQ_MODEL in .env):\n");
  for (const m of rows) console.log(`  ${m.id}   (${m.owned_by ?? ""}, context ${m.context_window ?? "?"})`);
}

main();
