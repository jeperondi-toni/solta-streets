// Saved lab tests live in Supabase (table street_lab_tests, bucket street-lab).
// The anon key is public by design; row-level security only allows reading and adding.

const URL_ = "https://fxcqhhgdvhgckbbxccjr.supabase.co";
const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ4Y3FoaGdkdmhnY2tiYnhjY2pyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcyNDk3NTAsImV4cCI6MjEwMjgyNTc1MH0.QwhhBnJXCXJEd1dQbhWopgHZrwdAm3Gz2CShahQ2j10";
const H = { apikey: KEY, Authorization: `Bearer ${KEY}` };

export interface SavedTest {
  id: string; created_at: string; author: string; note: string;
  photo: string; facts: any; choices: any; overrides: Record<string, string>; result_url: string;
}

async function check(r: Response, what: string) {
  if (r.ok) return r;
  const t = await r.text().catch(() => "");
  throw new Error(`${what}: ${r.status} · ${t.slice(0, 200) || r.statusText}`);
}

/** Uploads a data-URL JPEG and returns its public URL. */
export async function uploadImage(dataUrl: string, name: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${new Date().toISOString().slice(0, 10)}/${name}-${crypto.randomUUID().slice(0, 8)}.jpg`;
  await check(await fetch(`${URL_}/storage/v1/object/street-lab/${path}`, { method: "POST", headers: { ...H, "Content-Type": "image/jpeg" }, body: blob }), "Upload failed");
  return `${URL_}/storage/v1/object/public/street-lab/${path}`;
}

export async function saveTest(t: Omit<SavedTest, "id" | "created_at">) {
  await check(await fetch(`${URL_}/rest/v1/street_lab_tests`, { method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(t) }), "Saving failed");
}

export async function listTests(): Promise<SavedTest[]> {
  const r = await check(await fetch(`${URL_}/rest/v1/street_lab_tests?select=*&order=created_at.desc&limit=100`, { headers: H }), "Could not load saved tests");
  return r.json();
}
