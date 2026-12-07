// First-draft render rules for the options that have NOT been calibrated yet
// (added 26 Nov so every option in the option doc can be picked).
// Same structure as ELEMENTS in prompts.ts: alone = on top of "Same traffic",
// after = on top of Slow street / Car-free, zone = where it goes.
// When an option passes the tests, move its rule into the test page and prompts.ts.

type O = { parking: false | "parallel" | "angled"; trees: boolean };

export const EXTRA = {
  raingarden: {
    name: "Rain garden", cat: "Green",
    zone: "KERB EDGE: sunken planted beds along the kerb, gaps to cross.",
    alone: (o: O) => `Rain gardens: along the kerb edge of both sidewalks, sunken planted beds about 1.2 m wide and 6 m long, a little lower than the paving, with grasses, rushes and flowering perennials, edged with a low granite kerb with small openings so street water can flow in. Gaps between them to step through, at least 1.5 m clear walking path behind them.${o.parking ? " Where a bed would touch a parked car, remove that car." : ""}`,
    after: () => `Rain gardens: more sunken planted beds along the edge of the lane, about 1.2 m wide and 6 m long, slightly lower than the paving, with grasses, rushes and flowering perennials and small kerb openings so street water flows in; gaps to step through.`,
  },
  community: {
    name: "Community garden", cat: "Green",
    zone: "WIDER SIDEWALK, mid-distance: a group of raised wooden vegetable beds.",
    alone: (o: O) => `Community garden: in the mid-distance, on the wider sidewalk along the building side${o.parking ? " (or in two parking spaces on the RIGHT, with a low planted edge towards the road; remove those cars only)" : ""}, 3 raised wooden beds about 60 cm high and 2.5 m long with vegetables, herbs and flowers growing, a small wooden tool box and a water butt. Never in front of a door, shop or garage; at least 1.5 m clear walking path.`,
    after: () => `Community garden: on the widened sidewalk, along the building side, 3 raised wooden beds about 60 cm high and 2.5 m long with vegetables, herbs and flowers growing, a small tool box and a water butt; never in front of a door, shop or garage.`,
  },
  greenwalls: {
    name: "Green walls", cat: "Green",
    zone: "ONE OR TWO BLANK WALLS: climbing plants on wires.",
    alone: () => `Green walls: on one or two blank walls without windows, climbing plants (ivy, Virginia creeper, wisteria) growing up on thin steel wires from a narrow planted strip at the foot of the wall, covering the lower two floors. Do not add, remove or move any window, door or opening. If there is no blank wall, add nothing.`,
    after: () => `Green walls: on one or two blank walls without windows, climbing plants on thin steel wires covering the lower two floors, from a narrow planted strip at the foot. Do not change any window or door. If there is no blank wall, add nothing.`,
  },
  depave: {
    name: "Less paving, more soil", cat: "Climate",
    zone: "SIDEWALKS AND PARKING STRIP: planted strips and open-joint pavers.",
    alone: (o: O) => `Less paving, more soil: on both sidewalks, take out strips of paving about 1 m wide along the kerb and around the existing trees, and plant them with low shrubs, grasses and wildflowers in open soil. ${o.parking ? "The parking strip is re-laid in grey concrete pavers with wide open joints, with grass growing in the joints, so rain soaks in. " : ""}Keep at least 1.5 m clear walking path and every door, shop and garage access open. The rest of the sidewalks keeps its existing paving exactly.`,
    after: () => `Less paving, more soil: on the widened sidewalks, take out strips of paving and plant them with low shrubs, grasses and wildflowers in open soil; any remaining parking spaces get grey pavers with wide open joints and grass in them. Keep 1.5 m clear walking path and every access open. The original sidewalks keep their existing paving.`,
  },
  water: {
    name: "Water to cool down", cat: "Climate",
    zone: "WIDE SPOT, mid-distance: a drinking fountain and flush water jets.",
    alone: () => `Water to cool down: on the widest part of the sidewalk, in the mid-distance, a simple dark steel drinking fountain, and next to it a small square of 6 water jets set flush in the paving, with a thin film of water on the stones. Away from the road edge, never in the walking path.`,
    after: () => `Water to cool down: on the widened sidewalk, a simple dark steel drinking fountain and a small square of 6 water jets set flush in the paving, with a thin film of water on the stones, away from the lane.`,
  },
  sports: {
    name: "Sports in public space", cat: "People and play",
    zone: "WIDE SPOT away from the road: a table-tennis table or fitness bars.",
    alone: (o: O) => `Sports: a grey concrete table-tennis table on the wider sidewalk along the building side${o.parking ? " (or in one parking space on the RIGHT, enclosed by a low planted edge towards the road; remove that car only)" : ""}, with a set of 3 simple steel outdoor fitness bars beside it. Never next to the road without a planted edge, never in front of a door, shop or garage; 1.5 m clear walking path.`,
    after: () => `Sports: on the widened sidewalk along the building side, a grey concrete table-tennis table and 3 simple steel outdoor fitness bars, with the walking path and the rain gardens between them and the lane.`,
  },
  shopsasis: {
    // Jess, 7 Dec (Valencia render): "clean windows" turned shop windows into blank light panels.
    name: "Same shops, fresher fronts", cat: "Business",
    zone: "SHOP FRONTS: small touches only, the architecture unchanged.",
    alone: () => `Same shops, fresher fronts: the shops stay exactly as they are. Add only small touches: plain fabric awnings in muted colours (no text), 2 potted plants beside each shop door, a soft warm light inside the shops. Keep everything that is visible through each shop window today: the goods, displays, shelves, posters and people stay exactly where they are; never cover, blur, frost or empty a window, and never turn it into a blank light panel. Do not change the architecture, signs, windows or doors.`,
    after: () => `Same shops, fresher fronts: plain fabric awnings in muted colours (no text), potted plants beside each shop door, a soft warm light inside the shops, with everything visible through the windows today kept exactly as it is (goods, displays, people); never blank, frost or empty a window. The architecture stays exactly as it is.`,
  },
  stores: {
    // Jess, 3 Dec: only fix ground floors with no business — empty fronts, blank walls,
    // big covered supermarket windows — and open them to the street. Active shops stay as they are.
    name: "A mix of shops", cat: "Business",
    zone: "DEAD GROUND FLOORS ONLY (empty fronts, blank walls, covered windows): opened to the street.",
    alone: () => `A mix of shops: change ONLY the ground floors that are dead to the street today: (a) empty, shuttered or boarded-up shopfronts; (b) long blank walls at street level; (c) very large shop windows that are covered, frosted, filled with posters or closed off, like the side of a supermarket, forming a long wall. Open these to the street: clear glass you can see into, a lit interior with goods or people inside, a door opening onto the sidewalk, and where a blank wall is long, new windows and a door cut into it in the style of the building. Every ground floor that is already a shop, café or business in the photo stays EXACTLY as it is: same sign, same windows, same door, same colours. Upper floors never change. No new signs with text. If there is no dead ground floor, change nothing.`,
    after: () => `A mix of shops: change ONLY the ground floors that are dead to the street today: (a) empty, shuttered or boarded-up shopfronts; (b) long blank walls at street level; (c) very large shop windows that are covered, frosted, filled with posters or closed off, like the side of a supermarket, forming a long wall. Open these to the street: clear glass you can see into, a lit interior with goods or people inside, a door opening onto the sidewalk, and where a blank wall is long, new windows and a door cut into it in the style of the building. Every ground floor that is already a shop, café or business in the photo stays EXACTLY as it is: same sign, same windows, same door, same colours. Upper floors never change. No new signs with text. If there is no dead ground floor, change nothing.`,
  },
  communityuse: {
    name: "Community uses of space", cat: "Business",
    zone: "ONE GROUND FLOOR: a neighbourhood space with open windows.",
    alone: () => `Community use: ONE empty or plain ground-floor unit becomes a neighbourhood space: large clear windows showing a long table, bookshelves and plants inside in warm light, the door open, a wooden bench and two potted trees outside. No text, no new people. If there is no ground-floor unit that fits, add nothing.`,
    after: () => `Community use: ONE empty or plain ground-floor unit becomes a neighbourhood space with clear windows showing a long table, bookshelves and plants in warm light, the door open and a wooden bench outside; no text, no people.`,
  },
  sculptures: {
    name: "A sculpture", cat: "Art",
    zone: "WIDE SPOT, mid-distance: one sculpture, away from the walking path.",
    alone: () => `A sculpture: on the widest part of the sidewalk, in the mid-distance, one playful abstract sculpture about 2.5 m high in painted steel (warm red or ochre), on the paving, out of the walking path and at least 1.5 m from the kerb. No text, no figures of people or animals.`,
    after: () => `A sculpture: on the widened sidewalk, one playful abstract sculpture about 2.5 m high in painted steel (warm red or ochre), out of the walking path. No text, no figures.`,
  },
  sharedbikes: {
    name: "Shared bikes and cargo bikes", cat: "Getting around",
    zone: "WIDE SPOT or ONE PARKING SPACE: a shared-bike station and cargo-bike spaces.",
    alone: (o: O) => `Shared bikes and cargo bikes: ${o.parking ? "in one parking space on the RIGHT, in the mid-distance (remove that car only)," : "on a wide part of the sidewalk, along the kerb edge,"} a docking station with 8 plain grey shared bikes in a row (no logos, no text) and, next to it, 2 marked spaces with parked cargo bikes. Never in front of doors, shops or garages; at least 1.5 m clear walking path.`,
    after: () => `Shared bikes and cargo bikes: in a bump-out or on the widened sidewalk next to the lane, a docking station with 8 plain grey shared bikes (no logos, no text) and 2 marked spaces with parked cargo bikes, keeping the walking path clear.`,
  },
  loading: {
    name: "A loading spot", cat: "Getting around",
    zone: "KERB, mid-distance: one empty loading bay.",
    alone: (o: O) => `A loading spot: along the kerb in the mid-distance, one marked loading bay about 12 m long with a white dashed outline and a slim pole with a blank sign (no text). The bay is empty.${o.parking ? " It takes the place of two parking spaces; remove the cars there only." : ""}`,
    after: () => `A loading spot: along the edge of the lane, in the mid-distance, one marked loading bay about 12 m long where a van can stop, with a white dashed outline; the bay is empty.`,
  },
};
