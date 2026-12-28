// POST /api/scan — Street at Eye Level: reads the photo at eye level.
// Body: { image, streetType? }. streetType ("commercial" | "residential") is set when the
// person corrected our reading; then the photo is judged as that type.
// Returns { photo, findings } where each finding is { id, status: good | meh | bad | unclear,
// x, y, points: [{x, y}], boxes: [{x, y, w, h}] } (0–1 of the photo; each box is the area
// where the situation shows, top-left corner + size; points are the box centres; x, y = the first).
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

Then judge each situation below. Judge only what the photo shows. If you cannot judge a situation from this photo (it is hidden, too far, too dark), answer "unclear" — never guess. The one exception is "green": it is never unclear. If you see no trees or plants, it is "bad", and its box marks the clearest bare stretch of sidewalk where trees or plants could go.
For every situation that is not unclear, draw a box around where it shows in the photo: the area a person would look at to see what you mean, such as a row of closed shutters, one front door, a stretch of narrow sidewalk or a bench. Keep each box tight around the clearest example, never the whole street or the whole photo. If it shows in more than one place (for example on both sides of the street), give a box for each place, up to 3; otherwise give one. Give each box as [ymin, xmin, ymax, xmax], each from 0 to 1000 (0,0 = top left). Boxes of different situations should not cover the same area.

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
          boxes: { type: "ARRAY", items: { type: "ARRAY", items: { type: "NUMBER" } } },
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
  const { image, streetType: told } = (req.body ?? {}) as { image?: string; streetType?: string };
  const forced: StreetType | null = told === "residential" || told === "commercial" ? told : null;
  if (!image) return res.status(400).json({ error: "image is required" });
  try {
    const r = await callGemini(MODEL, {
      contents: [{ parts: [{ inlineData: splitDataUrl(image) }, { text: forced ? `${PROMPT}

The person who took the photo told us this is a ${forced} street. Use streetType "${forced}" and judge every situation with its ${forced} description.` : PROMPT }] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: SCHEMA, temperature: 0 },
    });
    const text = r?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ?? "";
    const raw = JSON.parse(text);

    // Validate: one finding per situation, in our order; anything missing or malformed is "unclear".
    const findings: (Finding & { seen: string })[] = SITUATION_IDS.map((id) => {
      const f = (raw.findings ?? []).find((x: any) => x?.id === id);
      const status = ["good", "meh", "bad", "unclear"].includes(f?.status) ? f.status : "unclear";
      const num = (a: unknown, n: number): a is unknown[] => Array.isArray(a) && a.length === n && a.every((v) => Number.isFinite(Number(v)));
      // a box: [ymin, xmin, ymax, xmax] 0–1000 → {x, y, w, h} 0–1, kept between 4% and 55% wide / 60% high
      const toBox = (b: unknown[]) => {
        let [y0, x0, y1, x1] = b.map((v) => clamp(v as number));
        if (x1 < x0) [x0, x1] = [x1, x0];
        if (y1 < y0) [y0, y1] = [y1, y0];
        const fit = (a: number, b: number, lo: number, hi: number) => { const c = (a + b) / 2, h = Math.min(hi, Math.max(lo, b - a)) / 2; const s = Math.min(Math.max(c - h, 0), 1 - 2 * h); return [s, s + 2 * h]; };
        [x0, x1] = fit(x0, x1, 0.04, 0.55); [y0, y1] = fit(y0, y1, 0.04, 0.6);
        return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      };
      // older answers may still come as points: a small box around each
      const raws: unknown[] = Array.isArray(f?.boxes) ? f.boxes : [];
      let boxes = raws.filter((b) => num(b, 4)).map((b) => toBox(b as unknown[]));
      if (!boxes.length) boxes = (Array.isArray(f?.points) ? f.points : []).filter((p: unknown) => num(p, 2)).map((p: unknown[]) => toBox([Number(p[0]) - 60, Number(p[1]) - 60, Number(p[0]) + 60, Number(p[1]) + 60]));
      const centre = (b: { x: number; y: number; w: number; h: number }) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
      boxes = boxes.slice(0, 3).filter((b, i, all) => all.findIndex((q) => Math.hypot(centre(q).x - centre(b).x, centre(q).y - centre(b).y) < 0.03) === i);
      const points = boxes.map(centre);
      const seen = typeof f?.seen === "string" ? f.seen.slice(0, 120) : "";
      // Green always shows in the diagnosis (Jess, 28 Dec): nothing green in view counts as "bad",
      // marked on the lower part of the photo, where the sidewalks and the street are.
      if (id === "green" && (status === "unclear" || !boxes.length)) {
        const b = boxes[0] ?? { x: 0.3, y: 0.62, w: 0.4, h: 0.25 };
        return { id, status: status === "unclear" ? "bad" : status, x: b.x + b.w / 2, y: b.y + b.h / 2, points: [{ x: b.x + b.w / 2, y: b.y + b.h / 2 }], boxes: [b], seen };
      }
      if (status === "unclear" || !boxes.length) return { id, status: "unclear", x: 0, y: 0, points: [], boxes: [], seen };
      return { id, status, x: points[0].x, y: points[0].y, points, boxes, seen };
    });
    const streetType: StreetType = forced ?? (raw.streetType === "residential" ? "residential" : "commercial");
    // The words the person sees, from the approved table only.
    const shown = findings.map((f) => {
      const s = byId(f.id)!;
      const t = textsFor(s, streetType);
      return f.status === "unclear"
        ? { ...f, level: s.level }
        : { ...f, level: s.level, title: t.titles[f.status], example: t.examples[f.status], why: t.why, ideas: f.status === "good" ? [] : t.ideas };
    });
    return res.status(200).json({
      photo: { isStreet: !!raw.isStreet, view: ["along", "across", "other"].includes(raw.view) ? raw.view : "other", groundFloors: !!raw.groundFloors, streetType, typeFrom: forced ? "person" : "photo" },
      findings: shown,
      first: firstIdeas(findings, streetType),
      model: MODEL,
    });
  } catch (e) {
    if (e instanceof UpstreamError) return res.status(e.status).json({ error: e.message, detail: e.detail });
    return res.status(502).json({ error: "Could not read the photo", detail: String((e as Error)?.message ?? e) });
  }
}
