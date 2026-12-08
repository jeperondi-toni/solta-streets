// "Try it out" — the temporary version of each answer to "How much space for people?".
// Nothing is dug or rebuilt: kerbs, paving and drainage stay; everything rests on top
// (paint on the asphalt, wooden planter modules, flexible bollards, movable furniture).
// Draft, 1 Dec 2026. Paint rules reuse what worked in Transform Your School Street
// (ground-paint: ~40–50% coverage in patches, grey asphalt visible between, no natural textures).
/* eslint-disable */
// @ts-nocheck

// Jess, 3 Dec: "gosto dessas soluções" — big slatted-wood planters with trees and a bench built in, preferred over loose benches.
const MODULE = "large wooden planter modules (horizontal natural slatted wood, about 3 m long, 1.5 m wide and 60 cm high, each densely planted with one or two small multi-stem trees and lush grasses and flowering perennials spilling over the edge, with a wooden bench built along one long side, facing away from any traffic)";
const PAINT = "flat matte paint on the asphalt in a calm, hand-made pattern of large simple shapes (circles, wide stripes, dots) in terracotta, ochre, sage green and soft blue, covering roughly half of the area with the grey asphalt clearly visible between the shapes, slightly worn like real street paint — not glossy, not cartoon-like, no grass, gravel or stones";

export const TEMPORARY_RULE = "TEMPORARY, NOT BUILT: everything new rests on top of the existing street and could be taken away in a day. No kerb is moved, removed or rebuilt; no paving is replaced; nothing is dug; no tree is planted in the ground (trees stand in large wooden planters). The sidewalks, their paving and kerbs stay exactly as in the original photo in every step: the kerb line stays where it is, no new raised sidewalk or platform is drawn on the road, and painted areas lie flat on the road at road level. The camera position and perspective stay exactly the same. New things are paint on the asphalt, wooden planter modules, flexible plastic traffic posts (white with red reflective bands, on small black rubber bases bolted to the asphalt), wooden platforms and movable furniture.";

export function temporaryScenario(o, cars, keepInfra) {
  const L = o.parking && (o.parkSide === "left" || o.parkSide === "right") ? o.parkSide.toUpperCase() : o.treeSide === "right" ? "RIGHT" : "LEFT";
  const W = L === "LEFT" ? "RIGHT" : "LEFT";
  if (cars === "keep") return o.parking
    ? `CHANGES TO MAKE:
1. Traffic stays as it is: keep the traffic lanes and their markings.
2. Painted kerb extensions: along BOTH kerbs, keep the parked cars only in short groups of 2 or 3. Between groups, the parking space becomes a painted kerb extension on the asphalt, about 5 m long and as deep as the parking strip: ${PAINT}. Along its edge with the traffic lane, a row of flexible plastic traffic posts (white with red reflective bands, on small black rubber bases bolted to the asphalt) about 1 m apart. On each extension, 2 ${MODULE}.
3. The kerbs, the sidewalks and their paving stay exactly as they are.

ZONES:
- CENTRE: the traffic lanes, unchanged.
- LEFT and RIGHT, in the parking strips: groups of 2 or 3 parked cars, then a painted extension with bollards and planter modules, repeating down the street, smaller with perspective.
- Sidewalks and buildings unchanged.${keepInfra}`
    : `CHANGES TO MAKE:
1. Traffic stays as it is: keep the traffic lanes and their markings.
2. Along the kerb edge of both sidewalks, a row of ${MODULE}, about 8 m apart, only where at least 1.5 m of sidewalk stays clear for walking.
3. In the foreground, at the crossing point, the corners of the road get a painted kerb extension on the asphalt about 1.5 m deep: ${PAINT}, edged on the lane side by flexible plastic traffic posts (white with red reflective bands, on small black rubber bases bolted to the asphalt).

ZONES:
- CENTRE: the traffic lanes, unchanged except the painted corners in the foreground.
- LEFT and RIGHT: the planter modules along the kerb edge; walking path open.${keepInfra}`;

  if (cars === "calm") return `CHANGES TO MAKE:
1. Slow street, tried out with paint and planters: the cars keep ONE lane, about 3 m wide, next to the ${L} side, in plain grey asphalt. Remove the old white lane markings. The kerbs stay exactly where they are.
2. The ${W} side is closed to parking: remove EVERY parked car on the ${W} side, along the whole visible stretch. All the asphalt between the lane and the ${W} kerb becomes a painted space for people: ${PAINT}.
3. Along the whole edge between this painted space and the lane, a protective row of ${MODULE}, with gaps of about 1.5 m between them so people can walk through, and a flexible plastic traffic post (white with red reflective bands, on a small rubber base) in each gap. A few movable chairs and two small tables stand on the painted space, away from the lane.
4. ${o.parking ? `The ${L} side keeps its parking as it is today.` : `The ${L} side keeps its kerb as it is.`} A painted band across the lane in the foreground marks the start of the slow street. The lane itself stays completely open and continuous for its whole length: nothing stands on it, nothing blocks it, nothing narrows it.

ZONES:
- ${L}: the one-lane street in grey asphalt${o.parking ? " with the parked cars along the kerb" : ""}.
- ${W}: the painted space on the former road, behind a row of planter modules and bollards; the ${W} sidewalk unchanged behind it.
- FOREGROUND: the painted band across the open lane.${keepInfra}`;

  return `CHANGES TO MAKE:
1. Play street, tried out for a summer: remove every car, parked and moving, along the whole visible stretch, including far down the street. The kerbs and sidewalks stay exactly as they are.
2. In the foreground, across the whole road, a closure: a row of large ${MODULE} and two movable wooden barriers, leaving one gap of about 3.5 m in the middle with a removable bollard, for emergencies and deliveries.${o.tram ? " The tram tracks stay clear: the closure stops on both sides of the tracks." : ""}
3. The former road becomes a play street: a few small games drawn in pale, washable chalk paint (one hopscotch, a small spiral, a few stepping dots), thin and faded, covering only a small part of the ground, so the grey asphalt clearly dominates; it would wash off in a few rains. Not bright, not bold, no large coloured areas.${o.tram ? " Nothing on or between the tram tracks." : ""}
4. On the former road, in loose groups (never in a line down the middle): 4 more planter modules, a few movable chairs, two small tables and one low wooden platform to sit and play on.

ZONES:
- FOREGROUND: the closure across the road.
- CENTRE: the former road with a few faint chalk games and loose groups of planters and furniture; nothing that looks like a lane.
- LEFT and RIGHT: the sidewalks unchanged.
- FAR END OF THE STREET: no cars; the plain road continues into the distance.${keepInfra}`;
}

