// Street at Eye Level — the approved texts and the rules that turn a scan into ideas.
//
// Every text the tool shows comes from this file; the model never writes words the
// person sees. Source of the texts: "Street at Eye Level: texts for approval"
// (https://claude.ai/artifact/44PjMRZ9vRDriJBLbizUNA), to be approved by Hans (STIPO).
// Change a text there first, then here.

export type Level = "building" | "street";
export type Status = "good" | "meh" | "bad";
export type ScanStatus = Status | "unclear";

export type StreetType = "commercial" | "residential";

// Texts that change on residential streets (homes, not shops, on the ground floor).
export interface Variant { look?: string; titles?: Record<Status, string>; examples?: Record<Status, string>; why?: string; ideas?: string[] }

export interface Situation {
  id: string;
  level: Level;
  name: string; // situation name, internal and in the approval doc
  look: string; // what the model checks (prompt only, never shown)
  titles: Record<Status, string>;
  examples: Record<Status, string>;
  why: string;
  ideas: string[]; // idea titles shown in the diagnosis, in order
  render: { high: string[]; residential: string[] }; // element ids for the first image, best first
  residential?: Variant;
}

export const SITUATIONS: Situation[] = [
  {
    id: "groundfloors", level: "building", name: "Ground floors",
    look: "Ground floors along the sidewalk: can you see into them (shop windows, open doors, activity) or are they closed (blank walls, garage doors, shutters, covered windows)? good = mostly open; meh = a mix; bad = mostly closed.",
    titles: { good: "Open, lively ground floors", meh: "Some ground floors are closed", bad: "Mostly closed ground floors" },
    examples: {
      good: "Shop windows and open doors: you can see what happens inside.",
      meh: "Between the open fronts, a few blank walls or closed shutters.",
      bad: "Blank walls and garage doors: little to look at as you pass.",
    },
    why: "The ground floor is a small part of a building, but most of what we experience of it.",
    ideas: ["A mix of shops", "Same shops, fresher fronts", "Community uses of space", "A mural"],
    render: { high: ["stores"], residential: ["facade", "communityuse"] },
    residential: {
      look: "Homes at street level: do front doors, windows and small front gardens face the sidewalk, or are the ground floors closed (garage doors, shutters down, blank walls, high fences)? good = mostly facing the street; meh = a mix; bad = mostly closed.",
      titles: { good: "Homes that face the street", meh: "Some homes turn their back", bad: "Ground floors closed to the street" },
      examples: {
        good: "Front doors, windows and small gardens face the sidewalk.",
        meh: "Between front doors and windows, garage doors or closed shutters.",
        bad: "Garage doors, shutters and blank walls along the sidewalk.",
      },
      why: "Front doors and windows at eye level keep an eye on the street and make it feel friendly.",
      ideas: ["Façade gardens", "Community uses of space", "A mural", "Places to sit"],
    },
  },
  {
    id: "doors", level: "building", name: "Doors and rhythm",
    look: "Entrances along the façades: many doors close together (small units), or long stretches without a door? good = a door every few steps; meh = some long stretches; bad = one long façade with very few entrances.",
    titles: { good: "Many doors close together", meh: "Doors are far apart", bad: "One long façade" },
    examples: {
      good: "Every few steps, a new door or window.",
      meh: "Some stretches with no entrance.",
      bad: "A long stretch of wall with a single entrance.",
    },
    why: "Small units and many doors make a street feel alive and worth walking.",
    ideas: ["A mix of shops", "Community uses of space"],
    render: { high: ["stores"], residential: ["communityuse"] },
    residential: {
      look: "Front doors of homes along the façades: many close together, or long stretches without one (garages, blank walls, large buildings)? good = a front door every few steps; meh = some long stretches; bad = long stretches with no front door.",
      titles: { good: "Front doors close together", meh: "Front doors are far apart", bad: "Long stretches with no front door" },
      examples: {
        good: "Every few steps, another front door.",
        meh: "Some stretches with only garages or walls.",
        bad: "A long wall or row of garages with no front door.",
      },
      why: "Many front doors mean neighbours cross paths, and the street feels lived in.",
      ideas: ["Community uses of space", "Façade gardens"],
    },
  },
  {
    id: "edge", level: "building", name: "The edge (between façade and sidewalk)",
    look: "The strip where the building meets the sidewalk: plants, benches, steps, terraces, things people put outside (soft), or the wall meets the pavement directly (hard)? good = soft and lived-in; meh = a few touches; bad = hard everywhere.",
    titles: { good: "A soft, lived-in edge", meh: "A thin edge", bad: "A hard edge" },
    examples: {
      good: "Plants, benches or terraces where the building meets the sidewalk.",
      meh: "A few plants or a step, but most of the wall meets the pavement.",
      bad: "The wall meets the pavement directly: no plants, no step, no bench.",
    },
    why: "The zone between façade and sidewalk is where private life meets the street.",
    ideas: ["Façade gardens", "Terraces", "Green walls"],
    render: { high: ["facade", "terraces"], residential: ["facade"] },
    residential: {
      examples: {
        good: "Front gardens, steps or benches where homes meet the sidewalk.",
        meh: "A few plants or a step, but most walls meet the pavement.",
        bad: "The wall meets the pavement directly: no plants, no step, no bench.",
      },
      ideas: ["Façade gardens", "Places to sit", "Green walls"],
    },
  },
  {
    id: "detail", level: "building", name: "Detail at eye level",
    look: "Detail on the façades at eye level (0–3 m): materials, signs, window frames, doors, things to look at, or large smooth blank surfaces? good = rich detail; meh = some plain stretches; bad = mostly plain and blank.",
    titles: { good: "Rich detail at eye level", meh: "Some detail at eye level", bad: "Plain, blank façades" },
    examples: {
      good: "Materials, signs and windows give the eye something to rest on.",
      meh: "Plain stretches between more detailed fronts.",
      bad: "Large, smooth surfaces with nothing at eye level.",
    },
    why: "At walking speed the eye looks for detail; plain façades make a walk feel longer.",
    ideas: ["Same shops, fresher fronts", "A mural", "Green walls"],
    render: { high: ["shopsasis", "greenwalls"], residential: ["mural", "greenwalls"] },
  },
  {
    id: "walk", level: "street", name: "Room to walk",
    look: "Width of the sidewalks for walking: can two people and a pram pass easily, or is it narrow or cluttered (poles, bins, parked bikes, cars on the sidewalk)? good = roomy; meh = just enough or cluttered; bad = too narrow for two people.",
    titles: { good: "Room to walk side by side", meh: "Just enough room to walk", bad: "Little room to walk" },
    examples: {
      good: "Two people and a pram can pass without stepping aside.",
      meh: "Room for one, but poles, bins or bikes narrow it.",
      bad: "Two people can't pass without one stepping aside.",
    },
    why: "We experience a street at walking speed, at eye level.",
    ideas: ["Better sidewalks", "Wide sidewalks, slow street"],
    render: { high: [], residential: [] }, // answered by the "space for people" step
  },
  {
    id: "space", level: "street", name: "Space for people and cars",
    look: "Share of the street width (façade to façade) used by car lanes and parking versus sidewalks, bike paths and places to stay. good = most of it for people; meh = about half for cars; bad = most of it for cars.",
    titles: { good: "A street shared with people", meh: "Cars take much of the street", bad: "A street made for cars" },
    examples: {
      good: "Most of the width is for walking, cycling and staying.",
      meh: "Parking and lanes take about half the width, as far as the photo shows.",
      bad: "Lanes and parking take most of the width, as far as the photo shows.",
    },
    why: "A street is a place to be, not only a route to pass through.",
    ideas: ["Wide sidewalks, slow street", "A street for people", "Bike parking"],
    render: { high: [], residential: [] }, // answered by the "space for people" step
  },
  {
    id: "stop", level: "street", name: "Places to stop",
    look: "Places where people can sit or stop: benches, steps, low walls, terraces, a tree to stand under. good = several; meh = one or two, badly placed; bad = none.",
    titles: { good: "Places to sit and stop", meh: "Few places to stop", bad: "Nowhere to stop" },
    examples: {
      good: "Benches, steps or terraces where people can stay.",
      meh: "One bench, far from shade or from where people pass.",
      bad: "No bench, no step, no tree to stand under.",
    },
    why: "People stay where they can stop.",
    ideas: ["Places to sit", "Something to play on", "Terraces"],
    render: { high: ["sit"], residential: ["sit"] },
  },
  {
    id: "green", level: "street", name: "Green and shade",
    look: "Trees, plants and shade in the street. good = trees or green along most of it; meh = a few trees or planters with long bare stretches; bad = no trees or plants in view.",
    titles: { good: "Green and shade", meh: "Some green", bad: "Hard and bare" },
    examples: {
      good: "Trees and plants frame the street and give shade.",
      meh: "A few trees or planters, with long bare stretches.",
      bad: "No trees or plants in view.",
    },
    why: "Trees and green bring a wide street back to human scale.",
    ideas: ["Street trees", "Big planters", "Rain garden"],
    render: { high: ["trees"], residential: ["trees"] },
  },
];

