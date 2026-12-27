// Placed scenes: a scene's content set at a real place on a body and streamed
// in as the person comes near, with no scene load. No DOM and no three.js here
// (Node tests run it): the registry, the links, the gate, the event triggers,
// the ambience weight and the activation state machine. The world side (the
// anchor transform, the content builders, the governor pool) is
// worlds/placed.js. Design: docs/multiverse-20261215.md, section 0a.

import { keyFor } from './url-keys.js'

/** Body ids a placed scene can name (crs.js BODIES; earth-1 is the mirrored Earth of the design). */
export const PLACED_BODIES = Object.freeze(['earth', 'earth-1'])

/**
 * The placed scenes. anchor: lon, lat (WGS 84, EPSG:4326, east positive),
 * on ('water': the engine's water surface; 'ground': the terrain under the
 * anchor), heading_deg (the content's +x, clockwise from true north), scale
 * (content metres per metre). radius_m: enter (load and show), leave (hide
 * and free; leave > enter, so a person on the edge does not make it flicker).
 * look: the local ambience, blended in from outer_m to inner_m. events:
 * triggers (near_m, hours in local solar time, a story variable). gate: a
 * story variable that must hold before the scene shows ("for those ready to
 * see it"). view: the link's range, heading and pitch. source: where the
 * position comes from.
 */
