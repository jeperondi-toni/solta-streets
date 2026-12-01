// POST /api/lab — the rules a render plan is made of, plus the full prompts.
// Body: { facts, choices, overrides? } → { rules, system, steps: string[] }

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { labPlan, ruleList } from "../lib/lab.js";
import { parseChoices, parseFacts } from "./render.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const { facts, choices, overrides } = (req.body ?? {}) as any;
  try {
    const f = parseFacts(facts), c = parseChoices(choices);
    const { system, steps } = labPlan(f, c, overrides && typeof overrides === "object" ? overrides : {});
    return res.status(200).json({ rules: ruleList(f, c), system, steps: steps.map((s) => s.prompt) });
  } catch (e) {
    return res.status(500).json({ error: "Could not build the rules", detail: String((e as Error)?.message ?? e) });
  }
}
