import {
  createJobRequest, findWorkers, getCatalogForBot, requestOperator,
  type Preference, type WorkerCard,
} from "./actions";

// Built-in assistant. Works with no API key; Claude replaces it when ANTHROPIC_API_KEY is set.

export type BotReply = { text: string; workers?: WorkerCard[]; handoff?: boolean };

const KEYWORDS: Record<string, string[]> = {
  plumber: ["plumb", "pipe", "leak", "drain", "toilet", "borehole"],
  electrician: ["electric", "wiring", "socket", "rewire", "light fitting"],
  mason: ["mason", "bricklay", "block laying", "plaster", "foundation"],
  carpenter: ["carpent", "wardrobe", "cabinet", "furniture"],
  welder: ["weld", "burglar proof", "gate"],
  painter: ["paint"],
  tiler: ["tile", "tiling"],
  roofer: ["roof"],
  "hvac-technician": ["hvac", "air condition", "air-condition", " ac ", "cold room"],
  architect: ["architect", "house plan", "building plan"],
  engineer: ["engineer"],
  "quantity-surveyor": ["quantity surveyor", "bill of quantities", "qs "],
  "interior-worker": ["interior"],
  "general-contractor": ["contractor", "build a house", "build me a house"],
};

const phoneRe = /(?:\+?234|0)[789][01]\d{8}/;
const grabPhone = (t: string) => t.replace(/[\s-]/g, "").match(phoneRe)?.[0];

export async function ruleBasedReply(conversationId: string, customerMessages: string[]): Promise<BotReply> {
  const all = ` ${customerMessages.join(" \n ").toLowerCase()} `;
  const last = ` ${(customerMessages.at(-1) ?? "").toLowerCase()} `;
  const { services, cities } = await getCatalogForBot();

  if (/\b(human|operator|agent|real person|someone|speak to|talk to)\b/.test(last) && !/\bfind\b/.test(last)) {
    await requestOperator(conversationId);
    return { text: "Of course. I'm bringing in one of our team now. Please stay on this chat and they'll reply here.", handoff: true };
  }

  // Latest mention wins, so people can change their mind.
  const lastIndex = (words: string[]) => Math.max(...words.map((w) => all.lastIndexOf(w)));
  let service: string | undefined;
  let best = -1;
  for (const s of services) {
    const i = lastIndex([s.name.toLowerCase(), ...(KEYWORDS[s.slug] ?? [])]);
    if (i > best) { best = i; service = s.slug; }
  }
  let city: string | undefined;
  let bestC = -1;
  for (const c of cities) {
    const i = lastIndex([c.city.toLowerCase(), ...(c.city === "Port Harcourt" ? [" ph "] : [])]);
    if (i > bestC) { bestC = i; city = c.city; }
  }
  const preference: Preference = /(single|individual|freelanc|one[- ]person|alone|self[- ]employed)/.test(all)
    ? "individual"
    : /(company|firm|registered|team of|business)/.test(all) ? "business" : "any";
  const phone = grabPhone(customerMessages.join(" "));
  const serviceName = services.find((s) => s.slug === service)?.name;

  if (!service && !city) {
    const greeting = /\b(hi|hello|hey|good (morning|afternoon|evening))\b/.test(last);
    return {
      text: `${greeting ? "Hello! 👋 " : ""}I can help you find a worker. What do you need, and which city are you in? For example: "I need an engineer in Lagos".`,
    };
  }
  if (!service) {
    return { text: `Got it, ${city}. What kind of worker do you need? (plumber, electrician, engineer, tiler, painter, mason...)` };
  }
  if (!city) {
    return { text: `A ${serviceName?.toLowerCase()}, sure. Which city are you in? I cover ${cities.map((c) => c.city).join(", ")}.` };
  }

  const workers = await findWorkers(service, city, preference);

  if (workers.length > 0) {
    if (phone) {
      const job = await createJobRequest({
        conversationId, service, city, contactPhone: phone,
        description: customerMessages.join("\n"),
      });
      return {
        text: job.ok
          ? `Done. I've sent your request to the ${serviceName?.toLowerCase()}s above and flagged it for our team. They'll call you on ${phone}.`
          : "Something went wrong saving your request. I've asked a team member to help.",
        workers,
      };
    }
    return {
      text: `I found ${workers.length} verified ${serviceName?.toLowerCase()}${workers.length > 1 ? "s" : ""} in ${city}. To send them your request, give me your phone number and a line about the job.`,
      workers,
    };
  }

  if (phone) {
    const job = await createJobRequest({
      conversationId, service, city, contactPhone: phone,
      description: customerMessages.join("\n"),
    });
    return {
      text: job.ok
        ? `Thanks. We don't have a verified ${serviceName?.toLowerCase()} in ${city} yet, but I've logged your request and our team will contact you on ${phone} as soon as we do.`
        : "Something went wrong saving your request. I've asked a team member to help.",
    };
  }
  return {
    text: `We don't have a verified ${serviceName?.toLowerCase()} in ${city} yet. We're onboarding workers now. Leave your phone number and a line about the job, and our team will contact you as soon as one is available.`,
  };
}