export const PLACED = Object.freeze([
  Object.freeze({
    id: 'whale',
    name: 'Humpback whale',
    place: 'Greenland Dock',
    site: 'greenland-dock',
    body: 'earth',
    content: 'whale',
    // Greenland Dock, London SE16: the centroid of OSM way 259674282 (waterway=dock, wikidata Q1544727),
    // from londat cwplans/feeds/river/osm-river.json. The dock runs from its west end to the South Dock lock
    // (OSM way 411108591, centroid 51.49409 N 0.03349 W): bearing about 110 degrees, 690 m long.
    anchor: Object.freeze({ lon: -0.03756, lat: 51.49499, on: 'water', heading_deg: 110, scale: 1 }),
    radius_m: Object.freeze({ enter: 900, leave: 1300 }),
    look: Object.freeze({ inner_m: 60, outer_m: 450, fog: '#9cc4d2', strength: 0.55 }),
    // The whale breaches when a person comes within 150 m (again after leaving past 400 m). The other chapters
    // of its 66 s circuit (whale-run.js chapters) are manual events: the Next button or a link (event=whale.roll).
    events: Object.freeze([
      Object.freeze({ id: 'breach', name: 'Breach', near_m: 150, rearm_m: 400 }),
      ...[['breath', 'Surface'], ['flukes', 'Fluke dive'], ['roll', 'Side roll'], ['pass', 'Swim past'], ['dive', 'Deep dive']].map(([id, name]) =>
        Object.freeze({ id, name, manual: true }),
      ),
    ]),
    // Within this distance the scene's own camera, panels and sound are the page's (placed.js focus).
    focus_m: 160,
    gate: null,
    view: Object.freeze({ range: 40, heading: 200, pitch: 10 }),
    source: 'OSM way 259674282 (centroid), via danbri/londat cwplans/feeds/river/osm-river.json',
  }),
  Object.freeze({
    id: 'fox-fight',
    name: 'Fox fight',
    place: 'Ken Wood, Hampstead Heath',
    site: 'hampstead-heath',
    body: 'earth',
    content: 'fox-fight',
    // In Ken Wood, about 250 m north-east of Kenwood House (OSM way 24653374, 51.57144 N 0.16752 W, from the
    // Moglob London features in londat). The wood's own outline is not in any data in this checkout: the point
    // and the stand-in wood (greens) are approximate.
    anchor: Object.freeze({ lon: -0.1645, lat: 51.5733, on: 'ground', heading_deg: 0, scale: 1 }),
    radius_m: Object.freeze({ enter: 450, leave: 650 }),
    look: Object.freeze({ inner_m: 25, outer_m: 160, fog: '#8f9682', strength: 0.5 }),
    // The bout starts again each time a person comes within 60 m (after leaving past 200 m). The matchups of the
    // Rivals panel are manual events (bout-red: the red fox favoured), and so is the fox the panels edit (pick-silver).
    events: Object.freeze([
      Object.freeze({ id: 'bout', name: 'Wild bout', near_m: 60, rearm_m: 200 }),
      // crumble: a pack of big foxes (7; crumble-<n> for n foxes, 1 to 12) mobs Crumble, the giant ape, in the glade
      // (spar-physics.js createMelee; docs/agent-physics-20261215.md, sections 3 and 4)
      ...[['bout-stock', 'Stock bout'], ['bout-red', 'Red favoured'], ['bout-silver', 'Silver favoured'], ['pick-red', 'Edit the red fox'], ['pick-silver', 'Edit the silver fox'], ['crumble', 'Crumble and the fox pack']].map(
        ([id, name]) => Object.freeze({ id, name, manual: true, ...(id === 'crumble' ? { param: 'foxes' } : {}) }),
      ),
    ]),
    // 60 m: the encounter's cameras stay inside the wood's hole, 22 m from the middle (sparring.js INSIDE)
    focus_m: 60,
    gate: null,
    view: Object.freeze({ range: 7, heading: 210, pitch: 18 }),
    approximate: true,
    // Illustrative SDF trees round the glade (moglob-trees.js), as a green ring: a stand-in for OSM natural=wood.
    // The glade is 30 m across the hole: room for Crumble (his reach 8.6 m, his glade 20 m) and the foxes' ring.
    greens: Object.freeze([Object.freeze({ kind: 'natural=wood', id: 'stand-in:ken-wood', radius_m: 170, hole_m: 30 })]),
    source: 'Approximate: Kenwood House from the Moglob London features (OSM way 24653374); no OSM woods for Hampstead here',
  }),
  Object.freeze({
    id: 'wizard-battle',
    name: 'Wizard battle (Rookstorm)',
    place: 'Bank East roofs, Canary Wharf',
    site: 'canary-wharf-1',
    // Earth -1 (docs/multiverse-20261215.md section 0h, accepted by the owner 2026-12-16): the anchor is in Earth's
    // data frame, as every anchor; Earth -1 shows it at the longitude negated.
    body: 'earth-1',
    content: 'wizard-battle',
    // Frost and Ember on the two roofs of Bank East (rook-flight.js roosts, roof 15.68 world units = 156.8 m above
    // ODN in the Docklands frame). frame 'docklands': the content is drawn in that frame itself, so the anchor
    // lon, lat is only where it is (the mid point of the roosts, frame x -35.45 m, z 257.35 m) for the distance,
    // the link and the map; on: the roof height in frame metres.
    anchor: Object.freeze({ lon: -0.020109, lat: 51.502598, on: 157.8, frame: 'docklands', point: Object.freeze([-35.45, 157.8, 257.35]) }),
    radius_m: Object.freeze({ enter: 900, leave: 1300 }),
    look: Object.freeze({ inner_m: 80, outer_m: 600, fog: '#26304e', strength: 0.45 }),
    // The flocks clash when a person comes within 250 m (again after leaving past 600 m).
    events: Object.freeze([Object.freeze({ id: 'clash', near_m: 250, rearm_m: 600 })]),
    // "for those ready to see it" (owner, 2026-12-15): a story variable, set by a FINK story, set_story_var or vars= in a link.
    gate: Object.freeze({ var: 'ready_for_wizards' }),
    // No focus (no panels of its own), but within 150 m of the roosts the labels name the battle (eyeLabels); the
    // street under the roofs (Crumble's, about 155 m down) is never that near.
    label_m: 150,
    view: Object.freeze({ range: 80, heading: 350, pitch: 8 }),
    source: 'The roosts of the Rookstorm scene (rook-flight.js) in the Docklands model frame (geo-frame.js DOCKLANDS)',
  }),
  Object.freeze({
    id: 'squibb-patrol',
    name: 'Squibb and Crumble on patrol',
    place: 'Canary Wharf',
    site: 'canary-wharf',
    // On both Earths (section 0h): the link's body is Earth's (the #moglob character testbed); Earth -1 has it too.
    body: 'earth',
    bodies: Object.freeze(['earth', 'earth-1']),
    content: 'squibb-patrol',
    // The normal state of Canary Wharf (worlds/moglob-patrol.js): Squibb in the air over the towers and the docks
    // (the circuit of the old #patrol scene, sky-route.js), Crumble on the ground (his walk on the Moglob roads,
    // moglob.js). frame 'docklands': drawn in that frame itself (sky-route.js metres); the anchor is the frame's
    // origin, One Canada Square (geo-frame.js DOCKLANDS), for the distance, the map and the link.
    anchor: Object.freeze({ lon: -0.019498, lat: 51.504902, on: 'ground', frame: 'docklands' }),
    // The circuit reaches about 300 m from the tower and a sortie 400 m: shown from 3 km, kept to 4 km.
    radius_m: Object.freeze({ enter: 3000, leave: 4000 }),
    // Canary Wharf's own light: no tint of its own.
    look: Object.freeze({ inner_m: 50, outer_m: 100, fog: '#9aa7b4', strength: 0 }),
    // The circuit's chapters (#patrol's act=), and what the person or an agent can ask for: a spot (Squibb circles
    // over something, Crumble walks to it), an alarm (both go to the point south of the tower), the lure (a breath
    // of fire in the air, a crystal on the street) and ride (the person's view follows Squibb).
    events: Object.freeze([
      Object.freeze({ id: 'trees', name: 'Tree line', manual: true }),
      Object.freeze({ id: 'leap', name: 'Pavilion leaps', manual: true }),
      Object.freeze({ id: 'climb', name: 'Tower climb', manual: true }),
      Object.freeze({ id: 'summit', name: 'One Canada Square', manual: true }),
      Object.freeze({ id: 'dive', name: 'Power dive', manual: true }),
      Object.freeze({ id: 'walk', name: 'Street patrol', manual: true }),
      Object.freeze({ id: 'spot', name: 'Squibb spots, Crumble goes', manual: true }),
      Object.freeze({ id: 'alarm', name: 'Alarm: both converge', manual: true }),
      Object.freeze({ id: 'lure', name: 'Lure', manual: true }),
      Object.freeze({ id: 'ride', name: 'Ride with Squibb', manual: true }),
    ]),
    // Anywhere round Canary Wharf the patrol's controls and Squibb's agent are the page's (a ride keeps the eye
    // within about 450 m of the tower).
    focus_m: 1500,
    gate: null,
    view: Object.freeze({ range: 420, heading: 200, pitch: 25 }),
    source: 'The Docklands model frame (geo-frame.js DOCKLANDS, One Canada Square); the circuit from the London extract (sky-route.js)',
  }),
  Object.freeze({
    id: 'rooftop-stand',
    name: 'Rooftop stand',
    place: 'One Canada Square, Canary Wharf',
    site: 'canary-wharf-1',
    body: 'earth-1',
    content: 'rooftop-stand',
    // Crumble on the pyramid of One Canada Square, Squibb's attack runs, the gulls (worlds/rooftop-stand.js). The
    // pyramid's apex (238.8 m above ODN) over its centre (frame x 1.375, z -3.275 m) from the 'spire' row of the
    // Docklands extract (public/london/map.json; worlds/ocs-roof.js); lon, lat from the frame (geo-frame.js
    // DOCKLANDS toGeodetic). frame 'docklands': the content is drawn in that frame itself.
    anchor: Object.freeze({ lon: -0.019477, lat: 51.504931, on: 238.8, frame: 'docklands', point: Object.freeze([1.375, 238.8, -3.275]) }),
    radius_m: Object.freeze({ enter: 1200, leave: 1600 }),
    look: Object.freeze({ inner_m: 60, outer_m: 400, fog: '#a9b8c6', strength: 0.15 }),
    // stand (also with a story variable: rooftop_stand true, set by a FINK story, set_story_var or vars= in a link)
    // starts the attacks now; the cameras are events too (a link's event=rooftop-stand.chase)
    events: Object.freeze([
      Object.freeze({ id: 'stand', name: 'Rooftop stand', var: Object.freeze({ var: 'rooftop_stand' }) }),
      ...[['attack', 'Squibb attacks now'], ['pause', 'Pause'], ['wide', 'Wide shot'], ['chase', 'Chase Squibb'], ['low', 'Low shot from the tier'], ['crumble', 'On Crumble']].map(([id, name]) => Object.freeze({ id, name, manual: true })),
    ]),
    // 260 m: the wide shot's eye is on 25 Canada Square, 155 m from the apex; the scene keeps the focus there
    focus_m: 260,
    // Canary Wharf's normal state is the patrol (squibb-patrol), which stands aside while this scene is shown
    // (moglob-patrol.js rooftopRunning); so the stand shows only once asked for: a FINK story, set_story_var,
    // or a link's vars=rooftop_stand:true (placedLink adds it)
    gate: Object.freeze({ var: 'rooftop_stand', equals: true }),
    view: Object.freeze({ range: 95, heading: 225, pitch: 8 }),
    source: "One Canada Square's 'spire' and tier rows in public/london/map.json (the Docklands extract), Docklands frame",
  }),
  Object.freeze({
    id: 'squibb-hearth',
    name: "Squibb's home of fire",
    place: 'Stromboli, under the crater terrace',
    site: 'stromboli-1',
    body: 'earth-1',
    content: 'squibb-hearth',
    // The crater terrace of Stromboli, north-west of the summit: a point of the GLO-90 tiles built here
    // (public/terrain/stromboli, scripts/build-dem-region.mjs) at about 750 m; no OSM node in this checkout, so
    // approximate. The cave floor is 230 m under it (on 'alt': alt_m above the geoid).
    anchor: Object.freeze({ lon: 15.211, lat: 38.7937, on: 'alt', alt_m: 520, heading_deg: 0, scale: 1 }),
    // The way in: the ground is left open over the shaft (terrain.js openings). The patches over it are refined to
    // fine_level near the eye (cells about 9 by 7 m) and only those open, so the hole is the disc plus at most a
    // cell (45 to 57 m), inside the rampart's outer foot (hearth.mjs RAMPART_FEET). ground_alt_m: the GLO-90 ground
    // there (736 m, level 12): the rock stops under it, the rampart stands out of it, daylight comes in by it.
    opening: Object.freeze({ lon: 15.211, lat: 38.7937, radius_m: 45, min_level: 16, fine_level: 16, ground_alt_m: 736 }),
    radius_m: Object.freeze({ enter: 1500, leave: 2200 }),
    look: Object.freeze({ inner_m: 40, outer_m: 260, fog: '#4a2414', strength: 0.55 }),
    // Squibb looks up when a person comes within 80 m of the floor (down the shaft); breathe: a breath of fire.
    events: Object.freeze([Object.freeze({ id: 'wake', name: 'Squibb wakes', near_m: 80, rearm_m: 300 }), Object.freeze({ id: 'breathe', name: 'Fire breath', manual: true })]),
    focus_m: 90,
    // The labels name the home from the terrace over the shaft: its link's eye is 420 m from the cave floor (measured).
    label_m: 500,
    gate: null,
    view: Object.freeze({ range: 260, heading: 160, pitch: 35 }),
    approximate: true,
    source: 'Approximate: a point of the Copernicus GLO-90 tiles built for Stromboli (public/terrain/stromboli) on the crater terrace',
  }),
  Object.freeze({
    id: 'jellyfish',
    name: 'Jellyfish',
    place: 'Greenland Dock',
    site: 'greenland-dock',
    body: 'earth',
    content: 'jellyfish',
    // About 105 m from the whale along the dock (bearing 73 degrees from the whale's anchor, the OSM way 259674282
    // centroid), in the middle of the drawn water: the first spot (150 m at bearing 110) was under the London
    // extract's quay paving (a raycast map round the whale, docs/gpu-soft-physics-20261215.md section 12). A
    // boneless soft body that swims by its ring muscle (worlds/jellyfish.js).
    anchor: Object.freeze({ lon: -0.03612, lat: 51.49526, on: 'water', heading_deg: 73, scale: 1 }),
    radius_m: Object.freeze({ enter: 300, leave: 450 }),
    // The jellyfish's own focus: within 40 m it is the scene the person is in, so the whale 105 m away (focus
    // 160 m) does not lend its run camera and take the view.
    focus_m: 40,
    look: Object.freeze({ inner_m: 15, outer_m: 80, fog: '#8fbfcc', strength: 0.25 }),
    events: Object.freeze([]),
    gate: null,
    view: Object.freeze({ range: 12, heading: 200, pitch: 25 }),
    approximate: true,
    source: 'Approximate: 105 m along the dock (bearing 73) from the centroid of OSM way 259674282, on the drawn water',
  }),
  Object.freeze({
    id: 'picture-house',
    name: 'Lucid Goose Picture House',
    place: 'Hampstead Heath',
    site: 'hampstead-heath-1',
    body: 'earth-1',
    content: 'picture-house',
    // Earth coordinates here. placedLink reflects the longitude on Earth -1.
    anchor: Object.freeze({ lon: -0.1658, lat: 51.5615, on: 'ground', heading_deg: 90, scale: 1 }),
    radius_m: Object.freeze({ enter: 220, leave: 285 }),
    look: Object.freeze({ inner_m: 25, outer_m: 70, fog: '#9aa7b4', strength: 0 }),
    events: Object.freeze([]),
    focus_m: 65,
    gate: null,
    view: Object.freeze({ range: 46, heading: 26, pitch: 20 }),
    approximate: true,
    greens: Object.freeze([Object.freeze({ kind: 'natural=wood', id: 'stand-in:heath-screen', radius_m: 140, hole_m: 55 })]),
    source: 'Fictional clearing on Hampstead Heath, roughly 1.1 km south of Kenwood House',
  }),
])

