// Street rules lab: designers read or edit the rules behind a render and test
// them on a real photo. Edited rules only apply here; Solta decides which ones go to the site.

import { useEffect, useMemo, useRef, useState } from "react";
import { labRules, readStreet, renderStep, type Facts, type LabRule } from "../api";
import { fileToJpeg, toJpeg } from "../image";
import { BIKES, CARS, CATEGORIES, DEFAULT_BIKES, NOT_TEMPORARY, type Bikes, type Cars } from "../options";
import { listTests, saveTest, uploadImage, type SavedTest } from "./store";

interface Preset { id: string; title: string; src: string; facts: Facts }

const FALLBACK: Facts = { type: "residential", parking: "parallel", parkSide: "both", roadWidth: "wide", treeSide: "both", tram: false, sidewalk: "", desc: "" };
const GROUPS = ["Space for people", "Bikes", "Options", "Principles"];

export default function Lab() {
  const [presets, setPresets] = useState<Preset[]>([]);
  const [photo, setPhoto] = useState("");
  const [photoUrl, setPhotoUrl] = useState(""); // public URL when the photo is a preset or a saved test
  const [facts, setFacts] = useState<Facts | null>(null);
  const [reading, setReading] = useState("");
  const [cars, setCars] = useState<Cars>("calm");
  const [bikes, setBikes] = useState<Bikes>("none");
  const [picks, setPicks] = useState<string[]>([]);
  const [mode, setMode] = useState<"permanent" | "temporary">("permanent");
  const [variant, setVariant] = useState(0);
  const [rules, setRules] = useState<LabRule[]>([]);
  const [prompts, setPrompts] = useState<{ system: string; steps: string[] }>({ system: "", steps: [] });
  const [rulesError, setRulesError] = useState("");
  const [ov, setOv] = useState<Record<string, string>>({});
  const [run, setRun] = useState<{ busy: boolean; step: number; steps: number; images: string[]; error: string }>({ busy: false, step: 0, steps: 0, images: [], error: "" });
  const [saved, setSaved] = useState<SavedTest[]>([]);
  const [savedError, setSavedError] = useState("");
  const [author, setAuthor] = useState(() => { try { return localStorage.getItem("lab-author") ?? ""; } catch { return ""; } });
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const choices = useMemo(() => ({ cars, bikes: mode === "temporary" ? "none" : bikes, elements: mode === "temporary" ? picks.filter((p) => !NOT_TEMPORARY.includes(p)) : picks.filter((p) => p !== "parklet"), other: "", mode, variant }), [cars, bikes, picks, mode, variant]);
  const edited = Object.keys(ov).filter((k) => rules.some((r) => r.key === k && r.text !== ov[k]));

  useEffect(() => { fetch("/lab/photos.json").then((r) => r.json()).then(setPresets).catch(() => setPresets([])); }, []);
  const refreshSaved = () => listTests().then((t) => { setSaved(t); setSavedError(""); }).catch((e) => setSavedError(String(e.message ?? e)));
  useEffect(() => { refreshSaved(); }, []);

  // The rules this combination uses, rebuilt whenever the photo facts or choices change.
  useEffect(() => {
    if (!facts) return;
    const t = setTimeout(() => {
      labRules(facts, choices, ov).then((r) => { setRules(r.rules); setPrompts({ system: r.system, steps: r.steps }); setRulesError(""); })
        .catch((e) => setRulesError(String(e.message ?? e)));
    }, 250);
    return () => clearTimeout(t);
  }, [facts, choices, ov]);

  const usePhoto = async (src: string, url: string, f?: Facts) => {
    setRun({ busy: false, step: 0, steps: 0, images: [], error: "" });
    const jpeg = await toJpeg(src);
    setPhoto(jpeg); setPhotoUrl(url);
    if (f) { setFacts({ ...FALLBACK, ...f }); return; }
    setFacts(null); setReading("Reading the street…");
    try { setFacts({ ...FALLBACK, ...(await readStreet(jpeg)) }); setReading(""); }
    catch (e) { setFacts(FALLBACK); setReading(`Could not read the street (${(e as Error).message}). Check the fields below.`); }
  };

  const pickCars = (c: Cars) => { setCars(c); setBikes(DEFAULT_BIKES[c]); };
  const toggle = (id: string) => setPicks((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id]);

  const make = async () => {
    if (!facts || !photo) return;
    setRun({ busy: true, step: 0, steps: prompts.steps.length || 1, images: [], error: "" });
    let img = photo, steps = 1;
    const images: string[] = [];
    try {
      for (let i = 0; i < steps; i++) {
        setRun((r) => ({ ...r, step: i }));
        const r = await renderStep(facts, choices, i, img, i > 0 ? photo : undefined, ov);
        steps = r.steps;
        img = await toJpeg(r.image, 1600, 0.9);
        images.push(img);
        setRun((s) => ({ ...s, steps, images: [...images] }));
      }
      setRun((s) => ({ ...s, busy: false }));
    } catch (e) {
      setRun((s) => ({ ...s, busy: false, error: `Step ${images.length + 1}: ${(e as Error).message}` }));
    }
  };

  const result = run.images[run.images.length - 1];

  const save = async () => {
    if (!result || !facts) return;
    setSaving("Saving…");
    try {
      try { localStorage.setItem("lab-author", author); } catch { /* private mode */ }
      const photoLink = photoUrl || await uploadImage(photo, "photo");
      const resultLink = await uploadImage(result, "result");
      const only = Object.fromEntries(edited.map((k) => [k, ov[k]]));
      await saveTest({ author: author.trim(), note: note.trim(), photo: photoLink, facts, choices, overrides: only, result_url: resultLink });
      setPhotoUrl(photoLink); setNote(""); setSaving("Saved. Everyone with the link can see it below.");
      refreshSaved();
    } catch (e) { setSaving(`Not saved: ${(e as Error).message}`); }
  };

  const openSaved = async (t: SavedTest) => {
    setCars(t.choices.cars); setBikes(t.choices.bikes); setPicks(t.choices.elements ?? []); setMode(t.choices.mode === "temporary" ? "temporary" : "permanent");
    setOv(t.overrides ?? {});
    await usePhoto(t.photo, t.photo, t.facts);
    setRun({ busy: false, step: 0, steps: 0, images: t.result_url ? [t.result_url] : [], error: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const setFact = (k: keyof Facts, v: any) => setFacts((f) => f && { ...f, [k]: v });
  const ruleLabel = (k: string) => rules.find((r) => r.key === k)?.label ?? k;

  return (
    <div className="lab">
      <header className="lab-head">
        <img src="/solta-logo.png" alt="Solta" height={28} />
        <div>
          <h1>Street rules lab</h1>
          <p className="muted">Solta × STIPO · Read or edit any rule, make the image, and save what works. Edits only apply here; Solta moves the good ones to the site.</p>
        </div>
      </header>

      <section className="lab-box">
        <h2>1 · Photo</h2>
        <div className="lab-photos">
          {presets.map((p) => (
            <button key={p.id} className="lab-thumb" aria-pressed={photoUrl === p.src} onClick={() => usePhoto(p.src, p.src, p.facts)}>
              <img src={p.src} alt="" /><span>{p.title}</span>
            </button>
          ))}
          <button className="lab-thumb up" onClick={() => fileRef.current?.click()}><span>+ Upload a photo</span></button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const j = await fileToJpeg(f); usePhoto(j, ""); } e.target.value = ""; }} />
        </div>
        {reading && <p className="muted">{reading}</p>}
        {facts && (
          <div className="lab-facts">
            <label>Street<select value={facts.type} onChange={(e) => setFact("type", e.target.value)}><option value="residential">Residential</option><option value="high">High street</option></select></label>
            <label>Parking<select value={facts.parking} onChange={(e) => setFact("parking", e.target.value)}><option value="none">None</option><option value="parallel">Parallel</option><option value="angled">Angled</option></select></label>
            <label>Parking side<select value={facts.parkSide} onChange={(e) => setFact("parkSide", e.target.value)}><option value="both">Both</option><option value="left">Left</option><option value="right">Right</option></select></label>
            <label>Trees<select value={facts.treeSide} onChange={(e) => setFact("treeSide", e.target.value)}><option value="both">Both sides</option><option value="left">Left</option><option value="right">Right</option><option value="none">None</option></select></label>
            <label>Road<select value={facts.roadWidth} onChange={(e) => setFact("roadWidth", e.target.value)}><option value="wide">Wide</option><option value="narrow">Narrow</option></select></label>
            <label>Tram<select value={facts.tram ? "yes" : "no"} onChange={(e) => setFact("tram", e.target.value === "yes")}><option value="no">No</option><option value="yes">Yes</option></select></label>
            <label className="wide">Sidewalk paving<input value={facts.sidewalk ?? ""} onChange={(e) => setFact("sidewalk", e.target.value)} placeholder="e.g. grey concrete tiles" /></label>
          </div>
        )}
      </section>

      {facts && (
        <section className="lab-box">
          <h2>2 · Choices</h2>
          <div className="lab-row">
            <fieldset><legend>How do you want to start?</legend>
              <label><input type="radio" checked={mode === "permanent"} onChange={() => setMode("permanent")} /> Permanent</label>
              <label><input type="radio" checked={mode === "temporary"} onChange={() => setMode("temporary")} /> Temporary · <i>draft</i></label>
            </fieldset>
            <fieldset><legend>How much space for people?</legend>
              {CARS.map((c) => <label key={c.id}><input type="radio" checked={cars === c.id} onChange={() => pickCars(c.id)} /> {c.step}: {c.title}</label>)}
            </fieldset>
            <fieldset><legend>Add a bike lane?</legend>
              {mode === "temporary" ? <p className="muted">Not in the temporary version yet.</p> : BIKES[cars].options.length ? BIKES[cars].options.map((b) => <label key={b.id}><input type="radio" checked={bikes === b.id} onChange={() => setBikes(b.id)} /> {b.title}</label>) : <p className="muted">{BIKES[cars].note}</p>}
            </fieldset>
          </div>
          <div className="lab-cats">
            {mode === "temporary" && (
              <fieldset><legend>Temporary only</legend>
                <label><input type="checkbox" checked={picks.includes("parklet")} onChange={() => toggle("parklet")} /> Parklet</label>
              </fieldset>
            )}
            {CATEGORIES.map((c) => (
              <fieldset key={c.key}><legend>{c.name}</legend>
                {c.items.filter((i) => !(mode === "temporary" && NOT_TEMPORARY.includes(i.id))).map((i) => <label key={i.id}><input type="checkbox" checked={picks.includes(i.id)} onChange={() => toggle(i.id)} /> {i.title}</label>)}
              </fieldset>
            ))}
          </div>
          <label className="muted">Play and sports idea: <select value={variant} onChange={(e) => setVariant(Number(e.target.value))}>{[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n + 1}</option>)}</select> (each number shows another kind of play spot and sport)</label>
          <p className="muted">Options are drawn in groups of 3 after the first image. Fewer options make each rule easier to judge.</p>
        </section>
      )}

      {facts && (
        <section className="lab-box">
          <h2>3 · Rules used for this image</h2>
          <p className="muted">Text as the image model receives it, for this photo and these choices. Change the words, then make the image. {edited.length > 0 && <><b>{edited.length} edited.</b> <button className="linkish" onClick={() => setOv({})}>Reset all</button></>}</p>
          {rulesError && <p className="lab-err">{rulesError}</p>}
          {GROUPS.map((g) => {
            const rs = rules.filter((r) => r.group === g);
            if (!rs.length) return null;
            return (
              <div key={g} className="lab-group">
                <h3>{g}</h3>
                {rs.map((r) => {
                  const v = ov[r.key] ?? r.text;
                  const changed = v !== r.text;
                  return (
                    <details key={r.key} className={`lab-rule${changed ? " changed" : ""}`} open={g !== "Principles" || changed}>
                      <summary><span>{r.label}</span><span className={`tag ${r.status.toLowerCase()}`}>{r.status}</span>{changed && <span className="tag edited">Edited</span>}</summary>
                      <textarea value={v} rows={Math.min(18, Math.max(3, Math.ceil(v.length / 95) + (v.match(/\n/g)?.length ?? 0)))} onChange={(e) => setOv((o) => ({ ...o, [r.key]: e.target.value }))} />
                      {changed && <button className="linkish" onClick={() => setOv((o) => { const n = { ...o }; delete n[r.key]; return n; })}>Back to the current rule</button>}
                    </details>
                  );
                })}
              </div>
            );
          })}
          <details className="lab-prompts"><summary>See the full prompts ({prompts.steps.length} steps)</summary>
            <pre>{`SYSTEM\n${prompts.system}`}</pre>
            {prompts.steps.map((s, i) => <pre key={i}>{`STEP ${i + 1}\n${s}`}</pre>)}
          </details>
        </section>
      )}

      {facts && (
        <section className="lab-box">
          <h2>4 · Make the image</h2>
          <button className="btn" disabled={run.busy || !photo} onClick={make}>{run.busy ? `Step ${run.step + 1} of ${run.steps}…` : "Make the image"}</button>
          {run.error && <p className="lab-err">{run.error}</p>}
          <div className="lab-compare">
            <figure><img src={photo || photoUrl} alt="The photo today" /><figcaption>Today</figcaption></figure>
            {result && <figure><img src={result} alt="The street after the changes" /><figcaption>Result{edited.length ? ` · ${edited.length} rule${edited.length > 1 ? "s" : ""} edited` : " · current rules"}</figcaption></figure>}
          </div>
          {run.images.length > 1 && (
            <div className="lab-steps">{run.images.map((im, i) => <figure key={i}><img src={im} alt="" /><figcaption>After step {i + 1}</figcaption></figure>)}</div>
          )}
          {result && !run.busy && (
            <div className="lab-save">
              <label>Your name<input value={author} onChange={(e) => setAuthor(e.target.value)} maxLength={80} /></label>
              <label className="wide">What did you change, and what did you see?<textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000} /></label>
              <button className="btn ghost" onClick={save} disabled={!author.trim() || saving === "Saving…"}>Save this test</button>
              {saving && <p className="muted">{saving}</p>}
            </div>
          )}
        </section>
      )}

      <section className="lab-box">
        <h2>Saved tests</h2>
        {savedError && <p className="lab-err">{savedError}</p>}
        {!saved.length && !savedError && <p className="muted">Nothing saved yet.</p>}
        <div className="lab-saved">
          {saved.map((t) => (
            <article key={t.id}>
              <img src={t.result_url} alt="" />
              <div>
                <p><b>{t.author || "Someone"}</b> · {new Date(t.created_at).toLocaleDateString()} · {t.choices?.mode === "temporary" ? "Try it out · " : ""}{CARS.find((c) => c.id === t.choices?.cars)?.title}</p>
                {t.note && <p>{t.note}</p>}
                <p className="muted">{Object.keys(t.overrides ?? {}).length ? `Edited: ${Object.keys(t.overrides).map((k) => ruleLabel(k).replace(/ \(.*\)$/, "") || k).join(", ")}` : "Current rules"}</p>
                <button className="linkish" onClick={() => openSaved(t)}>Open this test</button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