// The texts for one street type: residential variants override the commercial (default) ones.
export function textsFor(s: Situation, type: StreetType) {
  const v = type === "residential" ? s.residential ?? {} : {};
  return { look: v.look ?? s.look, titles: v.titles ?? s.titles, examples: v.examples ?? s.examples, why: v.why ?? s.why, ideas: v.ideas ?? s.ideas };
}

export const SITUATION_IDS = SITUATIONS.map((s) => s.id);
export const byId = (id: string) => SITUATIONS.find((s) => s.id === id);

export interface Finding { id: string; status: ScanStatus; x: number; y: number; points?: { x: number; y: number }[]; boxes?: { x: number; y: number; w: number; h: number }[] } // 0–1 of the photo; x, y = first point

// The first image: up to 3 elements plus the "space for people" step (attention budget: 4 changes).
// Not ideal first, then could be better; a "works well" situation never gets an idea.
export function firstIdeas(findings: Finding[], streetType: StreetType) {
  const type = streetType === "commercial" ? "high" : "residential";
  const rank = (f: Finding) => (f.status === "bad" ? 0 : f.status === "meh" ? 1 : 9);
  const open = findings.filter((f) => f.status === "bad" || f.status === "meh").sort((a, b) => rank(a) - rank(b));
  const elements: string[] = [];
  const answers: { situation: string; element: string }[] = [];
  for (const f of open) {
    const s = byId(f.id);
    if (!s) continue;
    const el = s.render[type].find((e) => !elements.includes(e) && !(e === "shopsasis" && elements.includes("stores")) && !(e === "stores" && elements.includes("shopsasis")));
    if (!el || elements.length >= 3) continue;
    elements.push(el);
    answers.push({ situation: f.id, element: el });
  }
  // "Better sidewalks" always comes first: the softest step that gives room back to people.
  const space = open.filter((f) => f.id === "walk" || f.id === "space").map((f) => f.id);
  // When the reading finds that cars take most of the street, the first image also takes out more parked cars (Jess, 28 Dec).
  const fewerCars = findings.some((f) => f.id === "space" && f.status === "bad");
  return { cars: "keep" as const, elements, answers, space, fewerCars };
}
