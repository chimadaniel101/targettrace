import {
  createJobRequest, findWorkers, getCatalogForBot, requestOperator,
  type Preference, type WorkerCard,
} from "./actions";
import { findPhone } from "@/lib/phone";

// Built-in assistant. Free, instant, needs no account. Claude replaces it when ANTHROPIC_API_KEY is set.
// It finds the trade and city (tolerating typos and everyday phrasing), answers common
// questions with fixed, honest answers, and hands off to a person when asked or when upset.

// unclear = the built-in assistant did not understand the message (so an AI, if configured, gets a chance).
export type BotReply = { text: string; workers?: WorkerCard[]; handoff?: boolean; unclear?: boolean };

// What an AI worked out from a messy message. Overrides the keyword matching when present.
export type Hints = { service?: string; city?: string; preference?: Preference };

// ---------- what people say -> which trade ----------
// Words of 4+ letters match at the START of a word ("tile" also matches "tiles"); words of 3 or fewer must match whole.
const KEYWORDS: Record<string, string[]> = {
  plumber: ["plumb", "pipe", "leak", "drain", "toilet", "borehole", "sink", "water heater", "tap water", "water no"],
  electrician: ["electric", "wiring", "socket", "rewire", "light fitting", "short circuit", "bulb", "inverter", "solar", "nepa", "light"],
  mason: ["mason", "bricklay", "block laying", "plaster", "foundation", "cement", "bricks"],
  carpenter: ["carpent", "wardrobe", "cabinet", "furniture", "wood"],
  welder: ["weld", "burglar proof", "gate", "iron door"],
  painter: ["paint", "screed"],
  tiler: ["tile", "tiling"],
  roofer: ["roof", "zinc", "longspan"],
  "hvac-technician": ["hvac", "air condition", "air-condition", "aircon", "air con", "ac", "cold room"],
  architect: ["architect", "house plan", "building plan"],
  engineer: ["engineer"],
  "quantity-surveyor": ["quantity surveyor", "bill of quantities", "qs"],
  "interior-worker": ["interior"],
  "general-contractor": ["contractor", "build a house", "build me a house"],
};
// Whole words we also match when mistyped by a letter or two (e.g. "plumbar", "electrican").
const TYPO_ROOTS: Record<string, string[]> = {
  plumber: ["plumber"], electrician: ["electrician"], mason: ["mason"], carpenter: ["carpenter"],
  welder: ["welder"], painter: ["painter"], tiler: ["tiler"], roofer: ["roofer"],
  architect: ["architect"], engineer: ["engineer"], "general-contractor": ["contractor"],
  "quantity-surveyor": ["surveyor"], "interior-worker": ["interior"],
};

// ---------- where ----------
const CITY_ALIASES: Record<string, string[]> = {
  "Los Angeles": ["la", "l.a.", "hollywood", "santa monica", "pasadena", "burbank", "glendale", "inglewood", "torrance"],
  "San Francisco": ["sf", "san fran", "frisco", "daly city"],
  "San Diego": ["la jolla", "chula vista", "carlsbad"],
  "San Jose": ["santa clara", "sunnyvale", "cupertino", "milpitas"],
  Sacramento: ["sac", "sacto", "elk grove", "roseville", "folsom"],
  "Long Beach": ["lakewood", "signal hill"],
  Oakland: ["berkeley", "alameda", "emeryville"],
  Anaheim: ["irvine", "santa ana", "fullerton", "orange county"],
};

// ---------- helpers ----------
const grabPhone = (t: string) => findPhone(t);

