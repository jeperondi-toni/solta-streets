// POST /api/scan — Street at Eye Level: reads the photo at eye level.
// Body: { image }. Returns { photo, findings } where each finding is
// { id, status: good | meh | bad | unclear, x, y } (x, y = 0–1 of the photo).
// The model only classifies and points; every word the person sees comes from
// lib/eyelevel.ts ("model reads, code validates").

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { callGemini, READ_MODEL, splitDataUrl, UpstreamError } from "../lib/gemini.js";
import { SITUATIONS, SITUATION_IDS, byId, firstIdeas, textsFor, type Finding, type StreetType } from "../lib/eyelevel.js";

export const config = { maxDuration: 45 };

const MODEL = process.env.SCAN_MODEL || READ_MODEL;

const PROMPT = `You are an urban designer trained in "The City at Eye Level" (STIPO). You look at one photo of a street and read it the way a person walking on the sidewalk sees it.

First check the photo:
- isStreet: true if it shows a street outdoors.
- view: "along" if the camera looks along the street (the street runs away from the camera), "across" if it faces a façade across the street, "other" otherwise.
- groundFloors: true if at least some ground floors of buildings are visible.
- streetType: "commercial" if shops, cafés, offices or other businesses fill a good part of the ground floors; "residential" if the ground floors are mostly homes (front doors, residential windows, garages).

Then judge each situation below. Judge only what the photo shows. If you cannot judge a situation from this photo (it is hidden, too far, too dark), answer "unclear" — never guess.
For every situation that is not unclear, point at ONE clear example of it in the photo: the spot a person would look at to see what you mean. Give the point as [y, x], each from 0 to 1000 (0,0 = top left). Points of different situations must not be on the same spot.

Situations:
${SITUATIONS.map((s) => s.residential?.look ? `- ${s.id}: on a commercial street: ${s.look} On a residential street: ${s.residential.look}` : `- ${s.id}: ${s.look}`).join("\n")}

Status words: "good" = works well for people on foot, "meh" = could be better, "bad" = not ideal, "unclear" = cannot tell from this photo.
Add a short "seen" note per situation (max 12 words) with what you based it on. It is for checking only.`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    isStreet: { type: "BOOLEAN" },
    view: { type: "STRING", enum: ["along", "across", "other"] },
    groundFloors: { type: "BOOLEAN" },
    streetType: { type: "STRING", enum: ["commercial", "residential"] },
    findings: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING", enum: SITUATION_IDS },
          status: { type: "STRING", enum: ["good", "meh", "bad", "unclear"] },
          point: { type: "ARRAY", items: { type: "NUMBER" } },
          seen: { type: "STRING" },
        },
        required: ["id", "status", "seen"],
      },
    },
  },
  required: ["isStreet", "view", "groundFloors", "streetType", "findings"],
};

const clamp = (n: unknown) => Math.min(1, Math.max(0, Number(n) / 1000));

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const { image } = (req.body ?? {}) as { image?: string };
  if (!image) return res.status(400).json({ error: "image is required" });
  try {
    const r = await callGemini(MODEL, {
      contents: [{ parts: [{ inlineData: splitDataUrl(image) }, { text: PROMPT }] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: SCHEMA, temperature: 0 },
    });
    const text = r?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ?? "";
    const raw = JSON.parse(text);

    // Validate: one finding per situation, in our order; anything missing or malformed is "unclear".
    const findings: (Finding & { seen: string })[] = SITUATION_IDS.map((id) => {
      const f = (raw.findings ?? []).find((x: any) => x?.id === id);
      const status = ["good", "meh", "bad", "unclear"].includes(f?.status) ? f.status : "unclear";
      const p = Array.isArray(f?.point) && f.point.length === 2 && f.point.every((n: unknown) => Number.isFinite(Number(n))) ? f.point : null;
      const seen = typeof f?.seen === "string" ? f.seen.slice(0, 120) : "";
      if (status === "unclear" || !p) return { id, status: "unclear", x: 0, y: 0, seen };
      return { id, status, x: clamp(p[1]), y: clamp(p[0]), seen };
    });
    const streetType: StreetType = raw.streetType === "residential" ? "residential" : "commercial";
    // The words the person sees, from the approved table only.
    const shown = findings.map((f) => {
      const s = byId(f.id)!;
      const t = textsFor(s, streetType);
      return f.status === "unclear"
        ? { ...f, level: s.level }
        : { ...f, level: s.level, title: t.titles[f.status], example: t.examples[f.status], why: t.why, ideas: f.status === "good" ? [] : t.ideas };
    });
    return res.status(200).json({
      photo: { isStreet: !!raw.isStreet, view: ["along", "across", "other"].includes(raw.view) ? raw.view : "other", groundFloors: !!raw.groundFloors, streetType },
      findings: shown,
      first: firstIdeas(findings, streetType),
      model: MODEL,
    });
  } catch (e) {
    if (e instanceof UpstreamError) return res.status(e.status).json({ error: e.message, detail: e.detail });
    return res.status(502).json({ error: "Could not read the photo", detail: String((e as Error)?.message ?? e) });
  }
}
