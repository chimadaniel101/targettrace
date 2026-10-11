// Document types a worker can pick when uploading. The chosen text becomes the document's label.
// "Other" lets them type their own, so nobody is blocked by a missing option.
export const OTHER_TYPE = "__other__";

export const QUALIFICATION_GROUPS: { group: string; items: string[] }[] = [
  {
    group: "Licenses and registration",
    items: [
      "California contractor license (CSLB)",
      "Professional engineer license (PE)",
      "Architect license (California Architects Board)",
      "Journeyman or electrician certification",
      "Plumbing, HVAC or other trade license",
      "Trade association membership",
    ],
  },
  {
    group: "Training and education",
    items: [
      "Apprenticeship completion certificate",
      "OSHA 10 or OSHA 30 card",
      "Technical or vocational certificate",
      "Associate's degree or diploma",
      "Bachelor's degree or higher",
      "Short course or training certificate",
    ],
  },
  {
    group: "Identity and business",
    items: [
      "Government ID (driver's license, state ID or passport)",
      "Business license or Secretary of State registration",
      "EIN letter (IRS) or tax registration",
      "General liability insurance certificate",
      "Workers' compensation insurance certificate",
      "Contractor bond",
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