const D2R = Math.PI / 180

/**
 * The page's labels (the title, and the eyebrow's sequence and place) while the person is in a placed scene: the
 * scene's own name and place, never a label left by the world's other characters (Moglob's street Crumble) or by
 * the scene that had the focus before (the whale's chapter). focus: placed.js focus() ({ name, place }) or null;
 * base: the world's own labels, returned when no scene has the focus. A scene with a live label of its own (the
 * whale's chapter) writes #place after this (whale-player.js).
 */
export function placedLabels(focus, base) {
  if (!focus) return base
  return { title: focus.name, sequence: focus.place ?? '', place: '' }
}

/** Sites a label may name: within twice the eye's height of the point under it (metres), and at least LABEL_REACH_MIN. */
export const LABEL_REACH_MIN = 2000
/** The longest reach (metres); an eye higher than this above the ellipsoid names no site, only the world and the body. */
export const LABEL_REACH_MAX = 20000

/**
 * The page's labels in a globe world (#moglob) from what is under the eye, and from nothing else: the placed scene
 * the person is in (placedLabels), else a shown scene within its label_m (default focus_m; the wizard battle has
 * label_m and no focus), else the world's own characters' labels while the eye is in their home (Crumble's street
 * at Canary Wharf), else the nearest site under the eye, else the world and the body. A label left by a
 * character or a scene somewhere else is never shown (the bug: "Crumble", "Canary Wharf", "Patrol" above Stromboli).
 *   focus: placed.js focus() or null. eye: { lon, lat, h } (the body's lon and lat, h metres above the ellipsoid),
 *   or null before the first frame (then home labels). body, bodyName: 'earth', 'Earth'. world: the world's name.
 *   home: { labels: { title, sequence, place }, lon, lat, body, radius_m, up_m } or null: shown while the eye is less
 *   than radius_m from the home point and less than up_m above the ellipsoid (the street, not the roofs above it). sites: [{ name, body, lon, lat, orbit }].
 *   shown: [{ entry (a PLACED entry), distance (metres from the eye) }], the scenes shown or loading now (placed.js shown(); a shut gate keeps a scene out).
 */