function lev(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
// A typo of a whole word: 1 slip for words of 5-8 letters, 2 for longer ones, none for short ones.
const closeTo = (token: string, word: string) => {
  const max = word.length >= 9 ? 2 : word.length >= 5 ? 1 : 0;
  return token === word || (max > 0 && lev(token, word, max) <= max);
};

// Position of the LAST time a keyword appears (-1 if never), so the latest thing the customer said wins.
function lastPos(text: string, kw: string): number {
  if (kw.includes(" ") || kw.includes("-")) return text.lastIndexOf(kw);
  const re = kw.length <= 3 ? new RegExp(`\\b${kw}\\b`, "g") : new RegExp(`\\b${kw}`, "g");
  let pos = -1;
  for (const m of text.matchAll(re)) pos = m.index!;
  return pos;
}
function lastTypoPos(tokens: { word: string; index: number }[], roots: string[]): number {
  let pos = -1;
  for (const t of tokens) if (t.word.length >= 5 && roots.some((r) => closeTo(t.word, r))) pos = Math.max(pos, t.index);
  return pos;
}

// ---------- fixed answers ----------
const A = {
  price:
    "Prices depend on the job and the worker. Each worker shows a starting price on their profile, and you agree the final price directly with them before any work starts. TargetTrace doesn't set or guarantee prices.",
  payment:
    "TargetTrace doesn't process payments yet. You agree the price and how to pay directly with the worker. A good habit: agree the scope in writing and pay in stages as the work is done, not everything upfront.",
  verification:
    "Workers upload their qualifications and our team reviews them before a worker appears in search. They also have to confirm their email address. You only ever see verified workers. It's still sensible to agree the job clearly with any worker before they start.",
  workers:
    "If you're a worker, open the \"For workers\" tab at the top of the page. You can register on the Free plan at no cost, or choose Professional (for single-person businesses) or Business (for registered companies). You upload your qualifications, and our team reviews them before you appear in search.",
  how:
    "Tell me the trade you need and your city, and I'll show you verified workers there. You can ask for a single person or a company. If you leave your phone number, I send your request to them and our team follows up. Searching and sending a request is free for customers.",
  timing:
    "I can't promise a time, because it depends on which workers are available in your city. Leave your phone number with your request and our team will contact you as soon as someone is available. If it's urgent, type \"human\" and I'll bring in our team.",
  password:
    "To reset a password, open \"For workers\" at the top, choose Sign in, then click \"Forgot your password?\". We'll email you a link that works for 60 minutes. Check your spam folder if it doesn't arrive.",
  contact:
    "I can't share direct phone numbers here. Leave your number and what you need, and our team will call you. Or type \"human\" and one of our team will reply in this chat.",
  hours:
    "This chat is open 24/7. Our team replies when they're online, so if nobody answers straight away, leave your phone number and they'll call you back.",
  thanks: "You're welcome. I'm here 24/7 if you need anything else.",
  complaint:
    "I'm sorry about that. I'm bringing in one of our team now so they can look into it properly. Please stay on this chat and they'll reply here.",
  human: "Of course. I'm bringing in one of our team now. Please stay on this chat and they'll reply here.",
  menu:
    "I'm not sure I understood that. I can find you a verified worker (for example: \"I need a plumber in San Diego\"), or answer questions about prices, verification or how TargetTrace works. You can also type \"human\" to talk to our team.",
};

// ---------- what the customer means (checked in this order) ----------
const RE = {
  human:
    /\b(human|operator|real person|live (chat|person)|representative|customer (care|service|support)|(speak|talk|chat) (to|with) (a |an |the )?(person|someone|somebody|staff|team|agent|human|manager))\b|\bagent\b/,
  complaint: /\b(complain\w*|refund|disput\w*|cheated|scammed|fraud\w*|bad (service|work)|unhappy|report (a|the|this) (worker|artisan)|sue)\b/,
  thanks: /^\s*(ok(ay)?|thanks?( you| u)?|thank you|thx|tnx|cool|nice( one)?|great|alright|bye|goodbye|cheers|no problem|noted)[\s.!]*$/,
  greeting: /\b(hi+|hello+|hey+|good (morning|afternoon|evening|day)|how far|howdy|sup)\b/,
  price: /\bhow much\b|\bcosts?\b|\bprices?\b|\bcharges?\b|\brates?\b|\bfees?\b|expensive|\bcheap/,
  payment:
    /how (do|can|will|should) (i|we) pay|payment (method|option|plan|system)|(do|can) you (take|accept|process) payment|pay (online|through|via|by)|\bescrow\b|pay (the )?(worker|artisan|upfront|deposit)|\bdeposit\b/,
  verification:
    /what does verified mean|how (do|are|does|will).*(verif|check|vet|screen)|are (they|the workers|these|the artisans).*(verified|real|genuine|qualified|legit|trusted)|is (it|this|the site|targettrace) (safe|legit|real|genuine|a scam)|can i trust|\bscam/,
  workers:
    /(register|sign ?up|join).*(worker|artisan|pro\b|professional|business|platform)|\b(i am|i'm|im|i be) an? (plumber|electrician|mason|carpenter|welder|painter|tiler|roofer|engineer|architect|artisan|worker|contractor|surveyor)|(get|find) (more )?(jobs?|work|clients|customers)|i want (jobs?|work)\b|list my (business|services)|work for you|become a (worker|member)/,
  how: /how (does|do) (this|it|targettrace|the site|the platform|you) work|how to use|what (is|does) (this|targettrace|the site)|what do you (do|offer)|who are you|what are you|\bexplain\b/,
  cities: /(which|what) (cit(y|ies)|areas?|states?|locations?|places?)|do you (cover|operate|work|have workers) in|where (do you|are you)/,
  services: /(what|which) (kinds?|types?|trades?|services?|workers?) |what (can|do) (i|you) (hire|find|get)|list of (services|trades)|do you have (any )?(\w+ )?(workers|artisans)/,
  timing: /how (long|fast|soon)|when (will|can|do) (i|they|someone)|response time|turnaround|same day|\burgent\b|emergency/,
  password: /(forgot|reset|lost|change|forget).*password|can'?t (log ?in|sign ?in)|log ?in (problem|issue)|locked out/,
  contact: /phone number|whats ?app|email address|contact (you|us|details)|call (you|us)|\boffice\b|head ?office|where (are you|is your)/,
  hours: /24\/?7|are you (open|online|available)|opening hours|working hours|business hours/,
  single: /(single|individual|freelanc\w*|one[- ]person|alone|self[- ]employed)/,
  company: /(company|firm|registered|team of|business)/,
};

export async function ruleBasedReply(conversationId: string, customerMessages: string[], hints: Hints = {}): Promise<BotReply> {
  const lastRaw = customerMessages.at(-1) ?? "";
  const last = lastRaw.toLowerCase().trim();
  const all = ` ${customerMessages.join(" \n ").toLowerCase()} `;
  const { services, cities } = await getCatalogForBot();

  const handoff = async (text: string): Promise<BotReply> => {
    await requestOperator(conversationId);
    return { text, handoff: true };
  };

  // 1. wants a person, or is upset: bring in staff straight away
  if (RE.complaint.test(last)) return handoff(A.complaint);
  if (RE.human.test(last)) return handoff(A.human);

  // 2. what trade and which city (the latest thing said wins)
  const detect = (text: string) => {
    const tokens = [...text.matchAll(/[a-z]{4,}/g)].map((m) => ({ word: m[0], index: m.index! }));
    let svc: string | undefined;
    let best = -1;
    for (const s of services) {
      const kws = [s.name.toLowerCase(), ...(KEYWORDS[s.slug] ?? [])];
      const i = Math.max(...kws.map((k) => lastPos(text, k)), lastTypoPos(tokens, TYPO_ROOTS[s.slug] ?? []));
      if (i > best) { best = i; svc = s.slug; }
    }
    let cty: string | undefined;
    let bestC = -1;
    for (const c of cities) {
      const names = [c.city.toLowerCase(), ...(CITY_ALIASES[c.city] ?? [])];
      const typo = tokens.filter((t) => t.word.length >= 5 && closeTo(t.word, c.city.toLowerCase().split(" ")[0])).map((t) => t.index);
      const i = Math.max(...names.map((n) => lastPos(text, n)), ...typo, -1);
      if (i > bestC) { bestC = i; cty = c.city; }
    }
    return { service: svc, city: cty };
  };
  let { service, city } = detect(all);
  if (hints.service && services.some((s) => s.slug === hints.service)) service = hints.service;
  if (hints.city && cities.some((c) => c.city === hints.city)) city = hints.city;
  const preference: Preference = hints.preference ?? (RE.single.test(all) ? "individual" : RE.company.test(all) ? "business" : "any");
  const phone = grabPhone(customerMessages.join(" "));
  const serviceName = services.find((s) => s.slug === service)?.name;
  const sn = serviceName?.toLowerCase();

  // after an answer, nudge the customer back to finding a worker
  const followUp = (answer: string): BotReply => {
    const tail =
      service && city ? `Want me to show verified ${sn}s in ${city}?`
      : service ? `Which city do you need a ${sn} in?`
      : city ? `What kind of worker do you need in ${city}?`
      : "If you'd like, tell me what you need and which city, and I'll find someone.";
    return { text: `${answer}\n\n${tail}` };
  };

  // 3. small talk and common questions
  const hasJob = !!(service || city);
  // "thanks"/"bye" always get a polite reply. A bare "ok"/"yes" mid-request carries on with the request instead.
  if (RE.thanks.test(last) && (!hasJob || /thank|thx|tnx|bye|cheers/.test(last))) return { text: A.thanks };
  if (RE.password.test(last)) return { text: A.password };
  if (RE.payment.test(last)) return followUp(A.payment);
  if (RE.verification.test(last)) return followUp(A.verification);
  if (RE.workers.test(last)) return { text: A.workers };
  if (RE.price.test(last)) return followUp(A.price);
  if (RE.timing.test(last)) return followUp(A.timing);
  if (RE.how.test(last)) return followUp(A.how);
  if (RE.hours.test(last)) return { text: A.hours };
  if (RE.contact.test(last) && !grabPhone(last)) return { text: A.contact };
  if (RE.cities.test(last) && !city) {
    return { text: `We're starting with ${cities.map((c) => c.city).join(", ")}. Which one are you in, and what do you need?` };
  }
  if (RE.services.test(` ${last} `) && !service) {
    return { text: `You can find ${services.map((s) => s.name.toLowerCase()).join(", ")}. What do you need, and in which city?` };
  }

  // Mid-conversation, a message that adds nothing about the job is not understood. Without this, the
  // assistant would answer "we have no plumber" again to anything, e.g. "can i pay you with bitcoin".
  const cues = detect(` ${last} `);
  const affirm = /^\s*(yes|yeah|yep|yup|ya|ok(ay)?|sure|please|go ahead|do it|no|nope|nah|any(one)?|either|alright|fine|continue|proceed|send( it)?)\b/;
  const addsNothing = !cues.service && !cues.city && !grabPhone(last) && !(affirm.test(last) && last.split(/\s+/).length <= 4) && !RE.single.test(last) && !RE.company.test(last);
  if ((service || city) && customerMessages.length > 1 && addsNothing && !hints.service && !hints.city && !hints.preference) {
    const what = [sn, city].filter(Boolean).join(" in ");
    return {
      text: `I'm not sure I understood that. We can carry on with your request (${what}): tell me what's missing, or give me your phone number and a line about the job. You can also ask about prices, verification or how TargetTrace works, or type "human" to talk to our team.`,
      unclear: true,
    };
  }

  // 4. finding a worker
  if (!service && !city) {
    // a greeting only counts when the message is short; "good evening sir, I need help with..." is a real request
    if (RE.greeting.test(last) && customerMessages.length === 1 && last.split(/\s+/).length <= 4) {
      return { text: `Hello 👋 I can help you find a worker. What do you need, and which city are you in? For example: "I need an engineer in Los Angeles".` };
    }
    return { text: A.menu, unclear: true };
  }
  if (!service) {
    return { text: `Got it, ${city}. What kind of worker do you need? (plumber, electrician, engineer, tiler, painter, mason...)` };
  }
  if (!city) {
    return { text: `A ${sn}, sure. Which city are you in? I cover ${cities.map((c) => c.city).join(", ")}.` };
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
          ? `Done. I've sent your request to the ${sn}s above and flagged it for our team. They'll call you on ${phone}.`
          : "Something went wrong saving your request. I've asked a team member to help.",
        workers,
      };
    }
    return {
      text: `I found ${workers.length} verified ${sn}${workers.length > 1 ? "s" : ""} in ${city}. To send them your request, give me your phone number and a line about the job.`,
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
        ? `Thanks. We don't have a verified ${sn} in ${city} yet, but I've logged your request and our team will contact you on ${phone} as soon as we do.`
        : "Something went wrong saving your request. I've asked a team member to help.",
    };
  }
  return {
    text: `We don't have a verified ${sn} in ${city} yet. We're onboarding workers now. Leave your phone number and a line about the job, and our team will contact you as soon as one is available.`,
  };
}
