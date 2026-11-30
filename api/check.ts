// POST /api/check — which chosen changes actually show in the final image.
// Body: { before, after, items: [{ id, title, desc }] }. Returns { visible: { [id]: boolean } }.
// Used to build "What changed" from the image, not from the choices alone.

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { callGemini, READ_MODEL, splitDataUrl, UpstreamError } from "../lib/gemini.js";

export const config = { maxDuration: 30 };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const { before, after, items } = (req.body ?? {}) as { before?: string; after?: string; items?: { id: string; title: string; desc: string }[] };
  if (!before || !after || !Array.isArray(items) || !items.length) return res.status(400).json({ error: "before, after and items are required" });
  const list = items.slice(0, 20).map((i) => `- ${String(i.id).slice(0, 30)}: ${String(i.title).slice(0, 80)} (${String(i.desc).slice(0, 160)})`).join("\n");
  const prompt = `IMAGE 1 is a street today. IMAGE 2 is the same street after an AI edit.
For each change below, answer true only if it is clearly visible in IMAGE 2 and was not already in IMAGE 1. Be strict: if you are not sure, answer false.

${list}`;
  const schema = {
    type: "OBJECT",
    properties: { results: { type: "ARRAY", items: { type: "OBJECT", properties: { id: { type: "STRING" }, visible: { type: "BOOLEAN" } }, required: ["id", "visible"] } } },
    required: ["results"],
  };
  try {
    const r = await callGemini(READ_MODEL, {
      contents: [{ parts: [{ inlineData: splitDataUrl(before) }, { inlineData: splitDataUrl(after) }, { text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: schema, temperature: 0 },
    });
    const text = r?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ?? "";
    const parsed = JSON.parse(text) as { results: { id: string; visible: boolean }[] };
    const visible: Record<string, boolean> = {};
    for (const x of parsed.results ?? []) visible[x.id] = !!x.visible;
    return res.status(200).json({ visible });
  } catch (e) {
    if (e instanceof UpstreamError) return res.status(e.status).json({ error: e.message, detail: e.detail });
    return res.status(502).json({ error: "Could not check the image", detail: String((e as Error)?.message ?? e) });
  }
}