export function eyeLabels({ focus = null, eye = null, body = 'earth', bodyName = 'Earth', world = '', home = null, sites = [], shown = [] } = {}) {
  if (focus) return placedLabels(focus, null)
  let scene = null
  for (const { entry, distance } of shown) {
    const reach = entry.label_m ?? entry.focus_m ?? 0
    if (distance <= reach && (!scene || distance < scene.distance)) scene = { entry, distance }
  }
  if (scene) return placedLabels(scene.entry, null)
  const none = { title: world, sequence: bodyName, place: '' }
  if (!eye) return home?.labels ?? none
  const h = Math.max(0, eye.h ?? 0)
  if (home && home.body === body && h <= (home.up_m ?? home.radius_m) && surfaceDistance(eye.lon, eye.lat, home.lon, home.lat) <= home.radius_m)
    return home.labels
  if (h > LABEL_REACH_MAX) return none
  const reach = Math.max(LABEL_REACH_MIN, 2 * h)
  let best = null,
    nearest = Infinity
  for (const s of sites) {
    if (s.body !== body || s.orbit || s.lon == null || s.lat == null) continue
    const d = surfaceDistance(eye.lon, eye.lat, s.lon, s.lat)
    if (d <= reach && d < nearest) {
      best = s
      nearest = d
    }
  }
  return best ? { title: best.name, sequence: bodyName, place: '' } : none
}

