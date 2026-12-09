import { useEffect, useRef, useState } from "react";
import type { Work } from "../App";
import { checkImage, sendToChorus } from "../api";
import { sideBySide, toJpeg } from "../image";
import { zip } from "../zip";
import { BIKES, CARS, CARS_TEMP, ITEM, visibleIn } from "../options";
import Header from "./Header";

function Compare({ before, after }: { before: string; after: string }) {
  const [x, setX] = useState(50);
  const ref = useRef<HTMLDivElement>(null);
  const move = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    setX(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };
  return (
    <div
      ref={ref} className="compare"
      role="slider" tabIndex={0} aria-label="Drag to compare today and what it could be" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(x)}
      onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); move(e.clientX); }}
      onPointerMove={(e) => { if (e.buttons) move(e.clientX); }}
      onKeyDown={(e) => { if (e.key === "ArrowLeft") setX((v) => Math.max(0, v - 5)); if (e.key === "ArrowRight") setX((v) => Math.min(100, v + 5)); }}
    >
      <img src={before} alt="Your street today" draggable={false} />
      <div className="after" style={{ clipPath: `inset(0 0 0 ${x}%)` }}><img src={after} alt="Your street as it could be" draggable={false} /></div>
      <div className="handle" style={{ left: `${x}%` }}><div className="knob" aria-hidden="true">↔</div></div>
      <span className="tag" style={{ left: 14 }}>Today</span>
      <span className="tag" style={{ right: 14 }}>Could be</span>
    </div>
  );
}

const PINS = [
  { left: "30%", top: "62%", color: "#22a35a", label: "+", text: "Love the benches" },
  { left: "54%", top: "40%", color: "#e0a100", label: "!", text: "A tree here?" },
  { left: "68%", top: "70%", color: "#d23c2c", label: "−", text: "Where do vans unload?" },
];

function Pinned({ image, small }: { image: string; small?: boolean }) {
  return (
    <div className={"pinned" + (small ? " small" : "")}>
      <img src={image} alt="" />
      {PINS.map((p, i) => (
        <div key={i} className="pin" style={{ left: p.left, top: p.top, animationDelay: `${0.4 + i * 0.5}s` }}>
          <span className="dot" style={{ background: p.color }}>{p.label}</span>
          {!small && <span className="bubble">{p.text}</span>}
        </div>
      ))}
      <div className="pinned-cap">People tap on the image to leave feedback</div>
    </div>
  );
}