// Jess, 2 Dec (lab): the model put the planter on the sidewalk side. The order is spelled out.
const EDGE = "It works like a balcony of the sidewalk. Its long side that touches the kerb is COMPLETELY OPEN: no planter, no rail, no bench, no step there, people walk straight from the sidewalk onto the deck. Its long side that faces the traffic is closed by a solid wooden planter wall about 1 m high with grasses and flowers, with a bench built onto the deck side of that wall so people sit facing the sidewalk, with their backs to the cars. The two short ends have a low planter. Seen from the road: cars, then the planter wall, then the deck, then the sidewalk, then the buildings.";

export const PARKLET = {
  name: "Parklet", cat: "People and play",
  zone: "PARKING STRIP, mid-distance: one wooden parklet in two parking spaces.",
  alone: (o) => o.parking
    ? `Parklet: in the mid-distance, two parking spaces become a parklet: a wooden deck at sidewalk height, about 10 m long and as deep as the parking strip, resting on the asphalt. ${EDGE} On the deck, two small tables with chairs. Remove the two cars in those spaces only. At least 5 m from any crossing; not in front of a door, shop entrance or garage.`
    : `Parklet: there is no parking strip for a parklet here, so add nothing.`,
  after: () => `Parklet: in the mid-distance, a wooden deck about 10 m long resting on the former road, right next to the sidewalk. ${EDGE} Two small tables with chairs on the deck. At least 5 m from any crossing.`,
};

// Temporary versions of options that are built in the permanent version (Jess, 2 Dec).
const PLAY_KIT = "a temporary play spot on the asphalt: loose play parts (a few wooden crates, large soft-edged wooden blocks, one wooden storage chest), plus a few small games drawn in pale, washable chalk paint (one hopscotch, a small spiral, a few stepping dots), thin and faded, covering only a small part of the ground, so the grey asphalt clearly dominates; it would wash off in a few rains. Not bright, not bold, no large coloured areas. Nothing fixed, nothing above 1 m, no grass, gravel, bark or stones";

