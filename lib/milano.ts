// Milan city edition — render rules built on the Piazze Aperte look (Comune di Milano + AMAT).
// Sources: the photos in the EU Urban Mobility Observatory case study (Dec 2025):
// Dergano, Spoleto, Verga, Corridoni, the striped square, Piazza Dergano "definitiva".
// Reasons and the photo behind each rule: claude/MILAN_RENDER_RULES.md in the Hidalgo project.
//
// Differences from the general street tool (lib/temporary.ts):
// - Temporary DOES paint the asphalt, boldly, kerb to kerb: in Milan the paint is the intervention
//   (Jess, 15 Dec: "a pintura das ruas é muito forte lá"). The general tool's no-paint rule does not apply here.
// - The kit is Milan's: big round coloured planters with small trees, concrete ping-pong tables,
//   wooden benches and picnic tables, steel bike racks.
// - Permanent follows Piazza Dergano: level pale stone paving, planting in the ground, black bollards.

import { SYSTEM as BASE_SYSTEM } from "./prompts.js";

// Same rule as Transform Your School Street (solta repo, api/generate.ts): a Street View or Maps
// screenshot loses its interface and the Google logo, filled with the scene behind it.
export const NO_UI = "If the photo is a Street View or Maps screenshot, remove every piece of screen interface: search bar, place card, mini-map, arrows, buttons, the Google logo, copyright text and white boxes, filling those areas with the scene behind them.";
export const SYSTEM = `${BASE_SYSTEM}\n${NO_UI}`;

export type Kind = "school" | "reg" | "comm";
export type Mode = "temp" | "perm";
export type Paint = "dots" | "fields" | "stripes";

export interface MiFacts {
  parking: "none" | "parallel" | "angled";
  parkSide: "both" | "left" | "right";
  treeSide: "both" | "left" | "right" | "none";
  roadWidth: "narrow" | "wide";
  tram: boolean;
  sidewalk: string;
  desc: string;
  school: "left" | "right" | "ahead" | "none";
  shops: boolean;
}

export interface MiChoices { kind: Kind; mode: Mode; paint: Paint; transit: boolean }
export interface MiStep { prompt: string; withReference: boolean }

