// POST /api/milano — the Milan city edition (page: /milano).
// Body { action: "read", image }                         → { facts }
// Body { action: "render", facts, choices, step, image, reference? } → { image, steps }
//   step 0: image is the photo; step 1: image is step 0's result, reference is the photo
// Body { action: "edit", facts, choices, request, image, reference } → { image }
// Body { action: "publish", image, before? } → { image, before? } public URLs for the Chorus hand-off
// Body { action: "count", image } → { counts } elements seen in the final image, for the cost table
// Prompts are built here from the choices (lib/milano.ts); the client never sends prompt text.

import type { VercelRequest, VercelResponse } from "@vercel/node";
import { callGemini, IMAGE_MODEL, READ_MODEL, splitDataUrl, UpstreamError } from "../lib/gemini.js";
import { COUNT_PROMPT, COUNT_SCHEMA, milanEdit, milanPlan, parseCounts, parseMiChoices, parseMiFacts, READ_PROMPT, READ_SCHEMA, SYSTEM, type MiStep } from "../lib/milano.js";

export const config = { maxDuration: 60 };

const MAX_B64 = 4_300_000; // two images must stay under Vercel's ~4.5 MB body limit

async function draw(s: MiStep, image: string, reference?: string) {
  const parts: any[] = [{ inlineData: splitDataUrl(image) }];
  if (s.withReference && reference) parts.push({ inlineData: splitDataUrl(reference) });
  parts.push({ text: s.prompt });
  const result = await callGemini(IMAGE_MODEL, {
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{ parts }],
    generationConfig: { responseModalities: ["IMAGE", "TEXT"], temperature: 0.3 },
  });
  const out = (result?.candidates?.[0]?.content?.parts ?? []) as any[];
  const img = out.map((p) => p.inlineData ?? p.inline_data).find((d) => d?.data);
  if (!img) {
    const note = out.map((p) => p.text).filter(Boolean).join(" ").slice(0, 300);
    throw new UpstreamError(502, "The image service returned no image", note || result?.candidates?.[0]?.finishReason || "No explanation given.");
  }
  return `data:${img.mimeType ?? img.mime_type ?? "image/png"};base64,${img.data}`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const b = (req.body ?? {}) as any;
  const image = b.image, reference = b.reference;
  if (typeof image !== "string" || !image) return res.status(400).json({ error: "The photo is missing from the request" });
  if (image.length + (typeof reference === "string" ? reference.length : 0) + (typeof b.before === "string" ? b.before.length : 0) > MAX_B64) return res.status(413).json({ error: "The images are too large", detail: "Use a photo under about 2 MB." });

  try {
    if (b.action === "read") {
      const r = await callGemini(READ_MODEL, {
        contents: [{ parts: [{ inlineData: splitDataUrl(image) }, { text: READ_PROMPT }] }],
        generationConfig: { responseMimeType: "application/json", responseSchema: READ_SCHEMA, temperature: 0 },
      });
      const text = r?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ?? "";
      let facts: any;
      try { facts = JSON.parse(text); } catch { return res.status(502).json({ error: "The photo reading came back unreadable", detail: text.slice(0, 200) }); }
      return res.status(200).json({ facts });
    }

    if (b.action === "count") {
      const r = await callGemini(READ_MODEL, {
        contents: [{ parts: [{ inlineData: splitDataUrl(image) }, { text: COUNT_PROMPT }] }],
        generationConfig: { responseMimeType: "application/json", responseSchema: COUNT_SCHEMA, temperature: 0 },
      });
      const text = r?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("") ?? "";
      let raw: any;
      try { raw = JSON.parse(text); } catch { return res.status(502).json({ error: "The image count came back unreadable", detail: text.slice(0, 200) }); }
      return res.status(200).json({ counts: parseCounts(raw) });
    }

    if (b.action === "publish") {
      // Public copies for the Chorus hand-off (same storage Transform Your School Street uses):
      // Chorus only loads images from public storage hosts.
      const base = (process.env.TYSS_URL || "https://solta-chi.vercel.app").replace(/\/$/, "");
      const up = async (img: string) => {
        const { mimeType, data } = splitDataUrl(img);
        const r = await fetch(`${base}/api/upload-image`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ imageBase64: data, mimeType }) });
        const j: any = await r.json().catch(() => ({}));
        if (!r.ok || !j.url) throw new UpstreamError(502, "The image could not be published for Chorus", `${r.status} ${j.error ?? ""}`.trim());
        return j.url as string;
      };
      const out: any = { image: await up(image) };
      if (typeof b.before === "string" && b.before.startsWith("data:")) out.before = await up(b.before);
      return res.status(200).json(out);
    }

    const facts = parseMiFacts(b.facts), choices = parseMiChoices(b.choices);

    if (b.action === "edit") {
      if (typeof reference !== "string") return res.status(400).json({ error: "The original photo is missing from the request" });
      if (typeof b.request !== "string" || !b.request.trim()) return res.status(400).json({ error: "Describe the change you want" });
      return res.status(200).json({ image: await draw(milanEdit(facts, choices, b.request), image, reference) });
    }

    if (b.action === "render") {
      const plan = milanPlan(facts, choices);
      const s = plan[Number(b.step ?? 0)];
      if (!s) return res.status(400).json({ error: `There is no step ${b.step}; the plan has ${plan.length}` });
      if (s.withReference && typeof reference !== "string") return res.status(400).json({ error: "The original photo is missing from the request" });
      return res.status(200).json({ image: await draw(s, image, reference), steps: plan.length });
    }

    return res.status(400).json({ error: "Unknown action", detail: "Use read, render, edit, count or publish." });
  } catch (e) {
    if (e instanceof UpstreamError) return res.status(e.status).json({ error: e.message, detail: e.detail });
    console.error("milano failed", e);
    return res.status(500).json({ error: "The server failed", detail: String((e as Error)?.message ?? e) });
  }
}