/** The bodies a placed scene is on: bodies (a scene on both Earths), else [body]. */
export const placedBodies = (p) => p.bodies ?? [p.body ?? 'earth']
/** Is the scene on this body? The loader (worlds/placed.js) gives a scene on another body the distance Infinity. */
export const placedOn = (p, body = 'earth') => placedBodies(p).includes(body)
/** A longitude (or a heading) of Earth as Earth -1 gives it: Earth -1 is Earth with the longitude negated. */
const onBody = (body, lon) => (body === 'earth-1' ? -lon : lon)
const headingOn = (body, h) => (body === 'earth-1' ? (360 - h) % 360 : h)
/** The anchor's lon, lat in the body's own CRS (Earth -1: lon negated). The registry's anchors are Earth's. */
export const placedAt = (p, body = p.body ?? 'earth') => ({ lon: onBody(body, p.anchor.lon), lat: p.anchor.lat })

/**
 * The link of a placed scene: #moglob in a free view at the anchor (a followed street view refuses go_to), on the
 * scene's body (body: another of its bodies). On Earth -1 the link gives lon and heading in Earth -1's terms and
 * names the body; a frame point (point=, the Docklands frame of Earth) would frame the mirrored place, 2.7 km off
 * at Canary Wharf, so it goes as lon, lat and height.
 */
export function placedLink(p, { gate = false, body = p.body ?? 'earth' } = {}) {
  const r = (v, n) => String(Math.round(v * 10 ** n) / 10 ** n)
  const mirror = body === 'earth-1'
  // A scene in the Docklands frame up on a roof: the frame point (metres), so the view frames the roof, not the street.
  const keys =
    p.anchor.point && !mirror
      ? ['view=aerial', 'point=' + p.anchor.point.map((v) => r(v, 2)).join(',')]
      : ['view=aerial', 'lon=' + r(onBody(body, p.anchor.lon), 6), 'lat=' + r(p.anchor.lat, 6)]
  if (mirror && p.anchor.point) keys.push('height=' + r(p.anchor.point[1], 2))
  if (body !== 'earth') keys.push('body=' + body)
  if (!p.anchor.point && Number.isFinite(p.view?.height)) keys.push('height=' + r(p.view.height, 2))
  if (p.view) keys.push('range=' + r(p.view.range, 1), 'heading=' + r(headingOn(body, p.view.heading), 1), 'pitch=' + r(p.view.pitch, 1))
  // gate: the link opens the scene's gate (vars=<name>:true), for a person who is ready (a story's link, a test).
  if (gate && p.gate) keys.push('vars=' + p.gate.var + ':' + ('equals' in p.gate ? p.gate.equals : true))
  return '#moglob?' + keys.join('&')
}

