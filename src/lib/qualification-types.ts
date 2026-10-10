// Document types a worker can pick when uploading. The chosen text becomes the document's label.
// "Other" lets them type their own, so nobody is blocked by a missing option.
export const OTHER_TYPE = "__other__";

export const QUALIFICATION_GROUPS: { group: string; items: string[] }[] = [
  {
    group: "Professional registration",
    items: [
      "COREN registration (engineers)",
      "ARCON registration (architects)",
      "QSRBN registration (quantity surveyors)",
      "NIOB or CORBON registration (builders)",
      "Trade association membership",
    ],
  },
  {
    group: "Training and education",
    items: [
      "Trade test certificate",
      "Apprenticeship completion certificate",
      "Technical or vocational certificate",
      "Diploma or HND",
      "Degree certificate",
      "Short course or training certificate",
    ],
  },
  {
    group: "Identity and business",
    items: [
      "Government ID (NIN slip, driver's licence, passport or voter's card)",
      "Company registration certificate (CAC)",
      "Tax clearance or TIN certificate",
      "Business insurance certificate",
    ],
  },
  {
    group: "Proof of work",
    items: ["Photos of past work", "Reference letter", "Completion certificate from a client"],
  },
];

export const QUALIFICATION_TYPE_OPTIONS = [
  ...QUALIFICATION_GROUPS.flatMap((g) => g.items).map((label) => ({ value: label, label })),
  { value: OTHER_TYPE, label: "Other (type your own)" },
];