export const TEMP_ELEMENTS = {
  // Jess, 3 Dec: seating is built into big planters, not loose benches.
  sit: {
    name: "Places to sit", cat: "People and play",
    zone: "KERB EDGE or space for people: big planters with a built-in bench.",
    alone: () => `Places to sit: 3 ${MODULE}, about 15 m apart along the kerb edge of the sidewalks or in the parking strip, each bench facing the sidewalk and the shops with its back to the road. Keep the clear walking path. No loose or separate benches.`,
    after: () => `Places to sit: 4 ${MODULE}, in loose groups on the space for people, each bench facing the play area, the sidewalk or the shops, never the traffic. Keep the clear walking path. No loose or separate benches.`,
  },
  // Jess, 2 Dec: the play spot of the built version is too fixed; this one is loose parts with faint washable chalk games (Jess, 8 Dec: bold paint looked permanent).
  play: {
    name: "Something to play on", cat: "People and play",
    zone: "PARKING STRIP or space for people, mid-distance: loose play parts and faint chalk games behind planters.",
    alone: (o) => o.parking
      ? `Something to play on: in the mid-distance, on the side without a bike lane, two parking spaces (about 10 m) become ${PLAY_KIT}. Remove the two cars in those spaces only. Along the side facing the cars and both short ends, a row of wooden planter modules with grasses and flowers, about 50 cm high, with a flexible plastic traffic post (white with red reflective bands, on a small rubber base) in each gap. Order from the road to the buildings: traffic lane, planters, play area, sidewalk, buildings. The side facing the sidewalk stays fully open. Not in front of a door, shop entrance or garage; at least 5 m from any crossing.`
      : `Something to play on: there is no safe asphalt space for play next to the sidewalk here, so add nothing.`,
    after: () => `Something to play on: on the space for people, in the mid-distance, away from any lane, ${PLAY_KIT}. Where it is closer than 3 m to a lane, a row of wooden planter modules stands between them. Never next to a bike path.`,
  },
  terraces: {
    name: "Terraces", cat: "Business",
    zone: "IN FRONT OF CAFÉS AND SHOPS: wooden terrace decks.",
    alone: (o) => o.parking
      ? `Terraces: in front of each café or shop, the parking space in front of it becomes a bold wooden terrace deck at sidewalk height, joined directly to the sidewalk, with 3–4 café tables and chairs and a large umbrella without text. Along the side facing the cars and both ends, wooden planters with flowers about 1 m high; the sidewalk side stays fully open. Remove only the cars in those spaces. The sidewalk keeps 1.8 m clear for walking. None where there are no cafés or shops.`
      : `Terraces: in front of each café or shop, 2–3 café tables and chairs on the sidewalk against its own shop front, with a large umbrella without text, keeping 1.8 m clear. None where there are no cafés or shops.`,
    after: () => `Terraces: in front of each café or shop, a bold wooden terrace deck on the former road, joined directly to the sidewalk, with 3–4 café tables and chairs, a large umbrella without text and wooden planters with flowers on the side away from the sidewalk. None where there are no cafés or shops.`,
  },
  bike: {
    name: "Bike parking", cat: "Getting around",
    zone: "PARKING STRIP or space for people, mid-distance: movable bike racks.",
    alone: (o) => o.parking
      ? `Bike parking: in the mid-distance, one parking space becomes movable bike parking: a freestanding steel bike rack on a flat base for 8 bikes, resting on the asphalt, not fixed into the ground, with a wooden planter at each end facing the cars. No bikes in it. At least 5 m from any crossing.`
      : `Bike parking: in the mid-distance, on the kerb side of the sidewalk, a freestanding steel bike rack on a flat base for 6 bikes, not fixed into the ground, parallel to the kerb, only where 1.5 m stays clear. No bikes in it. At least 5 m from any crossing.`,
    after: () => `Bike parking: in the mid-distance, on the space for people, a freestanding steel bike rack on a flat base for 8 bikes, resting on the surface, not fixed into the ground. No bikes in it. At least 5 m from any crossing.`,
  },
  water: {
    name: "Water to cool down", cat: "Climate",
    zone: "WIDEST SPOT, away from the road: a mobile water point.",
    alone: () => `Water to cool down: on the widest part of the sidewalk, away from the road, a mobile water point: a dark green metal drinking-water stand about 1 m high on a small base, connected by a hose to the nearest building, with a low wooden tub of water plants beside it. Nothing set into the ground.`,
    after: () => `Water to cool down: on the space for people, away from any lane, a mobile water point: a dark green metal drinking-water stand about 1 m high on a small base, and a low wooden tub of water plants beside it. Nothing set into the ground.`,
  },
  sports: {
    name: "Sports in public space", cat: "People and play",
    zone: "SPACE FOR PEOPLE: a court marked with thin chalk lines.",
    alone: () => `Sports in public space: on the widest part of the sidewalk, along the building side, a mini court for ball games marked only with thin white washable chalk lines (no coloured fill), about 4 by 8 m, with one movable mini goal. Never next to the road.`,
    after: () => `Sports in public space: on the painted space for people, away from any lane, a mini court for ball games marked only with thin white washable chalk lines on the asphalt (no coloured fill), about 6 by 12 m, with two movable mini goals.`,
  },
  light: {
    name: "Good lighting", cat: "Safety",
    zone: "OVERHEAD, mid-distance: festoon lights.",
    alone: () => `Good lighting: festoon lights (strings of small round bulbs) hung in gentle loops between the existing lamp posts and trees along both sidewalks, about 4–5 m above the ground, shown switched off by day. Nothing fixed to the facades; existing street lights kept.`,
    after: () => `Good lighting: festoon lights (strings of small round bulbs) hung in gentle loops between the existing lamp posts and trees over the space for people, about 4–5 m above the ground, shown switched off by day. Nothing fixed to the facades.`,
  },
};
