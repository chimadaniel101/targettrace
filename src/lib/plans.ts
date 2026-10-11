// Worker plans. Set `price` (US dollars per month) later; null shows "Pricing coming soon".
export type PlanId = "FREE" | "PROFESSIONAL" | "BUSINESS";

export type Plan = {
  id: PlanId;
  name: string;
  tagline: string;
  who: string;
  price: number | null;
  maxGigs: number | null; // null = no limit. Placeholder numbers, tune later.
  paysForQualifications: boolean;
  features: string[];
  highlight?: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "FREE",
    name: "Free",
    tagline: "Start getting seen",
    who: "Anyone starting out",
    price: 0,
    maxGigs: 3,
    paysForQualifications: false,
    features: [
      "Create your worker profile",
      "Upload your qualifications for free",
      "Very limited gigs",
      "Standard search placement",
    ],
  },
  {
    id: "PROFESSIONAL",
    name: "Professional",
    tagline: "For single-person businesses",
    who: "Independent tradespeople and freelancers",
    price: null,
    maxGigs: null,
    paysForQualifications: true,
    features: [
      "Everything in Free",
      "Upload and verify your qualifications",
      "Shown first when a client wants a single-person business",
      "More gigs",
      "Verified badge",
    ],
    highlight: true,
  },
  {
    id: "BUSINESS",
    name: "Business",
    tagline: "For registered companies",
    who: "Contractors and firms with a team",
    price: null,
    maxGigs: null,
    paysForQualifications: true,
    features: [
      "Everything in Professional",
      "Register your company",
      "Upload company and team qualifications",
      "Shown when a client wants a business",
      "Priority placement",
    ],
  },
];

export const planById = (id: string) => PLANS.find((p) => p.id === id) ?? PLANS[0];

export const priceLabel = (p: Plan) =>
  p.price === 0 ? "Free" : p.price == null ? "Pricing coming soon" : `$${p.price.toLocaleString("en-US")}/month`;
