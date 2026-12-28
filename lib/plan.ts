// Turns what the user chose into the list of render steps.
//
// Step 1 always renders the "How much space for people?" answer on the photo.
// The other choices follow in groups of up to 3, each on the previous result,
// with the original photo sent as reference (attention budget: max 4 changes
// per render). Rules: claude/MOBILITY_RENDER_RULES.md (Hidalgo project).

import { ELEMENTS as CALIBRATED, ENDING, scenarioPrompts, type Facts } from "./prompts.js";
import { EXTRA } from "./extra.js";
import { bikeLanes, carfreeNoPath } from "./bikes.js";
import { PLAY_ORDER_SKETCH } from "./sketches.js";
import { PLAY_CONTENT, PLAY_TEMP_CONTENT, SPORTS, SPORTS_TEMP } from "./variants.js";
import { PARKLET, TEMP_ELEMENTS, TEMPORARY_RULE, temporaryScenario } from "./temporary.js";

// Calibrated rules win over first drafts when both exist.
const ELEMENTS = { ...EXTRA, ...CALIBRATED, parklet: PARKLET } as Record<string, any>;

export type Cars = "keep" | "calm" | "carfree";
export type ElementId = string;
export type Bikes = "none" | "painted" | "protected" | "path" | "nopath";

export interface Choices {
  cars: Cars;
  /** Street at Eye Level: never reshape the street that exists (Jess, 28 Dec). */
  strict?: boolean;
  /** Street at Eye Level, "A bit more": the reading found cars take most of the street, so fewer stay parked. */
  fewerCars?: boolean;
  bikes?: Bikes;
  elements: ElementId[];
  other?: string; // "Something else you'd like to see?" free text
  variant?: number; // which play / sports idea this render shows
  mode?: "permanent" | "temporary"; // "Try it out" (lab only for now)
}

export interface Step {
  prompt: string;
  withReference: boolean; // true from step 2 on: the original photo goes along
  sketch?: string; // base64 PNG sent as IMAGE 3
}

export const ELEMENT_IDS = Object.keys(ELEMENTS);
const GROUP = 3;