const clean = (t: string, n = 300) => String(t ?? "").replace(/[`<>{}"]/g, "").replace(/\s+/g, " ").trim().slice(0, n);

export function parseMiFacts(f: any): MiFacts {
  const pick = <T extends string>(v: any, list: T[], d: T): T => (list.includes(v) ? v : d);
  return {
    parking: pick(f?.parking, ["none", "parallel", "angled"], "none"),
    parkSide: pick(f?.parkSide, ["both", "left", "right"], "both"),
    treeSide: pick(f?.treeSide, ["both", "left", "right", "none"], "none"),
    roadWidth: pick(f?.roadWidth, ["narrow", "wide"], "narrow"),
    tram: !!f?.tram,
    sidewalk: clean(f?.sidewalk, 80),
    desc: clean(f?.desc, 300),
    school: pick(f?.school, ["left", "right", "ahead", "none"], "none"),
    shops: !!f?.shops,
  };
}

export function parseMiChoices(c: any): MiChoices {
  return {
    kind: ["school", "reg", "comm"].includes(c?.kind) ? c.kind : "school",
    mode: c?.mode === "perm" ? "perm" : "temp",
    paint: ["dots", "fields", "stripes"].includes(c?.paint) ? c.paint : "dots",
    transit: !!c?.transit,
  };
}

// ── Paint (temporary). Seen in the Piazze Aperte photos. Flat matte road paint, crisp edges.
export const PAINT: Record<Paint, string> = {
  // Piazza Dergano (temporary), the first Piazze Aperte photo: big yellow and white dots on the dark asphalt.
  dots: "large polka dots, each 0.8 to 1.5 m wide, in sunflower yellow and white, with a few in turquoise, scattered evenly over the whole surface; the dark grey asphalt still shows between the dots, about half of the ground",
  // Via Spoleto / Via Verga / Via Corridoni: big flat colour fields with soft curves.
  fields: "big flat colour fields with soft curved and straight edges, like a giant abstract map, in turquoise, cobalt blue, sunflower yellow and coral red, covering the whole surface edge to edge, with a few white circles about 1 m wide inside the fields",
  // The striped square in the article: a black and white maze of bands.
  stripes: "bold black-and-white geometric bands, each about 40 cm wide, forming concentric squares, zigzags and chevrons like a giant maze, covering the whole surface edge to edge",
};

const PAINT_LOOK = "The paint is fresh, flat, matte road paint, applied directly on the existing asphalt with crisp edges, as in Milan's Piazze Aperte. Manhole covers stay visible. The sidewalks are NOT painted: their paving stays exactly as it is.";

// ── Milan's temporary kit.
const POT = "large round planters about 1.2 m wide and 80 cm high, painted in a solid colour (coral red, cobalt blue or turquoise), each planted with one small tree and low shrubs";
const PINGPONG = "an outdoor table-tennis table made of grey concrete with a green top and a fixed concrete net, standing on its own concrete foot, oriented along the street, with at least 2 m free all around it";
const SEATS = "wooden benches (natural slatted wood on a dark metal frame) and wooden picnic tables, in loose groups around the round planters, each bench facing into the space, never towards traffic";
const RACKS = "a short row of 5 steel bike racks (simple inverted-U hoops, galvanised grey) fixed in a line, empty";
const POSTS = "flexible plastic traffic posts (white with red reflective bands) about 1 m apart";

export const TEMP_RULE = "TEMPORARY, NOT BUILT (Milan tactical urbanism): everything new rests on the existing street: paint on the asphalt, planters, furniture and posts. No kerb is moved, removed or rebuilt; the sidewalks and their paving stay exactly as in the original photo; nothing is dug; trees stand in planters, never in the ground. The camera position and perspective stay exactly the same.";

export const PERM_RULE = "PERMANENT, BUILT (like Milan's Piazza Dergano, made permanent): the street is rebuilt as one level surface of pale grey stone paving. No paint on the ground. Trees and planting are in the ground. The camera position and perspective stay exactly the same.";

const STONE = "large rectangular slabs of pale grey granite (Milan's typical light stone), laid in straight rows, matte and even, with a slightly darker grey stone band at the edges";
const BEDS = "planted beds in the ground, irregular rounded shapes about 3 to 6 m long, with a few young trees, grasses and low shrubs, edged with low dark timber posts about 30 cm high";
const BOLLARDS = "short round black cast-iron bollards about 70 cm high, about 1.5 m apart";

function sides(o: MiFacts) {
  // Where traffic stays, if any: the parking side if there is one; else the side with trees; else LEFT.
  const L = o.parking !== "none" && o.parkSide !== "both" ? o.parkSide.toUpperCase() : o.treeSide === "right" ? "RIGHT" : "LEFT";
  return { L, W: L === "LEFT" ? "RIGHT" : "LEFT" };
}

const intro = (o: MiFacts) => (o.desc || "This is a street in Milan.") + (o.tram ? " A tram or bus line runs along it." : "") + "\n\n";

/** Partial (traffic or tram stays) vs whole street. */
export const isPartial = (o: MiFacts, c: MiChoices) => o.tram || c.transit || o.roadWidth === "wide";

function stepOne(o: MiFacts, c: MiChoices): string {
  const { L, W } = sides(o);
  const partial = isPartial(o, c);
  const keepTram = o.tram || c.transit ? "\n- The tram tracks, overhead wires, poles and stops stay EXACTLY as they are, unpainted, and nothing is placed on them or within 1 m of them." : "";
  const schoolGate = o.school === "none" ? "" : ` The school entrance (${o.school === "ahead" ? "ahead" : `on the ${o.school.toUpperCase()}`}) stays fully open, with nothing in front of its gate for 4 m.`;
  const games = c.kind === "school" ? " Inside the pattern, a few children's games in white paint: one hopscotch, a long wavy line to run along, and a spiral." : "";

  if (c.mode === "temp") {
    if (!partial) return intro(o) + `CHANGES TO MAKE:
1. Piazza aperta, tried out first: remove every car, parked and moving, along the whole visible stretch, including far down the street. The kerbs and sidewalks stay exactly as they are.
2. Ground paint: the whole former road, from kerb to kerb, is painted with ${PAINT[c.paint]}.${games} ${PAINT_LOOK}
3. In the foreground, across the whole road, the closure: a row of ${POT}, about 1.5 m apart, with one gap of about 3.5 m in the middle closed only by ${POSTS.replace("about 1 m apart", "")}, so emergency vehicles can pass.${schoolGate}

ZONES:
- FOREGROUND: the closure across the road.
- CENTRE: the painted former road, open and empty for now (furniture comes in the next step).
- LEFT and RIGHT: the sidewalks unchanged.
- FAR END: no cars; the paint continues into the distance.${keepTram}`;
    return intro(o) + `CHANGES TO MAKE:
1. Piazza aperta on one side, tried out first: ${o.tram || c.transit ? "the tram or bus keeps its tracks and lane in the middle" : "the cars keep one lane in each direction"}, next to the ${L} side, in plain grey asphalt with their markings.
2. The ${W} side is closed to cars: remove EVERY parked car on the ${W} side, along the whole visible stretch. All the asphalt between the kept lane and the ${W} kerb is painted with ${PAINT[c.paint]}.${games} ${PAINT_LOOK} The kept lane is NOT painted.
3. Along the whole edge between the painted area and the kept lane, a protective line of ${POT}, about 3 m apart, with ${POSTS} between them.${schoolGate}

ZONES:
- ${L}: the kept lane${o.tram || c.transit ? " and the tram tracks" : ""}, plain grey asphalt.
- ${W}: the painted piazza on the former road, behind the planters and posts; the ${W} sidewalk unchanged behind it.${keepTram}`;
  }

  // Permanent
  if (!partial) return intro(o) + `CHANGES TO MAKE:
1. Built piazza: remove every car, parked and moving, along the whole visible stretch. The road and the sidewalks become ONE level surface of ${STONE}, from building to building: no kerbs, no step, no road markings.
2. Planting in the ground: 3 or 4 ${BEDS}, in loose groups on the stone, never in a line down the middle. Every existing tree stays in its exact place, now in a planted bed of its own.
3. Where a cross street meets the piazza, a line of ${BOLLARDS} closes it to cars, with one removable bollard for emergency vehicles.${schoolGate}

ZONES:
- FOREGROUND: the open stone piazza and the bollards.
- CENTRE: stone paving with the planted beds in loose groups; nothing that looks like a road.
- FAR END: no cars; the stone continues into the distance.${keepTram}`;
  return intro(o) + `CHANGES TO MAKE:
1. Built piazza on one side: ${o.tram || c.transit ? "the tram or bus keeps its tracks and lane in the middle" : "the cars keep one lane in each direction"}, next to the ${L} side, in grey asphalt.
2. On the ${W} side, remove every parked car along the whole visible stretch. All the space between the kept lane and the ${W} buildings becomes one level surface of ${STONE}, raised to sidewalk height, with a new granite kerb along the lane.
3. On this new stone area: ${BEDS}, along the edge of the lane, with gaps to walk through, and a line of ${BOLLARDS} in the gaps. Behind them, open stone paving up to the buildings.${schoolGate}

ZONES:
- ${L}: the kept lane, grey asphalt.
- ${W}: the new stone piazza with planted beds and bollards along the lane; open space up to the buildings.${keepTram}`;
}

function stepTwo(o: MiFacts, c: MiChoices): string {
  const partial = isPartial(o, c);
  const where = partial ? "on the new piazza area, away from the kept lane" : "on the piazza";
  const table = c.mode === "temp" ? PINGPONG : PINGPONG.replace("standing on its own concrete foot", "set on the stone paving");
  const seats = c.mode === "temp" ? `${SEATS}, with 2 more of the ${POT}` : SEATS.replace("around the round planters", "next to the planted beds").replace("natural slatted wood on a dark metal frame", "natural slatted wood on pale concrete bases");
  const lines = [
    `Ping-pong: ${where}, ${partial ? "one" : "two"} ${table.replace("an outdoor", "outdoor")}. Milan always has them.`,
    `Places to sit: ${where}, ${seats}.`,
    c.kind === "comm"
      ? `Dehors: in front of each café or shop, 3 or 4 café tables with chairs and one large plain umbrella without text, against its own shop front, leaving 1.8 m free along the facades.`
      : c.kind === "school"
      ? `By the school: near the school entrance (not in front of the gate), ${RACKS.replace("5 steel bike racks", "6 steel bike and scooter racks")}, and one wooden bench for parents.`
      : `Bike parking: near the edge, ${RACKS}.`,
  ];
  return `You receive two images. IMAGE 1 is the street after the first change. IMAGE 2 is the original photo, for reference only: use it to check that the buildings, the street width and the existing trees are unchanged. Edit IMAGE 1 only.

KEEP: everything already changed in IMAGE 1 stays exactly as it is — ${c.mode === "temp" ? "the painted ground with its exact pattern and colours, the round planters, the traffic posts" : "the stone paving, the planted beds, the bollards"} and the street without cars. Return IMAGE 1 with the new things added; never go back to how the street looks in IMAGE 2.

CHANGES TO MAKE:
${lines.map((l, i) => `${i + 1}. ${l}`).join("\n")}

ZONES:
- The new things stand in loose groups with free space between them, never in a line down the middle and never blocking a door, a gate or a crossing.
- Everything else exactly as in IMAGE 1.`;
}

const PEOPLE = `PEOPLE: add a few people using the space in an ordinary, calm way: 8 to 12 in total, in the mid-distance and further away, none close to the camera, mostly seen from the side or from behind, faces small and natural. For example: two children playing ping-pong, a parent with a child, someone sitting on a bench, an older person walking, a few children playing on the painted games. Everyday clothes, nobody looking at the camera. People never cover the changes.`;

function ending(o: MiFacts, c: MiChoices, last: boolean) {
  const sidewalk = o.sidewalk ? ` (${o.sidewalk})` : "";
  return `

${last ? PEOPLE + "\n\nDO NOT ADD" : "DO NOT ADD"}: cars, vans, scooters, ${last ? "crowds" : "people"}, text, logos, signs with words, fences, walls, new buildings, murals on facades.

CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:
${c.mode === "temp" ? TEMP_RULE : PERM_RULE}
${c.mode === "temp" ? `The existing sidewalks keep their exact paving${sidewalk}: same material, colour, pattern and joints. Only the asphalt of the road is painted.` : "The whole street is the new pale grey stone paving from building to building; never go back to asphalt or old kerbs where the piazza is."}
${!isPartial(o, c) ? "CAR-FREE: there is NO car, van, truck or motorbike anywhere in the image, not even far down the street. The cars in the original photo must never come back.\n" : ""}Street width must stay EXACTLY the same as the original photo.
Building positions, heights and facades must not change; shop fronts, doors and windows stay identical.
The existing trees stay exactly where they are, with the same size and shape.
Perspective and camera angle must stay identical.
${NO_UI} No Google logo or watermark anywhere in the result.
Photorealistic, same light, shadows and weather as the original photo.`;
}

export function milanPlan(f: MiFacts, c: MiChoices): MiStep[] {
  return [
    { prompt: stepOne(f, c) + ending(f, c, false), withReference: false },
    { prompt: stepTwo(f, c) + ending(f, c, true), withReference: true },
  ];
}

/** One edit asked in words ("Edit the image with AI"), on the current image. */
export function milanEdit(f: MiFacts, c: MiChoices, request: string): MiStep {
  const ask = clean(request, 400);
  return {
    withReference: true,
    prompt: `You receive two images. IMAGE 1 is the proposal for this street. IMAGE 2 is the original photo, for reference only. Edit IMAGE 1 only.

KEEP: everything in IMAGE 1 stays exactly as it is, except what the request below changes.

CHANGE REQUESTED BY THE CITY: "${ask}"
Make this change in a realistic way that fits a ${c.mode === "temp" ? "temporary Piazze Aperte intervention (paint, planters, movable furniture)" : "permanent built piazza (stone paving, planting in the ground)"}. If the request asks for something unsafe or impossible here, make the closest safe version.

DO NOT ADD: cars, text, logos, signs with words, new buildings.

CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:
${c.mode === "temp" ? TEMP_RULE : PERM_RULE}
Street width, buildings, facades, existing trees, perspective and camera angle stay identical to IMAGE 2.
${NO_UI} No Google logo or watermark anywhere in the result.
Photorealistic, same light, shadows and weather as the original photo.`,
  };
}

// Reading of the photo for Milan: the general reading plus the school entrance and shops.
export const READ_PROMPT = `You look at one photo of a street, taken from the sidewalk or the road looking along it.
Describe only what you can see. Answer in JSON with these fields:
- isStreet: true if this is a photo of a street outdoors, false otherwise.
- parking: "none" if no cars are parked along the street, "parallel" if cars park lengthwise along the kerb, "angled" if they park at an angle or perpendicular.
- parkSide: if cars are parked, on which side: "both", "left" or "right" (as seen in the photo); "both" if none.
- treeSide: where trees stand along the street: "both", "left", "right" or "none".
- roadWidth: "wide" if the roadway kerb to kerb clearly has two or more car lanes plus parking, or is more than about 10 m; otherwise "narrow".
- tram: true if tram tracks, overhead tram wires or a bus lane run along the street.
- school: where a school building, school gate or schoolyard fence is visible: "left", "right", "ahead" or "none".
- shops: true if there are shops, cafés or businesses on the ground floors.
- sidewalk: the material and colour of the existing sidewalk paving, in at most 8 words.
- desc: one plain sentence describing the street (buildings, lanes, sidewalks, parking, trees), at most 30 words, no opinions.`;

export const READ_SCHEMA = {
  type: "OBJECT",
  properties: {
    isStreet: { type: "BOOLEAN" },
    parking: { type: "STRING", enum: ["none", "parallel", "angled"] },
    parkSide: { type: "STRING", enum: ["both", "left", "right"] },
    treeSide: { type: "STRING", enum: ["both", "left", "right", "none"] },
    roadWidth: { type: "STRING", enum: ["narrow", "wide"] },
    tram: { type: "BOOLEAN" },
    school: { type: "STRING", enum: ["left", "right", "ahead", "none"] },
    shops: { type: "BOOLEAN" },
    sidewalk: { type: "STRING" },
    desc: { type: "STRING" },
  },
  required: ["isStreet", "parking", "parkSide", "treeSide", "roadWidth", "tram", "school", "shops", "sidewalk", "desc"],
};
