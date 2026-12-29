// Every URL key the app reads, in one list (no DOM; Node tests read it). The table in docs/controls-20261215.md,
// section 6, is this list in prose. Owner rule (docs/convergence-plan-20261214.md, section 3c): keys are kept for
// the deep link (place, time, the state of a scene and its panels), for parameters such as a crowd count, for
// device or tier settings, and for measurement (the bench); no legacy switches and no one-off look flags (looks
// are nodes of the compositor graph, comp=). tests/url-keys.test.js finds every key read in src/ and fails on a
// key that is not here.
//
// kind: 'link' (place, time, scene state, panels), 'parameter', 'device' (device, tier, permission), 'bench'
// (measurement, capture and development: set by the bench and the check scripts, no control in the app).
// in: 'hash' (the route's query), 'search' (the page's query, before #), 'both'.
// worlds: '*' (any world) or the routes that read the key. owner: set where the reader is another agent's file.

const K = (key, kind, in_, worlds, reader, about, owner) => Object.freeze({ key, kind, in: in_, worlds, reader, about, ...(owner ? { owner } : {}) })

export const URL_KEYS = Object.freeze([
  // ---- the deep link: place and time (time-place.js SHARE_KEYS, readShare)
  K('view', 'link', 'hash', '*', 'main.js, moglob.js, titan-city.js, splat-studio.js, time-place.js, loris.js', 'a view of the world (aerial, street, pier, market; #moglob: claudio, the Jubilee Park outing, or squibb, the ride with Squibb on patrol; #loris: front, side, climb, defend ...)'),
  K('do', 'link', 'hash', ['ana'], 'worlds/ana.js', 'the task of Ana: push, dance, hands, face, speak, bin or pick (apples)'),
  K('wear', 'link', 'hash', ['ana'], 'worlds/ana.js, engine/ana/wardrobe.js', 'what Ana wears, before the choice of the place: orchard, or garments with points between them (linen.jeans.boots, navy.brown.black)'),
  K('mix', 'link', 'hash', ['ana'], 'worlds/ana.js, engine/ana/expression-mix.js', 'expressions of the face of Ana together, each with its amount in percent: smile.60_worried-brows.30'),
  K('solver', 'parameter', 'hash', ['ana'], 'worlds/ana.js', 'solver=gpu enables the GPU balance solver'),
  K('say', 'link', 'hash', ['ana'], 'worlds/ana.js, engine/ana/speak.js', 'the text of the task Speak (do=speak), at most 200 characters; a link never starts the sound'),
  K('shape', 'link', 'hash', ['ana'], 'worlds/ana.js, engine/characters/body-design.js', 'the design of the body of Ana: overall controls from -100 to 100, parts in mm added on the tape: soft.40_muscle.-20_waist.-30'),
  K('lon', 'link', 'hash', '*', 'time-place.js', 'WGS 84 or IAU_2015:60600 longitude of the point looked at'),
  K('lat', 'link', 'hash', '*', 'time-place.js', 'latitude of the point looked at'),
  K('height', 'link', 'hash', '*', 'time-place.js', 'height of the point looked at (a roof), metres'),
  K('alt', 'link', 'hash', '*', 'time-place.js', 'eye height, metres (when range is absent)'),
  K('range', 'link', 'hash', '*', 'time-place.js', 'metres from the eye to the point'),
  K('heading', 'link', 'hash', '*', 'time-place.js', 'degrees clockwise from true north'),
  K('pitch', 'link', 'hash', '*', 'time-place.js', 'degrees down'),
  K('point', 'link', 'hash', '*', 'time-place.js', 'x,y,z in the scene frame (no geo reference)'),
  K('body', 'link', 'hash', ['moglob'], 'time-place.js, main.js', 'earth-1: the mirrored Earth'),
  K('show', 'link', 'hash', ['moglob'], 'picture-house-entry.js', 'archive film id on the Hampstead Heath screen on Earth −1'),
  K('place', 'link', 'both', '*', 'time-place.js, titan-city.js, fink-world.js, worlds/ana.js', 'a named thing the view frames; a Drift place id in #titancity; #ana: where she is, studio or orchard; the story place of a FINK world frame (search)'),
  K('follow', 'link', 'hash', '*', 'time-place.js', 'a character id the view follows'),
  K('time', 'link', 'hash', '*', 'time-place.js, titan-city.js', 'ISO 8601, now, or a lighting name (day, night, dusk, snow)'),
  K('params', 'link', 'hash', '*', 'time-place.js', 'changed parameters of a Lucid scene'),
  K('vars', 'link', 'hash', '*', 'time-place.js', 'story variables (opens gated places)'),
  K('event', 'link', 'hash', ['moglob', 'titancity'], 'time-place.js, placed-scenes.js, titan-city.js', 'events of placed scenes (whale.roll, fox-fight.bout-red); #titancity: tour.short, tour.full, tour.grand (a tour on opening)'),
  K('fly', 'link', 'hash', '*', 'time-place.js, titan-city.js', "fly=1: arrive at the link's place by a flight from the world's default start, not by a cut (reduced motion and headsets: a cut)"),
  // ---- the deep link: the state of a scene
  K('act', 'link', 'hash', ['patrol', 'london', 'arctic'], 'placed-scenes.js retiredRoute', "a chapter of a retired scene, kept by the redirect: #patrol's as event=squibb-patrol.<id> on #moglob, #arctic's as event=whale.<id>"),
  K('match', 'link', 'hash', ['fox', 'gull'], 'main.js', 'a matchup (#sparring: now event=fox-fight.bout-<id>)'),
  K('grab', 'link', 'hash', ['moglob'], 'main.js', 'the fox fight starts with a grab: the picked fox (event=fox-fight.pick-silver) or the leader'),
  K('watch', 'link', 'hash', '*', 'main.js', 'open on the watched character'),
  K('patrol', 'link', 'hash', ['london'], 'placed-scenes.js retiredRoute', 'Squibb on patrol (as #patrol): redirected to the ride on #moglob, view=squibb'),
  K('fit', 'link', 'hash', ['lucid'], 'main.js', 'a Lucid artwork in its fitted variant'),
  K('edit', 'link', 'hash', '*', 'main.js, moglob-traffic.js, robotaxis.js, parkie.js', 'edit a character: cab, car, robotaxi, parkie; Drift edit mode'),
  K('trace', 'link', 'hash', ['drift'], 'main.js', "Drift's edit mode with its trace"),
  // ---- the deep link: panels and the look
  K('sexpr', 'link', 'hash', '*', 'main.js', 'open Live edit on the s-expression source'),
  K('live', 'link', 'hash', '*', 'main.js', 'open Live edit (live=source: on the source)'),
  K('nodes', 'link', 'hash', '*', 'main.js', 'open the node studio (nodes=instinct, nodes=map)'),
  K('flow', 'link', 'hash', ['lucid'], 'main.js', "open an artwork's flow view"),
  K('panel', 'link', 'hash', '*', 'main.js, anatomy-panel.js', 'panel=anatomy: open the Anatomy panel; panel=person: open the list of layers of the person; panel=design: open the design of her body'),
  K('senses', 'link', 'hash', '*', 'main.js', "open the agent's senses in Settings"),
  K('layers', 'link', 'hash', '*', 'main.js', 'open the Layers panel'),
  K('clear', 'link', 'hash', '*', 'main.js', 'the clear view (no panels)'),
  K('comp', 'link', 'both', '*', 'compositor.js', 'the compositor graph: the one key for looks and passes'),
  K('places', 'link', 'hash', '*', 'place-layers-scene.js', 'place layers shown'),
  K('world', 'link', 'search', '*', 'fink-world.js', 'world=1: the page is the world beside a FINK story (in a frame)', 'Titan agent'),
  K('drift', 'link', 'search', ['titancity'], 'fink-world.js, fink-drift.js', 'drift=1 with world=1: #titancity as the drift world beside a Drift story (inklet/finkapp/apps/drift.jsonld)'),
  // ---- parameters
  K('crowd', 'parameter', 'hash', ['moglob', 'london', 'titancity'], 'street-crowd.js, titan-city.js', 'people round the eye (0: none)'),
  K('people', 'parameter', 'hash', ['moglob', 'london', 'titancity'], 'street-crowd.js, titan-city.js', 'people=0: no crowd'),
  K('chars', 'parameter', 'hash', ['london'], 'lantern-market.js', 'people in the lantern market (0..600)'),
  K('aggression', 'parameter', 'hash', ['moglob'], 'rooftop-stand.js', "the rooftop stand: how close Squibb presses and how soon he comes back (0..1)"),
  K('gulls', 'parameter', 'hash', ['moglob'], 'rooftop-stand.js', 'the rooftop stand: the gulls round the tower (4..60; default by tier)'),
  K('shot', 'link', 'hash', ['moglob'], 'rooftop-stand.js', 'the rooftop stand: the first camera view (wide, chase, low, crumble, free)'),
  K('charbrain', 'parameter', 'hash', ['london'], 'lantern-market.js', 'charbrain=agent: an agent steers the market people'),
  K('charhour', 'parameter', 'hash', ['london'], 'lantern-market.js', "the market's starting hour"),
  K('charrate', 'parameter', 'hash', ['london'], 'lantern-market.js', "the market's clock rate"),
  K('traffic', 'parameter', 'hash', ['moglob', 'titancity'], 'moglob-traffic.js, robotaxis.js', 'self-driving cars in the loaded roads, cabs included; robotaxis in #titancity (0 or off: none)'),
  K('cabs', 'parameter', 'hash', ['moglob'], 'moglob-traffic.js', 'how many of the traffic cars are cabs'),
  K('splats', 'parameter', 'hash', ['london'], 'london-splats.js, main.js', 'the Docklands splat tiles: synth or trained'),
  // ---- device, tier, permission
  K('tier', 'device', 'both', '*', 'governor.js', 'the memory governor tier (quest, ios-phone, desktop ...)'),
  K('mem', 'device', 'both', '*', 'governor.js', 'memory budget in MB, or full'),
  K('tris', 'device', 'both', '*', 'governor.js', 'drawn triangles per eye, or off'),
  K('quality', 'device', 'search', '*', 'main.js', 'quality=lite'),
  K('lite', 'device', 'hash', '*', 'moglob.js, moglob-traffic.js, robotaxis.js, titan-city.js', 'the lite variant of a world'),
  K('surface', 'device', 'both', '*', 'atlas-controls.js', 'live, source, depth or points on WebGPU'),
  K('hour', 'parameter', 'hash', ['thames'], 'atlas-controls.js', 'UTC hours on 25 September 2026'),
  K('light', 'parameter', 'hash', ['thames'], 'atlas-controls.js', 'dawn, day, dusk or night'),
  K('water', 'parameter', 'hash', ['thames'], 'atlas-controls.js', 'glass, ripple or chop'),
  K('tide', 'parameter', 'hash', ['thames'], 'atlas-controls.js', 'tide phase from 0 to 1'),
  K('renderer', 'device', 'both', '*', 'renderer-choice.js', 'webgpu or webgl2'),
  K('fields', 'device', 'search', '*', 'field-mode.js', 'portable or standard SDF fields'),
  K('xr', 'device', 'search', '*', 'world-xr.js', 'xr=buffer: the XR copy path'),
  K('xrhz', 'device', 'search', '*', 'quest-xr.js', 'XR frame rate'),
  K('xrfov', 'device', 'search', '*', 'quest-xr.js', 'XR fixed foveation 0..1'),
  K('screen', 'device', 'search', '*', 'xr-ui.js', 'screen=1: XR as a flat screen; 0: stereo'),
  K('agentview', 'device', 'search', '*', 'main.js', 'agentview=1: the browser agent may move the view'),
  // ---- measurement, capture, development (the bench and the check scripts set them; no control in the app)
  K('bench', 'bench', 'search', '*', 'bench/api.js', 'a bench scenario'),
  K('benchab', 'bench', 'search', '*', 'bench/runner.js', 'an A/B switch of ab-toggles.js'),
  K('benchblock', 'bench', 'search', '*', 'bench/runner.js', 'A/B block frames'),
  K('benchcap', 'bench', 'search', '*', 'bench/runner.js', 'most seconds measured'),
  K('benchframes', 'bench', 'search', '*', 'bench/runner.js', 'frames needed'),
  K('benchscale', 'bench', 'search', '*', 'bench/runner.js', 'render scale'),
  K('benchwarm', 'bench', 'search', '*', 'bench/runner.js', 'warm-up seconds'),
  K('gputime', 'bench', 'search', '*', 'gpu-timing.js, bench/runner.js', 'GPU timestamps (split: per pass)'),
  K('offscreen', 'bench', 'search', '*', 'field-gpu.js, webmcp-world.js', 'headless capture'),
  K('debug', 'bench', 'search', '*', 'main.js', 'the frame meter (as fps)'),
  K('fps', 'bench', 'search', '*', 'main.js', 'the frame meter'),
  K('dev', 'bench', 'both', '*', 'main.js', 'the Tools button on the Share tab'),
  K('cammarkers', 'bench', 'both', '*', 'cameras.js', "frustum glyphs of the agents' cameras (xr: in XR too)"),
  K('shadowsize', 'bench', 'both', '*', 'gpu-shadow.js', 'shadow map texels'),
  K('shadowfar', 'bench', 'both', '*', 'gpu-shadow.js', 'shadow reach, metres'),
  K('shadowdebug', 'bench', 'both', '*', 'gpu-shadow.js', 'tint shadowed surfaces red (capture check)'),
  K('tiles', 'bench', 'hash', ['moglob'], 'moglob.js', 'another Moglob cell root'),
  K('dem', 'bench', 'hash', ['moglob'], 'moglob.js', 'another world-base root, or 0: no terrain'),
  K('site', 'bench', 'hash', ['moglob', 'atlas'], 'moglob.js, atlas.js', 'lon,lat of the streamed site or the Titan landing id'),
  K('sse', 'bench', 'hash', ['moglob'], 'moglob.js', 'cell screen-space error, px'),
  K('tsse', 'bench', 'hash', ['moglob'], 'moglob.js', 'terrain screen-space error, px'),
  K('budget', 'bench', 'hash', ['moglob'], 'moglob.js', 'vertex budget'),
  K('batch', 'bench', 'hash', ['moglob', 'titancity'], 'moglob.js, titan-city.js', 'batch=0: one draw per tile or block (comparison)'),
  K('gap', 'bench', 'hash', ['moglob'], 'moglob-gap.js', 'gap buildings: all, major or 0'),
  K('trees', 'bench', 'hash', ['moglob'], 'moglob-trees.js', 'trees=0: no SDF trees'),
  K('treeshare', 'bench', 'hash', ['moglob'], 'moglob-trees.js', "the trees' share of the vertex budget"),
  K('treefar', 'bench', 'hash', ['moglob'], 'moglob-trees.js', 'farthest tree drawn, metres'),
  K('rank', 'bench', 'hash', ['moglob'], 'moglob-traffic.js', 'rank slots, and cabs waiting there at the start (overdraw and vehicle measurements)'),
  K('cablive', 'bench', 'hash', ['moglob'], 'moglob-traffic.js', 'live SDF car budget near,mid,pixels (measurements)'),
  K('detail', 'bench', 'hash', ['titancity'], 'titan-city.js', 'full-detail radius, metres (measurement)'),
  K('graphics', 'device', 'hash', ['expedition'], 'expedition.js', "Drift City's graphics tier (full, lite, compact)", 'Titan agent'),
])