/** Is the gate open? gate: { var, equals } or null. vars: a story's variables ({} or a Map). */
export function gateOpen(p, vars = {}) {
  if (!p.gate) return true
  const v = vars instanceof Map ? vars.get(p.gate.var) : vars?.[p.gate.var]
  return 'equals' in p.gate ? v === p.gate.equals : !!v
}

/** The ambience weight 0..1 at distance d (metres): 1 inside inner_m, 0 past outer_m, smooth between. */
export function lookWeight(look, d) {
  if (!look) return 0
  const t = Math.min(1, Math.max(0, (look.outer_m - d) / Math.max(1e-6, look.outer_m - look.inner_m)))
  return t * t * (3 - 2 * t)
}

/** Local mean solar hour (0..24) at a longitude: UTC hours plus lon / 15. */
export function solarHour(ms, lon) {
  const h = (ms / 3.6e6 + lon / 15) % 24
  return h < 0 ? h + 24 : h
}

/** Does an event fire now? ctx: { distance (m), hour (local solar), vars }. A manual event fires only on request. */
export function eventDue(ev, ctx) {
  if (ev.manual) return false
  if (ev.near_m != null && !(ctx.distance <= ev.near_m)) return false
  if (ev.hours) {
    const [a, b] = ev.hours
    const h = ctx.hour
    if (!(a <= b ? h >= a && h < b : h >= a || h < b)) return false
  }
  if (ev.var && !gateOpen({ gate: ev.var }, ctx.vars)) return false
  return true
}

/** A green ring (Docklands frame metres, the moglob-greens-1 row layout) round an anchor, for a stand-in wood. */
export function standInRing(centre, radius, hole = 0, sides = 28) {
  const ring = []
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * 2 * Math.PI
    // A little irregular, so the edge does not read as a circle.
    const r = radius * (1 + 0.12 * Math.sin(3 * a + 1.3) + 0.07 * Math.sin(7 * a))
    ring.push(centre[0] + r * Math.cos(a), centre[1] + r * Math.sin(a))
  }
  const holes = []
  if (hole > 0) {
    const h = []
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * Math.PI
      h.push(centre[0] + hole * Math.cos(a), centre[1] + hole * Math.sin(a))
    }
    holes.push(h)
  }
  return { ring, holes }
}

/**
 * The activation state machine. One record per placed scene:
 * away -> loading -> active <-> kept -> away, and deferred (no room under the
 * budget) or failed. update() takes the distance of each scene (metres, or
 * Infinity on another body) and returns the actions to take; the caller loads
 * and frees and reports back with loaded(), failed() and freed().
 *   enter: distance <= enter_m and the gate is open (and room() says yes) -> load
 *   leave: distance > leave_m, or the gate shut -> free
 *   between enter and leave: an active scene stays shown; past enter it is
 *   "kept" (hidden, still loaded) and the governor may free it (idle()).
 */
