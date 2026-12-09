// What the user can pick. Only options with calibrated render rules are listed;
// the rest of the option doc comes back as their rules pass the tests.

export type StreetType = "residential" | "high";
export type Cars = "keep" | "calm" | "carfree";
export type Bikes = "none" | "painted" | "protected" | "path" | "nopath";

/** The bike question that follows each answer to "How much space for people?". */
export const BIKES: Record<Cars, { question: string; note?: string; options: { id: Bikes; title: string; desc: string }[] }> = {
  keep: { question: "Add a bike lane?", options: [
    { id: "none", title: "No bike lanes", desc: "Bikes ride with the traffic, as today." },
    { id: "painted", title: "Painted bike lanes", desc: "A marked lane on each side of the road." },
    { id: "protected", title: "Protected bike lanes", desc: "One green two-way track on one side, behind a planted strip with trees." },
  ]},
  calm: { question: "Add a bike lane?", note: "In a slow street, bikes share the lane with cars at the same calm speed — no separate lane needed.", options: [] },
  carfree: { question: "Add a bike lane?", options: [
    { id: "nopath", title: "No bike lane", desc: "The whole street is for people on foot." },
    { id: "path", title: "A quiet bike path", desc: "One narrow path along one side; the rest is for walking." },
  ]},
};
export const DEFAULT_BIKES: Record<Cars, Bikes> = { keep: "none", calm: "none", carfree: "path" };

export const CARS: { id: Cars; step: string; title: string; desc: string; incl: string }[] = [
  { id: "keep", step: "1 · A bit more", title: "Better sidewalks", desc: "The sidewalks become greener and nicer to walk and stay on. Traffic stays as today.", incl: "Gardens at the kerb · parking in small groups" },
  { id: "calm", step: "2 · Much more", title: "Wide sidewalks, slow street", desc: "One side of the street becomes a wide sidewalk to sit, play and meet. Cars drive slowly, as guests, with a little parking on the other side.", incl: "Wide sidewalk · raised crossing" },
  { id: "carfree", step: "3 · All of it", title: "A street for people", desc: "The whole street is for walking, playing and meeting. Deliveries at set hours.", incl: "Level street · no parking · tram kept" },
];

export interface Item { id: string; title: string; desc: string; t: StreetType[]; learn?: string; note?: string; tdesc?: string; only?: "temporary" } // tdesc: description in "Try it out"; only: offered in one mode // note: shown only on the choices page // learn: link to best practices (to come)
export interface Category { key: string; name: string; color: string; icon: string; items: Item[] }

const R: StreetType = "residential", H: StreetType = "high", ALL = [R, H];

export const CATEGORIES: Category[] = [
  { key: "green", name: "Green", color: "#2F7D5B", icon: "M12 21v-7 M6 9a6 6 0 1 0 12 0a6 6 0 1 0 -12 0", items: [
    { id: "trees", title: "Street trees", desc: "Real trees with shade over the sidewalk.", t: ALL },
    { id: "facade", title: "Façade gardens", desc: "Narrow gardens and climbing plants at the foot of bare walls.", t: ALL },
    { id: "planters", title: "Big planters", desc: "Small trees and flowers in large containers.", t: ALL },
    { id: "raingarden", title: "Rain garden", desc: "A planted hollow that soaks up rainwater.", t: [R] },
    { id: "community", title: "Community garden", desc: "Raised beds neighbours grow together.", t: [R] },
    { id: "greenwalls", title: "Green walls", desc: "Climbing plants on blank walls.", t: ALL },
  ]},
  { key: "climate", name: "Climate", color: "#0E6E78", icon: "M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z", items: [
    { id: "depave", title: "Less paving, more soil", desc: "Paving taken out and planted, so rain soaks into the ground.", t: ALL },
    { id: "shade", title: "Shade sails", desc: "Light canopies over a place to sit.", t: [H] },
    { id: "water", title: "Water to cool down", desc: "A drinking fountain and a water play spot.", t: [H], tdesc: "A mobile water point and a tub of water plants." },
  ]},
  { key: "people", name: "People and play", color: "#8E3B76", icon: "M6 8a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M3 19c0-3 3-5 6-5s6 2 6 5 M14.5 9a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0 M16 14c3 0 5 1.5 5 4.5", items: [
    { id: "sit", title: "Places to sit", desc: "Wooden benches with a backrest, facing the life of the street.", t: ALL, tdesc: "Big wooden planters with a bench built in." },
    { id: "parklet", title: "Parklet", desc: "", tdesc: "Two parking spaces become a wooden deck to sit, open to the sidewalk.", t: ALL, only: "temporary" },
    { id: "play", title: "Something to play on", desc: "Logs, boulders, sand and water, a play hill or trampolines, behind a planter with a bench: each version tries another one.", t: ALL, tdesc: "Loose wooden play parts and a few chalk games, behind planters." },
    { id: "sports", title: "Sports in public space", desc: "Table tennis, 3x3 basketball, calisthenics, a climbing wall or boules: each version tries another one.", t: [R], tdesc: "A small court marked with chalk lines, with movable goals." },
  ]},
  { key: "move", name: "Getting around", color: "#1F5FA8", icon: "M5.5 17.5a3 3 0 1 0 0 .01 M18.5 17.5a3 3 0 1 0 0 .01 M5.5 17.5l4-8h6l3 8 M9.5 9.5L8 6H6 M15.5 9.5l-1.5-3.5h2.5", items: [
    { id: "bike", title: "Bike parking", desc: "Racks, so bikes leave the sidewalk.", t: ALL, tdesc: "Movable bike racks, nothing fixed to the ground." },
    { id: "stop", title: "A better bus or tram stop", desc: "A shelter with a green roof, a bench and some planting.", t: [H] },
    { id: "sharedbikes", title: "Shared bikes and cargo bikes", desc: "A station for shared bikes and spaces for cargo bikes.", t: ALL },
    { id: "loading", title: "A loading spot", desc: "A marked bay where vans can stop to deliver.", t: [H] },
  ]},
  { key: "safety", name: "Safety", color: "#B4521A", icon: "M12 3l7 3v6c0 4-3 7-7 9c-4-2-7-5-7-9V6z M9 12l2 2 4-4", items: [
    { id: "crossing", title: "A safe crossing", desc: "A clear crossing with no parked cars around it.", t: ALL },
    { id: "light", title: "Good lighting", desc: "Street lamps along the sidewalk, so it feels safe at night.", t: ALL, tdesc: "Festoon lights between lamp posts and trees." },
  ]},
  { key: "business", name: "Business", color: "#7A5A00", icon: "M4 9l1-4h14l1 4 M4 9h16v10H4z M10 19v-5h4v5", items: [
    { id: "shopsasis", title: "Same shops, fresher fronts", desc: "The shops stay, with small touches: awnings, plants by the door.", note: "Can’t be picked together with A mix of shops.", t: [H] },
    { id: "terraces", title: "Terraces", desc: "Café tables against the shop fronts.", t: [H], tdesc: "A wooden terrace deck in front of cafés." },
    { id: "stores", title: "A mix of shops", desc: "Empty fronts, blank walls and covered windows opened to the street.", note: "Can’t be picked together with Same shops, fresher fronts.", t: [H] },
    { id: "communityuse", title: "Community uses of space", desc: "An empty unit used by neighbours: a workshop, a library, a meeting room.", t: ALL },
  ]},
  { key: "art", name: "Art", color: "#5B4BA8", icon: "M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z", items: [
    { id: "mural", title: "Mural", desc: "A painted blank wall, made with the community.", t: [R] },
    { id: "sculptures", title: "A sculpture", desc: "A sculpture or art piece in the street.", t: [H] },
  ]},
];