/** Keys removed on 2026-12-15 (one-off look flags and legacy switches, section 3c) and what does their work now. */
export const REMOVED_KEYS = Object.freeze({
  vehicles: 'vehicles=mesh (moglob-cabs.js, now moglob-traffic.js; robotaxis.js): the triangle-mesh cabs and robotaxis; the SDF fleets replaced them. To compare, build e2f03735',
  compact: 'compact=0 (moglob.js): the cells without the compact boxes; the compact boxes are the buildings',
  treestyle: 'treestyle=lod|instanced|blob|fine (moglob-trees.js): a look flag; the app draws lod; scripts/trees-dawn.mjs passes a style to treeOptions in Node',
  night: 'night (#london, main.js): time=night builds Docklands at night; the page writes time=night',
  haze: "haze=0 (#titancity, titan-city.js): a look flag; the compositor's layers node does it (comp=L.nohaze~main@person)",
  snow: 'snow=1 (#titancity, titan-city.js): a look flag; time=snow is the snow look, a story weather: snow the snow',
  tubes: 'tubes=0 (#titancity, titan-city.js): a layer cut with no user; the tubes are always drawn',
  signs: 'signs=0 (#titancity, titan-city.js): a layer cut with no user; the signs are always drawn',
  far: 'far=0 (#titancity, titan-city.js): a layer cut with no user; the far city is always drawn',
  wild: 'wild=0 (#titancity, titan-city.js): a layer cut; the bench A/B switch benchab=wild measures the forest',
  orbit: 'orbit=0 (#titancity, titan-city.js): a layer cut with no user; the planet is drawn from orbit height',
})

const byKey = new Map(URL_KEYS.map((k) => [k.key, k]))
/** The entry of a key, or null. */
export const urlKey = (key) => byKey.get(key) ?? null
/** Does a route read this key? (worlds '*' or the route listed.) */
export function keyFor(route, key) {
  const k = byKey.get(key)
  return !!k && (k.worlds === '*' || k.worlds.includes(route))
}
