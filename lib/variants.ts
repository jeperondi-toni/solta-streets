// More than one result for play and sports (Jess, 9 Dec: "only ping-pong tables is not enough").
// Each render picks one variant from choices.variant, so a new version can show another idea.
// Sources for the range: urban sports collections (3x3 basketball, calisthenics, street football),
// public bouldering walls, play-street and natural-play practice. Draft: to be tested in the lab.
/* eslint-disable */
// @ts-nocheck

const LOGS = "low wooden logs, stepping stumps of different heights and a low balancing beam on a soft sand-coloured bark surface, nothing taller than 1 m";

/** Permanent play: what goes inside the protected play spot (the planter-with-bench edge stays the same). */
export const PLAY_CONTENT = [
  LOGS,
  "a few low natural climbing boulders and a low rope net stretched between four timber posts, on a soft sand-coloured bark surface, nothing taller than 1.2 m",
  "a sandpit with a wide wooden edge to sit on, and a small hand pump feeding a shallow stone water channel that runs into the sand",
  "a low, rounded play hill covered in soft green rubber, with a short wide slide and a few climbing holds on its side, nothing taller than 1.2 m",
  "three round trampolines set flush into a soft rubber surface, with a few stepping stumps between them",
];
export const PLAY_NAMES = ["logs and stumps", "boulders and a rope net", "sand and water", "a play hill with a slide", "in-ground trampolines"];

/** Temporary play: loose parts that can be gone in a day (faint washable chalk games stay in each). */
export const PLAY_TEMP_CONTENT = [
  "loose play parts (a few wooden crates, large soft-edged wooden blocks, one wooden storage chest)",
  "a big wooden sandbox standing on the asphalt with buckets and spades, and a few wooden crates around it",
  "a balance course of wooden planks resting on low wooden trestles and crates, nothing above 50 cm",
  "a few large movable play objects: big soft foam blocks, hoops and a low wooden tunnel",
];

/** Permanent sports. */
export const SPORTS = [
  {
    alone: (o) => `Sports: a grey concrete table-tennis table on the wider sidewalk along the building side${o.parking ? " (or in one parking space on the RIGHT, enclosed by a low planted edge towards the road; remove that car only)" : ""}, with a set of 3 simple steel outdoor fitness bars beside it. Never next to the road without a planted edge, never in front of a door, shop or garage; 1.5 m clear walking path.`,
    after: () => `Sports: on the widened sidewalk along the building side, a grey concrete table-tennis table and 3 simple steel outdoor fitness bars, with the walking path and the rain gardens between them and the lane.`,
  },
  {
    alone: (o) => `Sports: a 3x3 basketball spot: one basketball hoop on a slim steel post and a small half-court marked with white lines on a coloured rubber surface (deep blue with an orange key), ${o.parking ? "in two parking spaces on the RIGHT, enclosed by a low planted edge and a low fence towards the road (remove those two cars only)" : "on the widest part of the sidewalk along the building side"}. Never in front of a door, shop or garage; 1.5 m clear walking path.`,
    after: () => `Sports: on the space for people, away from any lane, a 3x3 basketball spot: one basketball hoop on a slim steel post and a small half-court marked with white lines on a deep blue rubber surface with an orange key, with a low bench beside it.`,
  },
  {
    alone: () => `Sports: an outdoor calisthenics spot along the building side of the wider sidewalk: steel pull-up bars, parallel bars and a low monkey-bar frame on a dark green soft rubber surface, about 4 by 6 m. Never next to the road without a planted edge, never in front of a door, shop or garage; 1.5 m clear walking path.`,
    after: () => `Sports: on the space for people, away from any lane, an outdoor calisthenics spot: steel pull-up bars, parallel bars and a monkey-bar frame on a dark green soft rubber surface, about 5 by 8 m.`,
  },
  {
    alone: () => `Sports: on ONE blank wall without windows, a public bouldering wall: colourful climbing holds up to about 3 m high on the wall, with a soft dark rubber safety surface about 2 m deep at its foot. If there is no blank wall, place a grey concrete table-tennis table along the building side instead. Never in front of a door, shop or garage.`,
    after: () => `Sports: on ONE blank wall without windows, a public bouldering wall with colourful climbing holds up to about 3 m high and a soft dark rubber surface at its foot; if there is no blank wall, a grey concrete table-tennis table on the space for people instead.`,
  },
  {
    alone: () => `Sports: a boules (pétanque) court of fine pale sand, about 3 by 12 m, with a low timber edge and a bench at one end, along the building side of the wider sidewalk where it is widest. Never in front of a door, shop or garage; 1.5 m clear walking path.`,
    after: () => `Sports: on the space for people, a boules (pétanque) court of fine pale sand, about 3 by 12 m, with a low timber edge, two benches beside it and a young tree for shade.`,
  },
];
export const SPORTS_NAMES = ["table tennis and fitness bars", "3x3 basketball", "calisthenics", "a bouldering wall", "boules"];

/** Temporary sports: movable, gone in a day. */
export const SPORTS_TEMP = [
  { alone: () => `Sports in public space: on the widest part of the sidewalk, along the building side, a movable outdoor table-tennis table and a mini court for ball games marked only with thin white washable chalk lines. Never next to the road.`,
    after: () => `Sports in public space: on the space for people, away from any lane, a movable outdoor table-tennis table and two movable mini goals, with a court marked only with thin white washable chalk lines.` },
  { alone: () => `Sports in public space: on the widest part of the sidewalk, along the building side, a movable basketball hoop on a weighted base, with a free-throw line in thin white washable chalk. Never next to the road.`,
    after: () => `Sports in public space: on the space for people, away from any lane, two movable basketball hoops on weighted bases facing each other, with thin white washable chalk lines.` },
  { alone: () => `Sports in public space: a slackline stretched about 40 cm above the ground between two existing street trees on the sidewalk (only if two trees stand close together; otherwise a movable table-tennis table along the building side). Never next to the road.`,
    after: () => `Sports in public space: on the space for people, away from any lane, a freestanding slackline on a steel frame about 40 cm high, and a movable table-tennis table.` },
];
