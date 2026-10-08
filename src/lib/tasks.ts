// Common jobs per trade, shown as pick-able chips. Falls back to GENERIC.
export const GENERIC = ["New installation", "Repair", "Renovation", "Inspection / advice", "Full project"];

export const TASKS: Record<string, string[]> = {
  plumber: ["Leak repair", "Install toilet / sink", "Water heater", "Blocked drain", "Borehole / pump", "Full piping"],
  electrician: ["Wiring / rewiring", "Socket & switch", "Lighting install", "Generator / inverter", "Solar setup", "Fault finding"],
  mason: ["Block laying", "Plastering", "Foundation", "Fencing / wall", "Concrete work", "Renovation"],
  carpenter: ["Doors & windows", "Wardrobes / cabinets", "Roof trusses", "Furniture", "Ceiling (POP / wood)", "Repairs"],
  welder: ["Gates & doors", "Burglar proof", "Railings", "Roof frames", "Water tank stand", "Repairs"],
  painter: ["Interior painting", "Exterior painting", "Screeding", "Wall design / texture", "Re-paint", "Wood / metal finish"],
  tiler: ["Floor tiling", "Wall tiling", "Bathroom / kitchen", "Outdoor / paving", "Tile repair", "Marble / granite"],
  roofer: ["New roofing", "Roof repair", "Leak fix", "Gutters", "Aluminium sheets", "Stone-coated tiles"],
  "hvac-technician": ["AC install", "AC repair / gas", "Servicing", "Cold room", "Ventilation", "Duct work"],
  architect: ["House plan", "Renovation design", "3D rendering", "Approval drawings", "Interior concept", "Site supervision"],
  engineer: ["Structural design", "Site inspection", "Building survey", "Electrical design", "Soil / foundation advice", "Project management"],
  "quantity-surveyor": ["Bill of quantities", "Cost estimate", "Valuation", "Tender documents", "Cost control", "Final accounts"],
  "interior-worker": ["Living room", "Bedroom", "Kitchen", "POP & lighting", "Furnishing", "Full interior"],
  "general-contractor": ["Build a house", "Renovation", "Extension", "Commercial build", "Finishing", "Project management"],
};