export function placedStates(entries = PLACED) {
  const rec = new Map(entries.map((p) => [p.id, { id: p.id, entry: p, state: 'away', distance: Infinity, weight: 0, loads: 0, frees: 0, armed: {}, requested: [] }]))
  return {
    records: rec,
    get(id) {
      return rec.get(id)
    },
    /**
     * Ask for an event (a link's event=, the Next button, a panel): it fires at the next update in which the
     * scene is shown, whatever its triggers. Unknown scenes and events are refused (returns false).
     */
    request(id, event) {
      const r = rec.get(id)
      if (!r || !(r.entry.events ?? []).some((e) => eventMatches(e, event))) return false
      if (!r.requested.includes(event)) r.requested.push(event)
      return true
    },
    /**
     * distances: Map id -> metres. vars: story variables. room(entry) -> bool.
     * hour: local solar hour, or (entry) -> hour.
     * Returns [{ type: 'load' | 'free' | 'show' | 'hide' | 'event', id, event? }].
     */
    update(distances, { vars = {}, room = () => true, hour = 12 } = {}) {
      const out = []
      for (const r of rec.values()) {
        const p = r.entry
        const d = distances.get(p.id) ?? Infinity
        r.distance = d
        const open = gateOpen(p, vars)
        const near = open && d <= p.radius_m.enter
        const far = !open || d > p.radius_m.leave
        switch (r.state) {
          case 'away':
          case 'deferred':
            if (near) {
              if (room(p)) {
                r.state = 'loading'
                r.loads++
                out.push({ type: 'load', id: p.id })
              } else r.state = 'deferred'
            } else if (r.state === 'deferred') r.state = 'away'
            break
          case 'active':
            if (far) {
              r.state = 'away'
              r.frees++
              r.requested.length = 0
              // a freed scene is built anew next time: its events are armed again
              r.armed = {}
              out.push({ type: 'free', id: p.id })
            } else if (d > p.radius_m.enter) {
              r.state = 'kept'
              out.push({ type: 'hide', id: p.id })
            }
            break
          case 'kept':
            if (far) {
              r.state = 'away'
              r.frees++
              r.requested.length = 0
              // a freed scene is built anew next time: its events are armed again
              r.armed = {}
              out.push({ type: 'free', id: p.id })
            } else if (near) {
              r.state = 'active'
              out.push({ type: 'show', id: p.id })
            }
            break
          case 'failed':
            if (far) r.state = 'away'
            break
        }
        r.weight = r.state === 'active' ? lookWeight(p.look, d) : 0
        if (r.state === 'active') {
          for (const ev of p.events ?? []) {
            const armed = r.armed[ev.id] ?? true
            const due = eventDue(ev, { distance: d, hour: typeof hour === 'function' ? hour(p) : hour, vars })
            if (armed && due) {
              r.armed[ev.id] = false
              out.push({ type: 'event', id: p.id, event: ev.id })
            } else if (!armed) {
              // a distance event re-arms past its rearm (or near) distance; any other (a story variable, the hours)
              // when it is no longer due: a variable that stays true fires once, not every other frame (it undid
              // the rooftop stand's pause by starting the attacks again)
              const away = ev.rearm_m ?? ev.near_m
              if (away != null ? d > away : !due) r.armed[ev.id] = true
            }
          }
          // Asked-for events after the triggered ones: a link's matchup wins over the bout that its arrival starts.
          for (const event of r.requested.splice(0)) out.push({ type: 'event', id: p.id, event })
        }
      }
      return out
    },
    /** The content is in: show it if the person is still near, else keep it hidden. */
    loaded(id) {
      const r = rec.get(id)
      if (r?.state !== 'loading') return null
      r.state = r.distance <= r.entry.radius_m.enter ? 'active' : 'kept'
      return r.state
    },
    failed(id) {
      const r = rec.get(id)
      if (r) r.state = 'failed'
    },
    /** Freed by the governor (an idle, kept scene). */
    freed(id) {
      const r = rec.get(id)
      if (r && r.state === 'kept') {
        r.state = 'away'
        r.frees++
      }
    },
    /** Kept scenes: loaded, hidden, free to evict. */
    idle() {
      return [...rec.values()].filter((r) => r.state === 'kept')
    },
    stats() {
      return [...rec.values()].map(({ id, state, distance, weight, loads, frees }) => ({
        id,
        state,
        distance_m: Number.isFinite(distance) ? Math.round(distance) : null,
        weight: Math.round(weight * 1000) / 1000,
        loads,
        frees,
      }))
    },
  }
}

/** Great-circle distance (metres, on a sphere of the Earth's mean radius) between two lon, lat points. */
export function surfaceDistance(lon1, lat1, lon2, lat2, R = 6371008.8) {
  const p1 = lat1 * D2R,
    p2 = lat2 * D2R
  const a = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(((lon2 - lon1) * D2R) / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)))
}

/**
 * Does a link's event name an event of the registry? An event with a `param` also takes a number after a hyphen
 * (fox-fight.crumble-5: the encounter with five foxes; the number is the event's parameter).
 */
export function eventMatches(e, event) {
  if (e.id === event) return true
  return !!e.param && event.startsWith(e.id + '-') && /^\d{1,3}$/.test(event.slice(e.id.length + 1))
}
/** Events in a link: "whale.roll,fox-fight.bout-red" -> [{ id, event }]; bad items left out. */
export function parseEvents(text) {
  const out = []
  for (const item of String(text ?? '').split(',')) {
    const m = /^([a-z][\w-]{0,40})\.([a-z][\w-]{0,40})$/.exec(item.trim())
    if (m) out.push({ id: m[1], event: m[2] })
  }
  return out
}
/** The inverse of parseEvents. */
export const formatEvents = (list) => (list ?? []).map((e) => e.id + '.' + e.event).join(',')

/** Keys a retired route's link sets itself (placedLink and event=): the old hash's values of these are not kept. */
const LINK_KEYS = Object.freeze(['view', 'lon', 'lat', 'point', 'height', 'alt', 'range', 'heading', 'pitch', 'body', 'place', 'follow', 'event'])