const clean = (t: string) => t.replace(/[`<>{}]/g, "").replace(/\s+/g, " ").trim().slice(0, 240);

export function elementWording(facts: Facts, choices: Choices, id: ElementId): string {
  const el = choices.mode === "temporary" && id in TEMP_ELEMENTS ? (TEMP_ELEMENTS as any)[id] : ELEMENTS[id];
  // With bike lanes on "Same traffic", play never takes over a parking strip (that's where the bike track goes):
  // it uses the building-side version.
  const v = Math.abs(Math.floor(choices.variant ?? 0));
  const temp = choices.mode === "temporary";
  const pick = <T,>(list: T[]) => list[v % list.length];
  const src = id === "sports" ? pick(temp ? SPORTS_TEMP : SPORTS) : el;
  let text = id === "play" && choices.cars === "keep" && (choices.bikes === "painted" || choices.bikes === "protected")
    ? src.alone({ ...facts, parking: false })
    : choices.cars === "keep" ? src.alone(facts) : src.after(facts);
  // Play: same protected spot, a different thing to play on in each variant (Jess, 9 Dec).
  if (id === "play") text = temp
    ? text.split(PLAY_TEMP_CONTENT[0]).join(pick(PLAY_TEMP_CONTENT))
    : text.split(PLAY_CONTENT[0]).join(pick(PLAY_CONTENT));
  return text;
}

export function buildPlan(facts: Facts, choices: Choices): Step[] {
  const sc = scenarioPrompts(facts);
  const carfree = choices.bikes === "nopath" ? sc.intro + carfreeNoPath(sc.s3) : sc.carfree;
  const first = { keep: sc.keep, calm: sc.calm, carfree }[choices.cars];
  const temp = choices.mode === "temporary";
  const opening = temp ? `${sc.intro}\n\n${temporaryScenario(facts, choices.cars, sc.keepInfra)}${sc.keepClear}`
    // Street at Eye Level, "A bit more": the street keeps its layout; the first step only clears sidewalks (and parking, when cars take the street).
    : choices.strict && choices.cars === "keep" ? sc.intro + eyeLevelKeep(!!choices.fewerCars) + sc.keepInfra + sc.keepClear
    : first;
  const steps: Step[] = [{ prompt: opening + ENDING, withReference: false }];
  // Bike lanes only go with "Same traffic", as their own step right after it (not in the temporary version yet).
  if (!temp && choices.cars === "keep" && (choices.bikes === "painted" || choices.bikes === "protected")) {
    steps.push({ prompt: bikeLanes(facts, choices.bikes, sc.keepInfra, sc.keepClear) + ENDING, withReference: true });
  }

  // A car-free street needs no crossing (it is level and has no traffic).
  // Built options are not part of the temporary version (Jess, 2 Dec).
  const NOT_TEMPORARY = ["raingarden", "depave", "stop", "shopsasis", "sculpture"];
  const els = choices.elements.filter((e) => e in ELEMENTS && !(choices.cars === "carfree" && e === "crossing") && !(choices.mode === "temporary" && NOT_TEMPORARY.includes(e)));
  const other = choices.other ? clean(choices.other) : "";
  const groups: { ids: ElementId[]; other?: string }[] = [];
  for (let i = 0; i < els.length; i += GROUP) groups.push({ ids: els.slice(i, i + GROUP) });
  // A last group with a single option makes a weak step that tends to fall back to the original
  // photo (lab, 3 Dec: step 3 with only "A mix of shops" undid the whole play street). Fold it in.
  if (groups.length > 1 && groups[groups.length - 1].ids.length === 1) groups[groups.length - 2].ids.push(groups.pop()!.ids[0]);
  if (other) {
    const last = groups[groups.length - 1];
    if (last && last.ids.length < GROUP) last.other = other;
    else groups.push({ ids: [], other });
  }

  // "Same traffic" keeps the street as it is, so elements use their stand-alone
  // wording; Slow street and Car-free have widened sidewalks to place them on.
  const wording = (id: ElementId) => elementWording(facts, choices, id);

  // What the earlier steps made, named for this answer, so the model knows what it must not undo.
  const made = choices.mode === "temporary"
    ? (choices.cars === "carfree" ? "the closure across the road, the painted play surface on the former road, the planter modules, the furniture, and the street without cars" : choices.cars === "calm" ? "the one open lane, the painted space for people, the row of planter modules and traffic posts, and the furniture" : "the painted kerb extensions, the traffic posts and the planter modules")
    : (choices.cars === "carfree" ? "the warm level paving from facade to facade, the curving garden islands, the street without cars, the bike path and the tree gardens" : choices.cars === "calm" ? "the single brick lane, the parking on one side, the widened sidewalk with rain gardens and young trees, and the raised crossing" : "the parking groups, the crossings and rain-garden bump-outs, and the bike lanes if any");
  const keep = `everything already changed in IMAGE 1 stays exactly as it is — ${made} — and anything added in earlier rounds. Return IMAGE 1 with the new changes added; never go back to how the street looks in IMAGE 2. If your result looks like IMAGE 2, it is wrong.`;

  for (const g of groups) {
    const lines = g.ids.map((id, i) => `${i + 1}. ${wording(id)}`);
    if (g.other) lines.push(`${lines.length + 1}. The person also asked for: "${g.other}". Add it only if it fits the street and these rules; keep it small and realistic.`);
    const zones = g.ids.map((id) => `- ${(choices.mode === "temporary" && id in TEMP_ELEMENTS ? (TEMP_ELEMENTS as any)[id] : ELEMENTS[id]).zone}`).join("\n");
    const prompt = `You receive two images. IMAGE 1 is the street after earlier rounds of changes. IMAGE 2 is the original photo, for reference only: use it to check that the buildings, the street width and the existing trees are unchanged. Edit IMAGE 1 only.

KEEP: ${keep}

FIX FIRST: compare with IMAGE 2. If IMAGE 1 has a tree, planter, rain garden or bump-out in front of a garage door, gate or driveway that you can see in IMAGE 2, remove it and continue the paved sidewalk there, so the access is open again.

CHANGES TO MAKE:
${lines.join("\n")}

ZONES:
${zones}${zones ? "\n" : ""}- Everything else exactly as in IMAGE 1.${sc.keepInfra}${sc.keepClear}`;
    // Permanent play spot: a sketch of the order (road, planter with bench, play, sidewalk) goes along as IMAGE 3.
    const sketch = choices.mode !== "temporary" && g.ids.includes("play") ? PLAY_ORDER_SKETCH : undefined;
    const withSketch = sketch ? prompt.replace("You receive two images.", "You receive three images.").replace("Edit IMAGE 1 only.", "Edit IMAGE 1 only. IMAGE 3 is a simple diagram seen from above that shows ONLY the order of the play spot, from the buildings to the road: sidewalk, open edge, play area, bench on the play side of the planter, planter, road. Place the play spot in exactly that order. Never copy the diagram's colours, labels, style or viewpoint, and never draw the diagram itself.") : prompt;
    steps.push({ prompt: withSketch + ENDING, withReference: true, sketch });
  }
  // Original sidewalks (Jess, 30 Nov): name the paving the reading saw, and repeat the rule
  // among the last, strongest lines of every step.
  // Car-free (permanent) is the exception (Jess, 9 Dec: all grey looked dull): the whole street
  // gets new warm paving, so the "keep the sidewalk paving" rule is replaced by "keep the new paving".
  const paving = facts.sidewalk ? ` (${facts.sidewalk})` : "";
  const newPaving = choices.cars === "carfree" && choices.mode !== "temporary";
  if (newPaving) for (const st of steps) {
    st.prompt = st.prompt
      .replace(/EXISTING SIDEWALKS: [^\n]*/, "NEW PAVING: the whole street, from facade to facade, has the new warm herringbone paving with pale stone bands from the first change. Keep it exactly in every step; never go back to the old grey paving or kerbs.")
      .replace("CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:\n", "CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:\nThe street is one level surface of warm herringbone paving from facade to facade, with curving garden islands; keep it.\n");
  }
  else for (const st of steps) {
    st.prompt = st.prompt
      .replace("EXISTING SIDEWALKS: the sidewalks in the photo keep their exact paving:", `EXISTING SIDEWALKS: the sidewalks in the photo${paving} keep their exact paving:`)
      .replace("CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:\n", `CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:\nThe existing sidewalks keep their exact paving${paving}: same material, colour, pattern and joints as in the original photo. Do not re-pave them and do not add grass to their joints.\n`);
  }

  // Car-free means no car at all (Jess, 30 Nov): later steps copied cars back from the
  // original photo (IMAGE 2), so every step says it among the critical rules.
  if (choices.cars === "carfree") {
    for (const st of steps) {
      st.prompt = st.prompt.replace("CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:\n", "CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:\nCAR-FREE STREET: there is NO car, van, truck or motorbike anywhere in the image — not parked, not moving, not far down the street. Remove every vehicle you can see, however small. The cars in the original photo (IMAGE 2) must never come back.\n" + (temp ? "" : "NO ROAD SHAPE: the street must not look like a road for cars: no kerbs, no lane down the middle, no zebra crossings, no white road markings, and no planted strips, bollards or benches lining a channel down the centre. Trees, planting and benches stand in loose groups on the open paving.\n"));
    }
  }

  // "Try it out": every step keeps it temporary, so later steps don't build things in.
  if (temp) for (const st of steps) st.prompt = st.prompt.replace("CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:\n", `CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:\n${TEMPORARY_RULE}\n`);

  // People (Jess, 30 Nov): the LAST step brings the street to life with a few people.
  // Kept few, small and not close to the camera, because faces are where AI renders go wrong.
  const last = steps[steps.length - 1];
  const lanes = choices.cars === "keep" && (choices.bikes === "painted" || choices.bikes === "protected");
  const path = choices.cars === "carfree" && choices.bikes !== "nopath";
  last.prompt = last.prompt.replace(
    "DO NOT ADD: cars, vans, scooters, cyclists, new people, text,",
    `PEOPLE: add a few people using the street in an ordinary, calm way: 6 to 10 in total, in the mid-distance and further away, none close to the camera, mostly seen from the side or from behind, faces small and natural. For example: two people walking side by side, someone sitting on a bench or at a café table, a parent with a child, an older person with a shopping bag${lanes || path ? ", one or two cyclists on the bike lane or path, riding in its direction" : ""}. Everyday clothes, no posing, nobody looking at the camera, nobody on the car lane. People never cover the changes.

DO NOT ADD: cars, vans, scooters, crowds, text,`,
  );
  if (choices.strict) for (const st of steps) st.prompt = st.prompt.replace("CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:\n", `CRITICAL GEOMETRY RULES — NON-NEGOTIABLE:\n${SAME_PHOTO}\n${PEOPLE_FIRST}\n${KEEP_WHAT_EXISTS}\n`);
  return steps;
}

// Street at Eye Level, when parked cars take most of the street: the parking strip stays where it is,
// but far fewer cars stay in it.
export const FEWER_CARS = "FEWER PARKED CARS: parked cars take most of this street, so give clearly more of it back to people. Along each kerb, keep only about one parked car in three, as single cars or pairs, with long gaps between them. Remove the other parked cars; in their spaces, inside the parking strip, put planted bump-outs, benches facing the sidewalk and bike racks. The kerb line, the road and the sidewalks keep their exact width and position.";

// Street at Eye Level renders (Jess, 28 Dec, after tests on Via Circo, Milan): the camera must not move,
// and nothing goes on a sidewalk that has no room for it. These two come before every other rule.
export const SAME_PHOTO = "SAME PHOTO, SAME CAMERA: the result is the original photo with things added, never a new picture of the street. The camera position, height, direction, lens and zoom are exactly the same: the same framing and crop, the same horizon and vanishing point, the same angle of every building edge, window row, kerb and road line. Laid over the original, every building, window, door, kerb, pole and road marking must line up with it exactly. Do not straighten, widen, zoom, rotate or re-frame anything.";
export const PEOPLE_FIRST = "PEOPLE WALKING COME FIRST: every sidewalk keeps a clear, straight walking path at least 2 m wide, from end to end, with nothing on it. Before placing anything on a sidewalk, check its width in the photo: if what you add would leave less than 2 m free, do not put it there. On a narrow sidewalk, add nothing on the ground at all: no tree, planter, plant bed, bench, table or bike rack; green on a narrow sidewalk can only be climbing plants flat against the facade or window boxes. Put trees, planting and benches only in parking spaces or on sidewalks wide enough for them. If a change above does not fit under this rule, leave it out.";

// The first step of a Street at Eye Level image on "A bit more" (Jess, 28 Dec): the street tool's
// "keep" scenario regroups parking and adds crossings and bump-outs, and the model then redraws the
// whole street. Here the layout stays; the other ideas are added in the next steps.
export function eyeLevelKeep(fewerCars: boolean) {
  return `CHANGES TO MAKE:
1. The street keeps its exact layout: the road, its lanes and road markings, the kerbs, the sidewalks and their widths, the bike lanes and the parking strips stay exactly as they are. Do not add road markings, crossings, bollards or new kerbs.
2. Remove the motorbikes, scooters and mopeds parked on the sidewalks; the sidewalk under them stays as it is.
3. ${fewerCars ? FEWER_CARS : "The parked cars stay as they are."}

Nothing else changes in this step.`;
}

// Street at Eye Level renders: the photo is edited, never redrawn. The street keeps its shape;
// new things are only added on top of it.
export const KEEP_WHAT_EXISTS = "KEEP WHAT EXISTS: this is an edit of a real photo, not a new design of the street. The road, each sidewalk and each kerb keep exactly the width, position and line they have in the original photo: measure it, from facade to kerb on each side and from kerb to kerb. Never widen, narrow, straighten, shift or redraw the road or a sidewalk, and never move the buildings apart or closer together, unless a change above explicitly asks for it (such as a bump-out in a parking space). The buildings, their facades, ground floors and doors, the railings, poles, signs, street lamps, road markings and everything else already in the photo stay exactly where and how they are. New things are only added on top: on the existing sidewalks, against the facades, or in place of parking spaces. One thing is always taken away: motorbikes, scooters and mopeds parked on a sidewalk are removed, so the sidewalk is free to walk on; the sidewalk, its paving and its kerb under them stay exactly as they are.";
