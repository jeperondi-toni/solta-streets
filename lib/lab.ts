// Rule lab: splits a render plan into the rules it is made of, so designers can
// read and edit each rule and test the result. An edited rule replaces the exact
// default text everywhere it appears in the plan's prompts.

import { buildPlan, elementWording, type Choices, type Step } from "./plan.js";
import { SYSTEM, ELEMENTS as CALIBRATED, type Facts } from "./prompts.js";
import { EXTRA } from "./extra.js";
import { PARKLET } from "./temporary.js";

const ELEMENTS = { ...EXTRA, ...CALIBRATED, parklet: PARKLET } as Record<string, any>;

export interface Rule { key: string; group: "Principles" | "Space for people" | "Bikes" | "Options"; label: string; text: string; status: "Tested" | "Draft" }

// Paragraph labels that hold an always-on principle.
const PRINCIPLES: Record<string, string> = {
  "KEEP": "Keep what earlier steps changed",
  "FIX FIRST": "Fix blocked accesses first",
  "PARKED CARS": "Parked cars are never trapped",
  "SURFACES": "Never asphalt over pavers",
  "EXISTING SIDEWALKS": "Original sidewalks stay as they are",
  "CROSSINGS": "Crossing landings stay clear",
  "KEEP CLEAR": "Driveways and garage doors stay clear",
  "WALKING PATH": "Clear walking path on every sidewalk",
  "SEATS": "Seats never face the traffic",
  "PEOPLE": "People in the last image",
  "DO NOT ADD": "Never add",
  "CRITICAL GEOMETRY RULES — NON-NEGOTIABLE": "Critical geometry (always last)",
};

const SCENARIO_LABEL = { keep: "1 · Better sidewalks", calm: "2 · Wide sidewalks, slow street", carfree: "3 · A street for people" } as const;

function changesBlock(prompt: string): string {
  const a = prompt.indexOf("CHANGES TO MAKE:");
  if (a < 0) return "";
  const b = prompt.indexOf("\n\nPARKED CARS:", a);
  return prompt.slice(a, b < 0 ? undefined : b);
}

export function ruleList(facts: Facts, choices: Choices): Rule[] {
  const steps = buildPlan(facts, choices);
  const rules: Rule[] = [{ key: "system", group: "Principles", label: "Photo editor, not generator (system instruction)", text: SYSTEM, status: "Tested" }];

  // Principles: labelled paragraphs, de-duplicated by text.
  const seen = new Map<string, number>();
  for (const st of steps) {
    for (const para of st.prompt.split("\n\n")) {
      const m = para.match(/^([A-Z][A-Z —-]+?):/);
      if (!m || !(m[1] in PRINCIPLES)) continue;
      if (rules.some((r) => r.text === para)) continue;
      const n = (seen.get(m[1]) ?? 0) + 1;
      seen.set(m[1], n);
      rules.push({ key: `p.${m[1]}${n > 1 ? `#${n}` : ""}`, group: "Principles", label: PRINCIPLES[m[1]] + (n > 1 ? ` (variant ${n})` : ""), text: para, status: "Tested" });
    }
  }

  const temp = choices.mode === "temporary";
  rules.push({ key: `scenario.${temp ? "temp." : ""}${choices.cars}`, group: "Space for people", label: (temp ? "Try it out · " : "") + SCENARIO_LABEL[choices.cars], text: changesBlock(steps[0].prompt), status: temp ? "Draft" : "Tested" });

  const bikeStep = !temp && choices.cars === "keep" && (choices.bikes === "painted" || choices.bikes === "protected");
  if (bikeStep) rules.push({ key: `bike.${choices.bikes}`, group: "Bikes", label: choices.bikes === "painted" ? "Painted bike lanes" : "Protected bike lanes", text: changesBlock(steps[1].prompt), status: choices.bikes === "painted" ? "Draft" : "Tested" });

  for (const id of choices.elements) {
    if (!(id in ELEMENTS)) continue;
    rules.push({ key: `el.${id}`, group: "Options", label: `${ELEMENTS[id].name} (${choices.cars === "keep" ? "on today's street" : "on the widened sidewalk"})`, text: elementWording(facts, choices, id), status: id in CALIBRATED && !(temp && ["water", "sports", "light", "play", "terraces", "bike", "sit"].includes(id)) ? "Tested" : "Draft" });
  }
  return rules;
}

/** The plan with edited rules swapped in. Returns the system instruction too. */
export function labPlan(facts: Facts, choices: Choices, overrides: Record<string, string>): { system: string; steps: Step[] } {
  const steps = buildPlan(facts, choices);
  const rules = ruleList(facts, choices);
  let system = SYSTEM;
  for (const r of rules) {
    const v = overrides[r.key];
    if (typeof v !== "string" || v === r.text) continue;
    if (r.key === "system") { system = v; continue; }
    for (const st of steps) st.prompt = st.prompt.split(r.text).join(v);
  }
  return { system, steps };
}