export const ORDER: Record<StreetType, string[]> = {
  high: ["business", "people", "green", "move", "climate", "safety", "art"],
  residential: ["green", "people", "move", "safety", "climate", "art", "business"],
};

export const ITEM = Object.fromEntries(CATEGORIES.flatMap((c) => c.items.map((i) => [i.id, i])));

/** First fitting option of the first 4 categories, pre-selected. */
export function defaultPicks(type: StreetType) {
  return ORDER[type].slice(0, 4)
    .map((k) => CATEGORIES.find((c) => c.key === k)!.items.find((i) => i.t.includes(type))?.id)
    .filter(Boolean) as string[];
}

/** Options that are built into the street, so they are not offered in "Try it out" (Jess, 2 Dec). */
export const NOT_TEMPORARY = ["raingarden", "depave", "stop", "shopsasis", "sculpture"];

export type Mode = "permanent" | "temporary";
export const MODES: { id: Mode; title: string; desc: string }[] = [
  { id: "permanent", title: "Permanent", desc: "Built into the street: new paving, trees in the ground, kerbs moved." },
  { id: "temporary", title: "Temporary", desc: "Light and quick, back to normal in a day: planters, parklets, movable furniture. Nothing is dug or painted." },
];
/** How each answer looks in "Try it out". */
export const CARS_TEMP: Record<Cars, { desc: string; incl: string }> = {
  keep: { desc: "Planters and traffic posts take some parking spaces, between small groups of parked cars. Traffic stays as today.", incl: "Planters · traffic posts" },
  calm: { desc: "One side of the road becomes a space for people, behind a row of planters. Cars keep one slow lane.", incl: "Planters with benches · one lane" },
  carfree: { desc: "A play street: planters close the road, loose play parts and a few chalk games, furniture to sit and meet.", incl: "Closed with planters · loose play parts" },
};
export const visibleIn = (mode: Mode, id: string, cars: Cars) =>
  !(mode === "temporary" && NOT_TEMPORARY.includes(id)) && !(mode !== "temporary" && ITEM[id]?.only === "temporary") && !(cars === "carfree" && id === "crossing");

/** The render steps, as the server builds them (lib/plan.ts), named for the waiting screen. */
export function stepLabels(mode: Mode, cars: Cars, bikes: Bikes, picks: string[], other: string): string[] {
  const temp = mode === "temporary";
  const els = picks.filter((id) => visibleIn(mode, id, cars));
  const groups: string[][] = [];
  for (let i = 0; i < els.length; i += 3) groups.push(els.slice(i, i + 3));
  if (groups.length > 1 && groups[groups.length - 1].length === 1) groups[groups.length - 2].push(groups.pop()![0]);
  const labels = [`${CARS.find((c) => c.id === cars)!.title}${temp ? " (temporary)" : ""}`];
  if (!temp && cars === "keep" && (bikes === "painted" || bikes === "protected")) labels.push(bikes === "painted" ? "Painted bike lanes" : "Protected bike lane");
  const names = groups.map((g) => g.map((id) => ITEM[id]?.title ?? id).join(", "));
  if (other.trim()) { if (groups.length && groups[groups.length - 1].length < 3) names[names.length - 1] += ", your idea"; else names.push("Your idea"); }
  labels.push(...names);
  labels[labels.length - 1] += " · and a few people";
  return labels;
}