/**
 * Old scene routes whose content is now a placed scene (owner rule: one engine, scenes are content in one world;
 * the old hash keeps working). '#arctic?act=roll' -> the whale's link with event=whale.roll;
 * '#sparring?match=red&view=silver' -> the fox fight's link with event=fox-fight.bout-red,fox-fight.pick-silver;
 * '#patrol?act=dive' and '#london?patrol&act=dive' -> '#moglob?view=squibb&event=squibb-patrol.dive' (the ride).
 * Every other key of the old hash that #moglob reads (url-keys.js: sexpr, grab, live, panel, vars, time, comp,
 * tier ...) stays, as it was written (a bare flag stays bare). Keys the route used itself (act; match, view and
 * #sparring's body, the spar editor) become events or go; keys #moglob does not read go.
 * Returns the new hash, or null when the route is not a retired one.
 */
/** The views of the old #orchard, and the nearest view of Ana. */
const ORCHARD_VIEWS = { portrait: 'face', hand: 'hands', fingers: 'hands', path: 'whole' }
export function retiredRoute(hash, entries = PLACED, reads = (key) => keyFor('moglob', key)) {
  const h = String(hash ?? '').replace(/^#/, '')
  const i = h.indexOf('?')
  const route = i < 0 ? h : h.slice(0, i)
  const search = i < 0 ? '' : h.slice(i + 1)
  const q = new URLSearchParams(search)
  const find = (id) => entries.find((p) => p.id === id)
  // Move only the two published exterior bookmarks. A normal flight over
  // Canary Wharf must still go to the original coordinates.
  if (route === 'moglob' && q.get('body') === 'earth-1' && q.get('view') === 'aerial'
      && q.get('lon') === '0.020843' && q.get('lat') === '51.502137' && q.get('height') === '6.5'
      && ['46/334/20', '34/346/7'].includes(['range','heading','pitch'].map(k => q.get(k)).join('/'))) {
    const venue = find('picture-house')
    if (!venue) return null
    q.set('lon', String(onBody(venue.body, venue.anchor.lon)))
    q.set('lat', String(venue.anchor.lat))
    q.delete('height')
    return '#moglob?' + q
  }
  // The orchard is a place where Ana can be (worlds/ana-places.js).
  if (route === 'orchard') {
    const kept = search.split('&').filter((item) => { const key = item.split('=')[0]; return key && !['view', 'do', 'place', ...LINK_KEYS].includes(key) && keyFor('ana', key) }), view = ORCHARD_VIEWS[q.get('view')]
    return ['#ana?do=pick&place=orchard', ...(view ? ['view=' + view] : []), ...kept].join('&')
  }
  const has = (p, event) => (p.events ?? []).some((e) => e.id === event)
  let p,
    events,
    used,
    ride = false
  if (route === 'arctic') {
    p = find('whale')
    const act = q.get('act')
    events = act && has(p, act) ? [act] : []
    used = ['act']
  } else if (route === 'patrol' || (route === 'london' && q.has('patrol'))) {
    // Squibb's patrol (#patrol, #london?patrol): the ride view on the patrol, the chapter (act=) as its event
    p = find('squibb-patrol')
    const act = q.get('act')
    events = act && has(p, act) ? [act] : []
    used = ['act', 'patrol']
    ride = true
  } else if (route === 'sparring') {
    p = find('fox-fight')
    const match = q.get('match')
    events = []
    if (match && has(p, match === 'wild' ? 'bout' : 'bout-' + match)) events.push(match === 'wild' ? 'bout' : 'bout-' + match)
    if (q.get('view') === 'silver') events.push('pick-silver')
    used = ['match', 'view', 'body']
  } else return null
  if (!p) return null
  // Events the old hash named itself (event=whale.roll) come after the converted ones; the same event once.
  const list = events.map((event) => ({ id: p.id, event }))
  for (const e of parseEvents(q.get('event'))) if (!list.some((x) => x.id === e.id && x.event === e.event)) list.push(e)
  // The other keys, in their order and spelling (sexpr, not sexpr=).
  const kept = search
    .split('&')
    .filter((item) => {
      const key = decodeURIComponent(item.split('=')[0] ?? '')
      return key && !used.includes(key) && !LINK_KEYS.includes(key) && reads(key)
    })
  const keys = [...kept, ...(list.length ? ['event=' + formatEvents(list)] : [])]
  // the ride follows Squibb: no framing of its own (Crumble's street camera stands aside for view=squibb)
  const link = ride ? '#moglob?view=squibb' : placedLink(p)
  return link + (keys.length ? '&' + keys.join('&') : '')
}

/** A route hash with its event= replaced by these events ([] removes it); other keys stay as they are. */
export function withEvents(hash, events) {
  const h = String(hash ?? '')
  const i = h.indexOf('?')
  const route = i < 0 ? h : h.slice(0, i)
  const keys = (i < 0 ? '' : h.slice(i + 1)).split('&').filter((k) => k && !k.startsWith('event='))
  const list = formatEvents(events)
  if (list) keys.push('event=' + list)
  return route + (keys.length ? '?' + keys.join('&') : '')
}
