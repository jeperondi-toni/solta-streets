// Calls to our own API routes. Every error shows the real reason (status + message).

export interface Facts {
  type: "residential" | "high";
  parking: "none" | "parallel" | "angled";
  parkSide: "both" | "left" | "right";
  treeSide: "both" | "left" | "right" | "none";
  roadWidth: "narrow" | "wide";
  tram: boolean;
  sidewalk?: string;
  desc: string;
  isStreet?: boolean;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch (e) {
    throw new Error(`Could not reach the server: ${(e as Error).message}`);
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} · ${j.error ?? r.statusText}${j.detail ? ` — ${j.detail}` : ""}`);
  return j as T;
}

export const readStreet = (image: string) => post<{ facts: Facts }>("/api/read", { image }).then((r) => r.facts);

const serverFacts = (facts: Facts) => ({ ...facts, parking: facts.parking === "none" ? false : facts.parking });

export function renderStep(facts: Facts, choices: { cars: string; bikes: string; elements: string[]; other: string; mode?: string; variant?: number }, step: number, image: string, reference?: string, overrides?: Record<string, string>) {
  return post<{ image: string; steps: number }>("/api/render", { facts: serverFacts(facts), choices, step, image, reference, overrides });
}

export interface LabRule { key: string; group: string; label: string; text: string; status: "Tested" | "Draft" }
export const labRules = (facts: Facts, choices: { cars: string; bikes: string; elements: string[]; other: string; mode?: string; variant?: number }, overrides: Record<string, string>) =>
  post<{ rules: LabRule[]; system: string; steps: string[] }>("/api/lab", { facts: serverFacts(facts), choices, overrides });

export const sendToChorus = (image: string, title: string) => post<{ url: string }>("/api/chorus", { image, title });

export const streetView = (address: string, turn = 0) =>
  post<{ found: boolean; image?: string; message?: string }>("/api/streetview", { address, turn });

export const checkImage = (before: string, after: string, items: { id: string; title: string; desc: string }[]) =>
  post<{ visible: Record<string, boolean> }>("/api/check", { before, after, items });