export default function Result({ w, onShow, onChange, onAlt, onAnother, openMenu }: { w: Work; onShow: (i: number) => void; onChange: () => void; onAlt: () => void; onAnother: () => void; openMenu: (p: string) => void }) {
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [ask, setAsk] = useState(false);
  const street = w.street || "our street";
  const shareText = `This could be ${street}. What do you think?`;
  const temp = w.mode === "temporary";
  const car = { ...CARS.find((c) => c.id === w.cars)!, ...(temp ? { desc: CARS_TEMP[w.cars].desc } : {}) };

  // "What changed" comes from the final image: a quick check of which choices are actually visible.
  const bike = temp ? undefined : BIKES[w.cars].options.find((o) => o.id === w.bikes && o.id !== "none" && o.id !== "path");
  const items = [
    ...(bike ? [{ id: "bikes", title: bike.title, desc: bike.desc }] : []),
    ...w.picks.filter((id) => visibleIn(w.mode, id, w.cars)).map((id) => ({ id, title: ITEM[id]?.title ?? id, desc: (temp && ITEM[id]?.tdesc) || ITEM[id]?.desc || "" })),
    ...(w.other.trim() ? [{ id: "other", title: "Your idea", desc: w.other.trim() }] : []),
  ];
  const cache = useRef<Record<string, Record<string, boolean>>>({});
  const [seen, setSeen] = useState<Record<string, boolean> | null>(null);
  useEffect(() => {
    let live = true;
    const key = w.result.slice(-64);
    if (cache.current[key]) { setSeen(cache.current[key]); return; }
    setSeen(null);
    if (!items.length) return;
    (async () => {
      try {
        const r = await checkImage(await toJpeg(w.photo, 1024), await toJpeg(w.result, 1024), items);
        cache.current[key] = r.visible;
        if (live) setSeen(r.visible);
      } catch { if (live) setSeen({}); } // if the check fails, show the list as chosen
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.result]);
  const shows = (id: string) => !seen || seen[id] !== false;
  const missing = items.filter((i) => seen && seen[i.id] === false);

  const shared = () => sideBySide(w.photo, w.result, w.street);

  const download = async () => {
    setBusy("download");
    try {
      const a = document.createElement("a");
      a.href = await shared(); a.download = `${(w.street || "my-street").replace(/[^\w-]+/g, "-").toLowerCase()}-could-be.jpg`; a.click();
    } catch (e) { setMsg(`Could not make the image: ${(e as Error).message}`); }
    setBusy("");
  };

  // Every version of this photo in one ZIP: each as today / could be, side by side.
  const downloadAll = async () => {
    setBusy("all"); setMsg("");
    try {
      const base = (w.street || "my-street").replace(/[^\w-]+/g, "-").toLowerCase();
      const files = [];
      for (let i = 0; i < w.versions.length; i++) {
        const img = await sideBySide(w.photo, w.versions[i].image, w.street);
        files.push({ name: `${base}-version-${i + 1}.jpg`, data: new Uint8Array(await (await fetch(img)).arrayBuffer()) });
      }
      const url = URL.createObjectURL(zip(files));
      const a = document.createElement("a"); a.href = url; a.download = `${base}-all-versions.zip`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (e) { setMsg(`Could not make the download: ${(e as Error).message}`); }
    setBusy("");
  };

  // WhatsApp gets the image itself, not a link: on phones through the share sheet;
  // where a browser can't share files (most desktops), we download it and open WhatsApp with the text.
  const whatsapp = async () => {
    setBusy("whatsapp"); setMsg("");
    try {
      const img = await shared();
      const file = new File([await (await fetch(img)).blob()], "could-be.jpg", { type: "image/jpeg" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: shareText });
      } else {
        const a = document.createElement("a"); a.href = img; a.download = file.name; a.click();
        window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, "_blank", "noopener");
        setMsg("We downloaded the image — attach it in the WhatsApp chat that just opened.");
      }
    } catch (e) { if ((e as Error).name !== "AbortError") setMsg(`Could not share: ${(e as Error).message}`); }
    setBusy("");
  };

  const chorus = async () => {
    setBusy("chorus"); setMsg("");
    try {
      const { url } = await sendToChorus(await shared(), `This could be ${street}`);
      window.open(url, "_blank", "noopener");
    } catch (e) { setMsg(`Could not open Chorus: ${(e as Error).message}`); }
    setBusy("");
  };

  return (
    <>
      <Header step={2} openMenu={openMenu} />
      <main className="wrap result">
        <div>
          {w.street && <p className="muted" style={{ margin: "0 0 6px" }}>{w.street}</p>}
          <h1>This could be <mark>your street.</mark></h1>
        </div>

        <div className="photo-block">
          <Compare before={w.photo} after={w.result} />
          <section className="sharebar" aria-labelledby="share-t">
            <h2 id="share-t">Share it</h2>
            <div className="actions">
              <button className="btn small" onClick={download} disabled={!!busy}>Download</button>
              {w.versions.length > 1 && <button className="btn ghost small" onClick={downloadAll} disabled={!!busy}>{busy === "all" ? "Preparing…" : `Download all ${w.versions.length}`}</button>}
              <button className="btn ghost small" onClick={whatsapp} disabled={!!busy}>WhatsApp</button>
            </div>
          </section>
          {msg && <p className="error" role="alert">{msg}</p>}
        </div>

        <section className="versions" aria-labelledby="ver-t">
          <div>
            <h2 id="ver-t">Try other changes</h2>
            <p className="muted">Same photo, other choices. Every version stays here, so you can compare and share the one you like best.</p>
          </div>
          <div className="ver-list">
            {w.versions.map((v, i) => (
              <button key={i} className="ver" aria-pressed={i === w.shown} onClick={() => onShow(i)}>
                <img src={v.image} alt="" />
                <span>Version {i + 1} · {v.mode === "temporary" ? "Temporary · " : ""}{CARS.find((c) => c.id === v.cars)!.title}{v.picks.length ? ` + ${v.picks.length}` : ""}</span>
              </button>
            ))}
            <button className="ver new" onClick={onAlt}><span aria-hidden="true">{temp ? "▣" : "◌"}</span>{temp ? "See it permanent" : "See it temporary first"}</button>
            <button className="ver new" onClick={onChange}><span aria-hidden="true">+</span>New version</button>
          </div>
        </section>

        <section className="panel">
          <h2>What changed</h2>
          <ul className="changed">
            <li><b>{temp ? "Temporary · " : ""}{car.title}</b> — {car.desc}</li>
            {!temp && w.bikes === "path" && w.cars === "carfree" && <li><b>A quiet bike path</b> — One narrow path in the paving; the rest is for walking.</li>}
            {items.filter((i) => shows(i.id)).map((i) => {
              const learn = ITEM[i.id]?.learn;
              return <li key={i.id}><b>{i.title}</b> — {i.desc}{learn && <> <a href={learn} target="_blank" rel="noopener">Best practices →</a></>}</li>;
            })}
          </ul>
          {!seen && items.length > 0 && <p className="muted" style={{ margin: 0 }}>Checking the image…</p>}
          {missing.length > 0 && (
            <div className="missing">
              <b>Didn’t make it into the image</b>
              <ul className="changed">
                {missing.map((i) => (
                  <li key={i.id}><b>{i.title}</b> — {i.id === "bikes" ? "no room on this street." : "not visible this time. Try again in a new version, or with fewer changes."}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="note"><b>Don’t forget:</b> crossings and sidewalks should work for everyone — wheelchairs, prams, people who walk slowly. Level kerbs and ramps are too small to see in the image, but they belong in the plan.</p>
          <p className="note"><b>Please note:</b> this image is made with AI and does not know what lies under the street. Pipes, cables, sewers and other underground infrastructure can limit where trees, planters and other changes can go, so any real plan needs a check with the city and utility companies.</p>
          <p className="muted">This image is made by AI from your photo. It shows an idea, not a finished design.</p>
        </section>

        <section className="community" aria-labelledby="comm-t">
          <div className="community-head">
            <h2 id="comm-t">What does your community think?</h2>
            <p>Ask your neighbours to tap on the image: what they like, what they don’t, and their own ideas — by text or voice. No account needed.</p>
          </div>
          <Pinned image={w.result} />
          <div className="community-body">
            <ul className="feats">
              {["Live pin map on the image", "AI summary of themes and ideas", "Filter by like, dislike and idea", "A report to take to the city"].map((f) => <li key={f}><span aria-hidden="true">✓</span>{f}</li>)}
            </ul>
            <button className="btn big" onClick={() => setAsk(true)}>Ask my community →</button>
          </div>
        </section>

        <div className="actions">
          <button className="btn ghost" onClick={onAnother}>Try another street</button>
          <button className="btn ghost" onClick={() => openMenu("steps")}>What can I do next?</button>
        </div>
      </main>

      {ask && (
        <div className="overlay" onClick={() => setAsk(false)}>
          <div className="dialog wide" role="dialog" aria-modal="true" aria-labelledby="ask-t" onClick={(e) => e.stopPropagation()}>
            <Pinned image={w.result} small />
            <h3 id="ask-t">Collect feedback on your street</h3>
            <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5 }}>We open Chorus, Solta’s feedback tool, with your image. Confirm your email there — no password — and you get a link to share and your own dashboard with everything people say.</p>
            {msg && <p className="error" role="alert">{msg}</p>}
            <div className="actions">
              <button className="btn" onClick={chorus} disabled={!!busy}>{busy === "chorus" ? "Opening Chorus…" : "Continue to Chorus →"}</button>
              <button className="btn ghost" onClick={() => setAsk(false)}>Not now</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
