// The compositor: a node graph from cameras to outputs. Pure data and rules,
// no DOM and no GPU, so that Node tests run it. The page runtime is
// src/compositor-view.js; the WebGPU style passes are engine/gpu-style.js;
// the editor sheet is src/compositor-panel.js; the tools are src/compositor-tools.js.
// Design, node list, presets, budget rules and costs: docs/compositor-20261215.md.
//
// A graph is a list of nodes. Each node has an id, a type and its inputs
// (`in`: ids of upstream nodes). Three kinds:
//   source   layers (what the world draws: buildings solid, ghost or off,
//            below ground, mirror, shadows), camera (any registered camera),
//            drone (copter, boat, walk: a moving camera)
//   process  camera operations (relief, telephoto, topdown) and image
//            operations (finish: the one tone-map and output node; pixel, lines, vectrex, paint)
//   output   main, inset, minimap, agent, record, xr
//   layer    part (one layer of one person: person-layers.js), operations on that
//            layer only (show, grade, light, outline, cut, push, glow, blur), and join,
//            which puts the layers together by depth and goes into a camera
// Each output walks upstream to one camera or drone, through camera
// operations, then image operations, in that order.

import { FINISH_TIERS, LOOKS, WATER_IDS } from './looks.js'
import { ALWAYS_WITH_SKIN, FIGURES, FIGURE_IDS, LAYERS, LAYER_IDS, NOT_WHILE_OPEN, OWN_PICTURES, PART_OPS, PART_OP_IDS, RETIRED, isIdle, opFromShort, opToShort, stateOf } from './person-layers.js'
import { DRESSED } from './shipped.js'

export { FINISH_TIERS }
export const COMPOSITOR_VERSION = 3
/** The inline vocabulary of the JSON-LD form (no remote context: CLAUDE.md, "JSON-LD: inline @vocab only"). */
export const VOCAB = 'https://danbri.github.io/glitchcan-minigam/lucidleangoose/ns/compositor#'

const num = (min, max, value, label) => ({ type: 'number', min, max, default: value, label })
const pick = (values, value, label) => ({ type: 'enum', values, default: value, label })
const bool = (value, label) => ({ type: 'boolean', default: value, label })
const text = (value, label) => ({ type: 'text', default: value, label })

/**
 * Node types. kind: source | camera-op | image-op | output. params: editable
 * values with their ranges. inputs: how many upstream nodes (0, 1, or 'any').
 * webgl2: whether the WebGL2 stage does it (docs/compositor-20261215.md, section 5).
 */
export const NODE_TYPES = Object.freeze({
  layers: {
    kind: 'source',
    label: 'Layers',
    note: 'What the world draws. Buildings solid, see-through (ghost) or hidden; below ground with a cut height and gauge; the water mirror, sun shadows, the sky\'s cloud layer, the street smog (Titan) and the height haze (Titan) on or off; the water\'s optics (dock, river, sea, or auto by place: how far one sees into it and under it, looks.js WATERS); The layers of a person are part nodes.',
    inputs: 0,
    webgl2: true,
    params: {
      buildings: pick(['solid', 'ghost', 'off'], 'solid', 'Buildings'),
      under: bool(false, 'Below ground'),
      cut: num(-40, 60, 2, 'Cut height, m above ODN'),
      mirror: bool(true, 'Water mirror'),
      shadows: bool(true, 'Sun shadows'),
      clouds: bool(true, 'Cloud layer of the sky'),
      smog: bool(true, 'Street smog (Titan)'),
      haze: bool(true, 'Height haze (Titan)'),
      water: pick(WATER_IDS, 'auto', 'Water optics: murk and colour under the surface (auto: by place)'),
    },
  },
  part: {
    kind: 'part',
    label: 'Layer of a person',
    note: 'One layer of one person, for example the shirt of Ana. The nodes after it change only this layer; join puts the layers together. A layer with no data draws nothing.',
    inputs: 0,
    webgl2: false,
    params: { figure: pick(FIGURE_IDS, 'ana', 'Person'), layer: pick(LAYER_IDS, 'skin', 'Layer') },
  },
  ...Object.fromEntries(PART_OP_IDS.map((k) => [k, { kind: 'part-op', label: PART_OPS[k].label, note: PART_OPS[k].note, inputs: 1, webgl2: false, params: PART_OPS[k].params }])),
  join: {
    kind: 'join',
    label: 'Join the layers',
    note: 'Puts the layers of the people together, the nearest in front. Goes into a camera. A layer with no node is drawn as it is.',
    inputs: 'any',
    webgl2: false,
    params: {},
  },
  camera: {
    kind: 'source',
    label: 'Camera',
    note: 'Any registered camera: person (your view), look:<agent>, cam-<n>, follow:<character>.',
    inputs: 'any',
    webgl2: true,
    params: { camera: text('person', 'Camera id') },
  },
  drone: {
    kind: 'source',
    label: 'Drone',
    note: 'A moving camera: copter (circles at 120 m), boat (the Thames centre line, 3 m up), walk (Crumble\'s loop, 1.7 m eye). Ride: the person\'s eye at the drone. Watch: a marker and a panel.',
    inputs: 'any',
    webgl2: true,
    params: {
      vehicle: pick(['copter', 'boat', 'walk'], 'copter', 'Vehicle'),
      speed: num(0.2, 5, 1, 'Speed (x)'),
      ride: bool(false, 'Ride (move your view with it)'),
    },
  },
  relief: {
    kind: 'camera-op',
    label: 'Vertical exaggeration',
    note: 'A y scale of the drawn camera (as Moglob ?vz=): heights x vz on screen; tools and picking keep true heights.',
    inputs: 1,
    webgl2: true,
    params: { vz: num(1, 5, 1, 'vz') },
  },
  telephoto: {
    kind: 'camera-op',
    label: 'Telephoto (near orthographic)',
    note: 'The camera far back along its line of sight with a narrow lens, for pixel art: pitch fixed, heading in quarter turns.',
    inputs: 1,
    webgl2: true,
    params: { pitch: num(10, 80, 30, 'Pitch, degrees'), snap: num(0, 90, 90, 'Heading step, degrees (0: free)'), offset: num(0, 90, 45, 'Heading offset, degrees'), factor: num(2, 30, 10, 'Distance factor') },
  },
  topdown: {
    kind: 'camera-op',
    label: 'Top down',
    note: 'Straight down over the camera\'s looked-at point, north up: the minimap camera.',
    inputs: 1,
    webgl2: true,
    params: { height: num(100, 20000, 1500, 'Height, m'), fov: num(10, 80, 40, 'Lens, degrees') },
  },
  finish: {
    kind: 'image-op',
    label: 'Finish (tone map, glow, grade)',
    note: 'The one output node of the scene\'s linear light: glow from the bright light (bloom), contact shade and aerial haze from depth, depth of field, exposure, the tone curve and the grade of a look (auto: the look of the place and time, LOOK_RULES), a vignette. One full-screen pass and a quarter-size glow pass. No noise that moves: stable in motion and the same for both eyes.',
    inputs: 1,
    webgl2: false,
    params: {
      look: pick(['auto', ...Object.keys(LOOKS)], 'auto', 'Look'),
      exposure: num(0.25, 4, 1, 'Exposure (x the look\'s)'),
      glow: num(0, 2, 1, 'Glow (x the look\'s)'),
      haze: num(0, 1, 0.35, 'Aerial haze'),
      ao: num(0, 1, 0.6, 'Contact shade'),
      vignette: num(0, 1, 1, 'Vignette (x the look\'s)'),
      focus: pick(['auto', 'on', 'off'], 'auto', 'Depth of field (auto: the look\'s)'),
    },
  },
  film: {
    kind: 'image-op',
    label: 'Camera and film',
    note: 'What a real camera adds, inside the pass of the finish: grain, a lens that is not perfectly sharp, a warm ring round points that are nearly white, and blacks that are not quite black. 1 as at the start of Ana, 0 off. Phones have grain and blacks only (no reads). Not in a headset.',
    inputs: 1,
    webgl2: false,
    params: {
      grain: num(0, 4, 1, 'Grain'),
      soft: num(0, 2, 1, 'Softness of the lens'),
      halo: num(0, 4, 1, 'Ring round bright points'),
      fade: num(0, 4, 1, 'Raised blacks'),
    },
  },
  pixel: {
    kind: 'image-op',
    label: 'Pixel art',
    note: 'Art pixels of size px, dark outlines where brightness or depth steps, 32 colours (Moglob ?style=pixel).',
    inputs: 1,
    webgl2: false,
    params: { px: num(1, 12, 3, 'Art pixel, device px'), edge: num(0.02, 1, 0.16, 'Outline threshold') },
  },
  lines: {
    kind: 'image-op',
    label: 'Line drawing',
    note: 'Pen lines on paper from depth steps, creases and colour edges (Moglob ?style=lines).',
    inputs: 1,
    webgl2: false,
    params: { width: num(0.5, 4, 1, 'Pen width, px'), wash: num(0, 0.6, 0.14, 'Colour wash') },
  },
  vectrex: {
    kind: 'image-op',
    label: 'Vector CRT',
    note: 'Blue-white phosphor lines on black with a glow, an afterglow and a slight flicker; no scanlines (Moglob ?style=vectrex, ?crt=overlay).',
    inputs: 1,
    webgl2: false,
    params: { overlay: bool(false, 'Colour overlay'), glow: num(0, 2, 1, 'Glow'), persistence: num(0, 0.95, 0.7, 'Afterglow') },
  },
  paint: {
    kind: 'image-op',
    label: 'Painted',
    note: 'Brush dabs on a jittered screen grid, each the mean colour of its footprint, along the image gradient; smaller on edges, larger far away; canvas grain (Moglob ?style=paint). Fewer dabs while the camera moves.',
    inputs: 1,
    webgl2: false,
    params: { dab: num(3, 24, 7, 'Dab, CSS px'), scale: num(0.25, 1, 0.5, 'Dab pass resolution'), fidelity: num(0, 1, 0.35, 'Sharp edges share') },
  },
  main: {
    kind: 'output',
    label: 'Main view',
    note: 'The page\'s full screen view. Exactly one.',
    inputs: 1,
    webgl2: true,
    params: {},
  },
  inset: {
    kind: 'output',
    label: 'Inset (picture in picture)',
    note: 'A small panel at the lower right, at a low size and rate (budget by tier).',
    inputs: 1,
    webgl2: false,
    params: { label: text('Inset', 'Label'), corner: pick(['br', 'bl', 'tr', 'tl'], 'br', 'Corner') },
  },
  minimap: {
    kind: 'output',
    label: 'Minimap',
    note: 'A square panel, top down, north up, a dot where you are.',
    inputs: 1,
    webgl2: false,
    params: { corner: pick(['tr', 'tl', 'br', 'bl'], 'tr', 'Corner') },
  },
  agent: {
    kind: 'output',
    label: 'Agent view panel',
    note: 'Another camera (an AI agent\'s look camera, a story\'s or an installation\'s) in a panel with its owner\'s name.',
    inputs: 1,
    webgl2: false,
    params: { corner: pick(['bl', 'br', 'tl', 'tr'], 'bl', 'Corner') },
  },
  record: {
    kind: 'output',
    label: 'Record (screenshot)',
    note: 'A still of its input with the credit strip from the sources registry (capture_view). Draws nothing until asked.',
    inputs: 1,
    webgl2: true,
    params: { quality: num(0.5, 0.95, 0.85, 'JPEG quality') },
  },
  xr: {
    kind: 'output',
    label: 'XR eyes',
    note: 'The headset\'s two eyes (one stereo camera). In this version the eyes take the layers only; camera and image operations are off in a headset (comfort and cost).',
    inputs: 1,
    webgl2: true,
    params: {},
  },
})

export const KINDS = Object.freeze(['part', 'part-op', 'join', 'source', 'camera-op', 'image-op', 'output'])

/**
 * Typed sockets. Each node kind takes inputs of some socket types and gives one output type:
 * layers (what the world draws), view (a camera pose and projection, not yet drawn) and image (a drawn picture).
 * A camera operation needs a view; an image operation takes a view (drawn there) or an image; an output takes either.
 */
export const SOCKETS = Object.freeze({
  layers: { in: [], out: 'layers' },
  part: { in: [], out: 'part' },
  'part-op': { in: ['part'], out: 'part' },
  join: { in: ['part'], out: 'layers' },
  camera: { in: ['layers'], out: 'view' },
  drone: { in: ['layers'], out: 'view' },
  'camera-op': { in: ['view'], out: 'view' },
  'image-op': { in: ['view', 'image'], out: 'image' },
  output: { in: ['view', 'image'], out: null },
})
/**
 * The colour space of the images. The scene draws linear light into a float target (scene-output.js; display levels
 * in an 8-bit target on the Quest tier); the finish node is the one conversion to display levels (tone curve and
 * grade); the styles and the outputs take display levels. A chain with no finish gets the bare transform (the
 * neutral curve) before its style or output.
 */
export const IMAGE_SPACES = Object.freeze({ scene: 'linear', finish: 'display', styles: 'display', outputs: 'display' })

/**
 * Cost class of each node, in full-screen passes at the output's size (1 = one fragment pass over the picture).
 * Camera operations change only the camera matrix (0). A panel output is a second render of the world, given as
 * its pixel share of a phone screen plus the scene draw (an estimate: measured costs are in the design doc).
 */
export const COSTS = Object.freeze({
  layers: 0, part: 0, join: 0, ...Object.fromEntries(PART_OP_IDS.map((k) => [k, PART_OPS[k].passes])), camera: 0, drone: 0, relief: 0, telephoto: 0, topdown: 0,
  finish: 1, film: 0, pixel: 1, lines: 1, vectrex: 1.5, paint: 2,
  main: 0, record: 0, xr: 0, inset: 1, minimap: 1, agent: 1,
})
/** Full-screen passes a tier affords for the image operations of the main output (the linter warns past it). */
export const PASS_BUDGET = Object.freeze({ desktop: 6, mac: 6, 'desktop-low': 4, 'ios-tablet': 3, 'ios-phone': 2, phone: 2, 'phone-low': 1, quest: 1 })

/** The socket types of a node type: { in: [...], out }. */
export function socketsOf(type) {
  const t = NODE_TYPES[type]
  if (!t) return null
  return SOCKETS[type] ?? SOCKETS[t.kind]
}
export const STYLE_TYPES = Object.freeze(['pixel', 'lines', 'vectrex', 'paint'])
const PANEL_TYPES = ['inset', 'minimap', 'agent']
const MAX_NODES = 128
const ID = /^[A-Za-z][A-Za-z0-9_-]{0,31}$/
const CAMERA_ID = /^[A-Za-z0-9_:-]{1,64}$/

export class CompositorError extends Error {}
// The anatomy x-ray's inner layers as letters, in panel order (characters/anatomy-view.js ANATOMY_LAYERS).
const ANATOMY_LETTERS = 'bsfmj'
function anatomyLetters(text) {
  const s = String(text ?? '')
  for (const ch of s) if (!ANATOMY_LETTERS.includes(ch)) fail('The x-ray layers: letters of b (bones), s (sinew), f (fat), m (muscles), j (joints); not ' + JSON.stringify(ch) + '.')
  return [...ANATOMY_LETTERS].filter((ch) => s.includes(ch)).join('')
}
const fail = (msg) => {
  throw new CompositorError(msg)
}

/** The default value of every parameter of a type. */
export function defaults(type) {
  const spec = NODE_TYPES[type]
  if (!spec) fail('Unknown node type ' + type + '. Types: ' + Object.keys(NODE_TYPES).join(', ') + '.')
  return Object.fromEntries(Object.entries(spec.params).map(([k, p]) => [k, p.default]))
}

function checkParam(type, key, p, v) {
  const where = type + '.' + key
  if (p.type === 'number') {
    const n = Number(v)
    if (!Number.isFinite(n)) fail(where + ' must be a number.')
    if (n < p.min || n > p.max) fail(where + ' must be ' + p.min + ' to ' + p.max + '.')
    return n
  }
  if (p.type === 'boolean') {
    if (v === true || v === 'true' || v === 1 || v === '1' || v === 'on') return true
    if (v === false || v === 'false' || v === 0 || v === '0' || v === 'off') return false
    fail(where + ' must be true or false.')
  }
  if (p.type === 'enum') {
    if (!p.values.includes(String(v))) fail(where + ' must be one of ' + p.values.join(', ') + '.')
    return String(v)
  }
  const s = String(v)
  if (s.length > 64) fail(where + ' is 64 characters at most.')
  return s
}

/**
 * Check and complete a graph: { nodes: [{ id, type, in, ...params }] }.
 * Returns a new graph with every parameter present. Throws CompositorError.
 */
export function normalise(graph) {
  if (!graph || !Array.isArray(graph.nodes)) fail('A graph has a nodes list.')
  if (graph.nodes.length > MAX_NODES) fail(MAX_NODES + ' nodes at most.')
  if (graph.version != null && Number(graph.version) > COMPOSITOR_VERSION) fail('Graph version ' + graph.version + ' is newer than this runtime (' + COMPOSITOR_VERSION + ').')
  graph = migrate(graph)
  const ids = new Set()
  const nodes = graph.nodes.map((raw) => {
    if (!raw || typeof raw !== 'object') fail('Each node is an object.')
    const { id, type } = raw
    if (!ID.test(String(id))) fail('Node id ' + JSON.stringify(id) + ': a letter, then up to 31 letters, digits, _ or -.')
    if (ids.has(id)) fail('Duplicate node id ' + id + '.')
    ids.add(id)
    const spec = NODE_TYPES[type]
    if (!spec) fail('Unknown node type ' + type + ' (node ' + id + '). Types: ' + Object.keys(NODE_TYPES).join(', ') + '.')
    // Links: ids (in: ['cam']) or typed (in: { view: ['cam', 'out'] }, the socket name, then node and output).
    const inputs =
      raw.in == null
        ? []
        : Array.isArray(raw.in)
          ? raw.in.map(String)
          : typeof raw.in === 'object'
            ? Object.values(raw.in).map((v) => String(Array.isArray(v) ? v[0] : v))
            : [String(raw.in)]
    const out = { id, type, in: inputs }
    for (const [k, p] of Object.entries(spec.params)) out[k] = raw[k] === undefined ? p.default : checkParam(type, k, p, raw[k])
    if (type === 'camera' && !CAMERA_ID.test(out.camera)) fail('camera.camera: a registered camera id (person, look:<caller>, cam-<n>).')
    for (const k of Object.keys(raw))
      if (!['id', 'type', 'in', '@type', 'label'].includes(k) && !(k in spec.params)) fail('Node ' + id + ' (' + type + ') has no parameter ' + k + '.')
    if (raw.label != null && !('label' in spec.params)) out.title = String(raw.label).slice(0, 40)
    return out
  })
  const byId = new Map(nodes.map((n) => [n.id, n]))
  for (const n of nodes) {
    const spec = NODE_TYPES[n.type]
    for (const from of n.in) {
      const up = byId.get(from)
      if (!up) fail('Node ' + n.id + ' takes input from ' + from + ', which is not in the graph.')
      if (NODE_TYPES[up.type].kind === 'output') fail('Node ' + n.id + ': an output (' + from + ') has no downstream.')
    }
    if (spec.inputs === 0 && n.in.length) fail(n.type + ' (' + n.id + ') takes no input.')
    if (spec.inputs === 1 && n.in.length !== 1) fail(n.type + ' (' + n.id + ') takes exactly one input.')
    if (spec.inputs === 'any') for (const from of n.in) {
      const got = socketsOf(byId.get(from).type).out, want = socketsOf(n.type).in
      if (!want.includes(got)) fail(n.type + ' (' + n.id + ') takes only ' + (n.type === 'join' ? 'layers of a person (part)' : 'a layers node or a join') + ' as input.')
    }
    if (spec.kind === 'part-op' && socketsOf(byId.get(n.in[0]).type).out !== 'part') fail(n.type + ' (' + n.id + ') takes a part or an operation on a part.')
  }
  const count = (t) => nodes.filter((n) => n.type === t).length
  if (count('main') !== 1) fail('A graph has exactly one main output.')
  if (count('layers') > 1) fail('One layers node at most.')
  if (count('join') > 1) fail('One join at most.')
  if (count('xr') > 1) fail('One xr output at most.')
  if (count('record') > 2) fail('Two record outputs at most.')
  if (nodes.filter((n) => PANEL_TYPES.includes(n.type)).length > 4) fail('Four panels (inset, minimap, agent) at most.')
  const g = { version: COMPOSITOR_VERSION, nodes }
  if (graph.preset) g.preset = String(graph.preset)
  partsOf(g) // checks the chains of the layers
  for (const o of nodes.filter((n) => NODE_TYPES[n.type].kind === 'output')) chainOf(g, o.id) // checks order and cycles
  return g
}

/**
 * The chain of an output: { output, source, cameraOps, imageOps, layers }, walking upstream.
 * Camera operations come before image operations; a cycle or a missing source is an error.
 */
export function chainOf(graph, outputId) {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]))
  const output = byId.get(outputId)
  if (!output) fail('No node ' + outputId + '.')
  const seen = new Set([outputId])
  const imageOps = [],
    cameraOps = []
  let at = byId.get(output.in[0])
  while (at && NODE_TYPES[at.type].kind !== 'source') {
    if (seen.has(at.id)) fail('The graph has a cycle at ' + at.id + '.')
    seen.add(at.id)
    const kind = NODE_TYPES[at.type].kind
    if (kind === 'image-op') {
      if (cameraOps.length) fail('Output ' + outputId + ': ' + at.type + ' (an image operation) is upstream of a camera operation; camera operations come first.')
      imageOps.unshift(at)
    } else cameraOps.unshift(at)
    at = byId.get(at.in[0])
  }
  if (!at || !['camera', 'drone'].includes(at.type)) fail('Output ' + outputId + ' does not reach a camera or a drone.')
  if (imageOps.filter((n) => STYLE_TYPES.includes(n.type)).length > 1) fail('Output ' + outputId + ': one style (pixel, lines, vectrex, paint) at most.')
  if (imageOps.filter((n) => n.type === 'finish').length > 1) fail('Output ' + outputId + ': one finish node at most.')
  const fi = imageOps.findIndex((n) => n.type === 'finish'),
    si = imageOps.findIndex((n) => STYLE_TYPES.includes(n.type)),
    ci = imageOps.findIndex((n) => n.type === 'film')
  if (imageOps.filter((n) => n.type === 'film').length > 1) fail('Output ' + outputId + ': one film node at most.')
  if (ci >= 0 && (fi < 0 || ci < fi || (si >= 0 && ci > si))) fail('Output ' + outputId + ': film comes after a finish and before a style.')
  if (fi >= 0 && si >= 0 && fi > si) fail('Output ' + outputId + ': the finish comes before a style.')
  const layersId = at.in.find((id) => byId.get(id)?.type === 'layers')
  return { output, source: at, cameraOps, imageOps, layers: layersId ? byId.get(layersId) : null }
}

/**
 * The operations on the layers of each person: { [figure]: { [layer]: { [operation]: values } } }.
 * Only layers that reach the join count. One node for each layer, and each operation once.
 */
export function partsOf(graph) {
  const byId = new Map(graph.nodes.map((n) => [n.id, n])), out = {}, join = graph.nodes.find((n) => n.type === 'join')
  for (const from of join?.in ?? []) {
    const ops = {}, seen = new Set()
    let at = byId.get(from)
    while (NODE_TYPES[at.type].kind === 'part-op') {
      if (seen.has(at.id)) fail('The graph has a cycle at ' + at.id + '.')
      seen.add(at.id)
      if (ops[at.type]) fail('Node ' + at.id + ': one ' + at.type + ' for each layer.')
      ops[at.type] = paramsOf(at)
      at = byId.get(at.in[0])
    }
    const mine = (out[at.figure] ??= {})
    if (mine[at.layer]) fail('Node ' + at.id + ': ' + at.figure + ' ' + at.layer + ' has a node already.')
    mine[at.layer] = ops
  }
  return out
}

/** Put a part with its join into a raw graph (changes the graph). Returns the id of the last node of that layer. */
function addPart(graph, figure, layer) {
  const free = (base) => {
    let id = base.slice(0, 32), k = 2
    while (graph.nodes.some((n) => n.id === id)) id = base.slice(0, 29) + k++
    return id
  }
  const join = graph.nodes.find((n) => n.type === 'join') ?? (() => {
    const j = { id: free('people'), type: 'join', in: [] }
    graph.nodes.push(j)
    for (const n of graph.nodes) if (n.type === 'camera' || n.type === 'drone') n.in = [...[n.in ?? []].flat(), j.id]
    return j
  })()
  const up = (id) => { let n = graph.nodes.find((x) => x.id === id); while (n && n.type !== 'part') n = graph.nodes.find((x) => x.id === [n.in].flat()[0]); return n }
  const at = join.in.findIndex((id) => { const p = up(id); return p?.figure === figure && p.layer === layer })
  if (at >= 0) return { join, at, free }
  const p = { id: free(figure + '-' + layer), type: 'part', figure, layer, in: [] }
  graph.nodes.push(p)
  join.in.push(p.id)
  return { join, at: join.in.length - 1, free }
}

/**
 * Change one operation on one layer of a person, and return a new graph. values: the parameters that change;
 * null takes the operation away. With no operation the layer only gets its node.
 */
export function setPart(graph, figure, layer, op = null, values = {}) {
  const g = structuredClone(normalise(graph))
  delete g.preset
  if (!FIGURES[figure]) fail('Unknown person ' + figure + '. ' + FIGURE_IDS.join(', ') + '.')
  if (!LAYER_IDS.includes(layer)) fail('Unknown layer ' + layer + '. Layers: ' + LAYER_IDS.join(', ') + '.')
  if (op && !PART_OPS[op]) fail('Unknown operation ' + op + '. Operations: ' + PART_OP_IDS.join(', ') + '.')
  const { join, at, free } = addPart(g, figure, layer), chain = []
  if (!op) return normalise(g)
  for (let n = g.nodes.find((x) => x.id === join.in[at]); n; n = g.nodes.find((x) => x.id === n.in[0])) chain.push(n)
  const old = chain.find((n) => n.type === op)
  if (values === null) {
    if (!old) return normalise(g)
    for (const n of g.nodes) n.in = n.in.map((id) => (id === old.id ? old.in[0] : id))
    g.nodes = g.nodes.filter((n) => n !== old)
  } else if (old) Object.assign(old, values)
  else {
    const n = { id: free(figure + '-' + layer + '-' + op), type: op, in: [join.in[at]], ...values }
    g.nodes.push(n)
    join.in[at] = n.id
  }
  return normalise(g)
}
/** Every layer of a person as a node, so that the graph shows them all. */
export function withAllParts(graph, figure, ids = LAYERS.map((l) => l.id)) {
  const g = structuredClone(normalise(graph))
  delete g.preset
  for (const id of ids) addPart(g, figure, id)
  return normalise(g)
}

// Version 2 had the x-ray of the anatomy panel's character on the layers node: skin (solid, ghost, off) and anatomy
// (letters). Now these are parts of the figure 'character'.
const XRAY = { b: 'bones', s: 'sinew', f: 'fat', m: 'muscles', j: 'joints' }, GHOST_SKIN = 0.35
/** Without the nodes of layers that the app no longer has (RETIRED). */
function withoutRetired(graph) {
  const inputs = (n) => (n.in == null ? [] : Array.isArray(n.in) ? n.in : typeof n.in === 'object' ? Object.values(n.in) : [n.in]).map((v) => String(Array.isArray(v) ? v[0] : v)), gone = new Set(graph.nodes.filter((n) => n?.type === 'part' && RETIRED.includes(n.layer)).map((n) => n.id))
  if (!gone.size) return graph
  for (let more = true; more; ) { more = false; for (const n of graph.nodes) if (!gone.has(n?.id) && (NODE_TYPES[n?.type]?.kind === 'part-op' || n?.type === 'join') && inputs(n).length && inputs(n).every((id) => gone.has(id))) { gone.add(n.id); more = true } }
  return { ...graph, nodes: graph.nodes.filter((n) => !gone.has(n?.id)).map((n) => (n && inputs(n).some((id) => gone.has(id)) ? { ...n, in: inputs(n).filter((id) => !gone.has(id)) } : n)) }
}
function migrate(graph) {
  graph = withoutRetired(graph)
  const lay = graph.nodes.find((n) => n?.type === 'layers')
  if (!lay || (lay.skin === undefined && lay.anatomy === undefined)) return graph
  const g = structuredClone(graph), node = g.nodes.find((n) => n.type === 'layers'), { skin = 'solid', anatomy = '' } = node
  delete node.skin
  delete node.anatomy
  if (!['solid', 'ghost', 'off'].includes(skin)) fail('layers.skin must be one of solid, ghost, off.')
  const letters = anatomyLetters(anatomy)
  for (const n of g.nodes) if (n.in != null && !Array.isArray(n.in)) n.in = (typeof n.in === 'object' ? Object.values(n.in) : [n.in]).map((v) => String(Array.isArray(v) ? v[0] : v))
  const show = (layer, clear) => {
    const { join, at, free } = addPart(g, 'character', layer), n = { id: free('character-' + layer + '-show'), type: 'show', clear, in: [join.in[at]] }
    g.nodes.push(n)
    join.in[at] = n.id
  }
  if (skin !== 'solid') show('skin', skin === 'ghost' ? GHOST_SKIN : 0)
  for (const ch of letters) show(XRAY[ch], 1)
  return g
}
/** The x-ray of the anatomy panel's character: { skin: solid|ghost|off, anatomy: letters }. */
export function xrayOf(graph) {
  const c = partsOf(graph).character ?? {}, clear = c.skin?.show?.clear ?? 1
  return { skin: clear >= 1 ? 'solid' : clear > 0 ? 'ghost' : 'off', anatomy: Object.entries(XRAY).filter(([, id]) => (c[id]?.show?.clear ?? 0) > 0).map(([k]) => k).join('') }
}
/** A graph with another x-ray. change: { skin, anatomy }, each optional. */
export function setXray(graph, change) {
  const { skin, anatomy } = { ...xrayOf(normalise(graph)), ...change }, letters = anatomyLetters(anatomy)
  let g = setPart(graph, 'character', 'skin', 'show', skin === 'solid' ? null : { clear: skin === 'ghost' ? GHOST_SKIN : 0 })
  for (const [k, id] of Object.entries(XRAY)) g = setPart(g, 'character', id, 'show', letters.includes(k) ? { clear: 1 } : null)
  return g
}

/** The layers settings that apply (the graph's layers node, else the defaults). */
export function layersOf(graph) {
  return graph.nodes.find((n) => n.type === 'layers') ?? { id: null, type: 'layers', in: [], ...defaults('layers') }
}

/**
 * The plan of a graph: what the runtime draws. Each output with its camera
 * source, the camera operations folded into one object, the finish (the tone
 * map, glow and grade; null: the bare transform) and the style (one of
 * STYLE_TYPES or null) with its parameters.
 */
export function plan(graph) {
  const g = normalise(graph)
  const outputs = g.nodes
    .filter((n) => NODE_TYPES[n.type].kind === 'output')
    .map((o) => {
      const c = chainOf(g, o.id)
      const style = c.imageOps.find((n) => STYLE_TYPES.includes(n.type)) ?? null
      const finish = c.imageOps.find((n) => n.type === 'finish') ?? null
      const film = c.imageOps.find((n) => n.type === 'film') ?? null
      const ops = {}
      for (const op of c.cameraOps) ops[op.type] = { ...op }
      return {
        id: o.id,
        type: o.type,
        params: { ...o },
        source: c.source.type === 'camera' ? { camera: c.source.camera } : { drone: c.source.vehicle, speed: c.source.speed, ride: c.source.ride },
        sourceId: c.source.id,
        camera: ops,
        style: style ? { type: style.type, ...paramsOf(style) } : null,
        finish: finish ? { type: 'finish', ...paramsOf(finish) } : null,
        ...(film && { film: paramsOf(film) }),
      }
    })
  return { layers: paramsOf(layersOf(g)), figures: partsOf(g), outputs, graph: g }
}
function paramsOf(n) {
  const out = {}
  for (const k of Object.keys(NODE_TYPES[n.type].params)) out[k] = n[k]
  return out
}

// ---------- presets
const L = (extra = {}) => ({ id: 'scene', type: 'layers', ...extra })
const person = (id = 'you') => ({ id, type: 'camera', camera: 'person', in: ['scene'] })
const styled = (type, params = {}, pre = []) => [L(), person(), ...pre, { id: type, type, in: [pre.at(-1)?.id ?? 'you'], ...params }, { id: 'main', type: 'main', in: [type] }]

export const PRESETS = Object.freeze({
  default: {
    label: 'Default',
    note: 'Your camera, the finish (glow, tone curve and grade of the look of the place and time; contact shade, haze and depth of field where the tier affords them), the main view.',
    nodes: [L(), person(), { id: 'finish', type: 'finish', in: ['you'] }, { id: 'main', type: 'main', in: ['finish'] }],
  },
  film: {
    label: 'Camera and film',
    note: 'The default with the film node, so that its numbers can be moved.',
    nodes: [L(), person(), { id: 'finish', type: 'finish', in: ['you'] }, { id: 'film', type: 'film', in: ['finish'] }, { id: 'main', type: 'main', in: ['film'] }],
  },
  clean: {
    label: 'No film',
    note: 'The default without grain, softness, ring and raised blacks.',
    nodes: [L(), person(), { id: 'finish', type: 'finish', in: ['you'] }, { id: 'film', type: 'film', grain: 0, soft: 0, halo: 0, fade: 0, in: ['finish'] }, { id: 'main', type: 'main', in: ['film'] }],
  },
  plain: { label: 'Plain', note: 'Your camera to the main view with no finish: the bare transform (neutral curve), no glow, no grade.', nodes: [L(), person(), { id: 'main', type: 'main', in: ['you'] }] },
  pixel: {
    label: 'Pixel art',
    note: 'Art pixels, outlines, 32 colours, from your camera. (A telephoto node gives the near-orthographic look near the ground; from high up it puts the camera in the fog.)',
    nodes: styled('pixel'),
  },
  lines: { label: 'Line drawing', note: 'Pen lines on paper.', nodes: styled('lines') },
  vectrex: { label: 'Vector CRT', note: 'Phosphor lines on black, glow and afterglow.', nodes: styled('vectrex') },
  'vectrex-overlay': { label: 'Vector CRT, colour overlay', note: 'As Vector CRT with the scene\'s colours faint under the lines (?crt=overlay).', nodes: styled('vectrex', { overlay: true }) },
  paint: { label: 'Painted', note: 'Brush dabs, fewer while the camera moves.', nodes: styled('paint') },
  ghost: { label: 'Ghost buildings', note: 'See-through buildings (?bmode=ghost).', nodes: [L({ buildings: 'ghost' }), person(), { id: 'main', type: 'main', in: ['you'] }] },
  under: {
    label: 'Below ground',
    note: 'Buildings see-through, tunnels, basements and indoor levels, the cut at 2 m above ODN with the depth gauge (?view=under).',
    nodes: [L({ buildings: 'ghost', under: true, cut: 2 }), person(), { id: 'main', type: 'main', in: ['you'] }],
  },
  relief: { label: 'Vertical exaggeration x3', note: 'Heights x 3 on screen (?vz=3).', nodes: [L(), person(), { id: 'vz', type: 'relief', vz: 3, in: ['you'] }, { id: 'main', type: 'main', in: ['vz'] }] },
  minimap: {
    label: 'Minimap and main',
    note: 'Your view, and a top-down panel over the point you look at, north up.',
    nodes: [L(), person(), { id: 'main', type: 'main', in: ['you'] }, { id: 'top', type: 'topdown', in: ['you'] }, { id: 'map', type: 'minimap', in: ['top'] }],
  },
  agent: {
    label: 'Agent inset',
    note: 'Your view, and the browser agent\'s look camera in a panel.',
    nodes: [L(), person(), { id: 'main', type: 'main', in: ['you'] }, { id: 'agentcam', type: 'camera', camera: 'look:browser-agent', in: ['scene'] }, { id: 'panel', type: 'agent', in: ['agentcam'] }],
  },
  'drone-watch': {
    label: 'Drone (watch)',
    note: 'Your view, and the copter\'s camera in a panel with a marker where it flies.',
    nodes: [L(), person(), { id: 'main', type: 'main', in: ['you'] }, { id: 'copter', type: 'drone', vehicle: 'copter', in: ['scene'] }, { id: 'panel', type: 'inset', label: 'Copter', in: ['copter'] }],
  },
  'drone-ride': {
    label: 'Drone (ride)',
    note: 'Your eye at the copter\'s.',
    nodes: [L(), { id: 'copter', type: 'drone', vehicle: 'copter', ride: true, in: ['scene'] }, { id: 'main', type: 'main', in: ['copter'] }],
  },
  'boat-ride': { label: 'Boat (ride)', note: 'Your eye on a boat on the Thames centre line.', nodes: [L(), { id: 'boat', type: 'drone', vehicle: 'boat', ride: true, in: ['scene'] }, { id: 'main', type: 'main', in: ['boat'] }] },
  'walk-ride': { label: 'Walk (ride)', note: 'Your eye at 1.7 m on Crumble\'s walking loop.', nodes: [L(), { id: 'walker', type: 'drone', vehicle: 'walk', ride: true, in: ['scene'] }, { id: 'main', type: 'main', in: ['walker'] }] },
})

/** A preset as a graph (normalised). */
export function presetGraph(id) {
  const p = PRESETS[id]
  if (!p) fail('Unknown preset ' + id + '. Presets: ' + Object.keys(PRESETS).join(', ') + '.')
  return normalise({ preset: id, nodes: p.nodes })
}

// ---------- the deep link (short form)
// comp=<preset>, or outputs joined by ~, each <output>@<source>[.<op>[:<value>]]*
// Sources: a camera id (person, look:browser-agent, cam-2 ...) or drone:copter|boat|walk (drone:boat:ride to ride).
// Ops (in order, camera ops first): vz:<n>, tele, top[:<height m>], finish[:<look>[:x<exposure, per cent>]], film[:<grain>_<soft>_<ring>_<blacks>, per cent],
// pixel[:<px>], lines, vectrex[:overlay], paint[:<dab>]. Layers: a leading
// L.<buildings>[.under[:<cut>]][.nomirror][.noshadows][.noclouds][.nosmog][.nohaze][.water:<dock|river|sea>] item.
// Layers of a person: P.<person>[.<layer>[:<operation>]...], the operations as in person-layers.js, for example
// P.ana.shirt:c0.skin:c40:l120_50 . The older L.skin:<solid|ghost|off>.anat:<bsfmj> is read, and written as P.character.
// Example: comp=L.ghost~main@person.vz:3.pixel:3~minimap@person.top
const OUTPUT_TYPES = ['main', 'inset', 'minimap', 'agent', 'record', 'xr']

/** The short form of a graph: its preset id when it is one unchanged, else the outputs. */
export function toShort(graph) {
  const g = normalise(graph)
  if (g.preset && PRESETS[g.preset] && sameGraph(g, presetGraph(g.preset))) return g.preset
  const items = []
  const lay = layersOf(g)
  const ld = defaults('layers')
  const l = []
  if (lay.buildings !== ld.buildings) l.push(lay.buildings)
  if (lay.under) l.push('under' + (lay.cut !== ld.cut ? ':' + lay.cut : ''))
  if (!lay.mirror) l.push('nomirror')
  if (!lay.shadows) l.push('noshadows')
  if (!lay.clouds) l.push('noclouds')
  if (!lay.smog) l.push('nosmog')
  if (lay.haze === false) l.push('nohaze')
  if (lay.water !== ld.water) l.push('water:' + lay.water)
  if (l.length) items.push(['L', ...l].join('.'))
  for (const [figure, parts] of Object.entries(partsOf(g))) {
    const steps = LAYER_IDS.filter((id) => parts[id]).flatMap((id) => {
      const ops = PART_OP_IDS.filter((op) => parts[id][op] && (op === 'show' ? parts[id].show.clear !== (FIGURES[figure].off.includes(id) ? 0 : 1) : !isIdle(op, parts[id][op])))
      return ops.length ? [[id, ...ops.map((op) => opToShort(op, parts[id][op]))].join(':')] : []
    })
    if (steps.length) items.push(['P', figure, ...steps].join('.'))
  }
  const outs = g.nodes.filter((n) => OUTPUT_TYPES.includes(n.type))
  outs.sort((a, b) => (a.type === 'main' ? -1 : b.type === 'main' ? 1 : 0))
  for (const o of outs) {
    const c = chainOf(g, o.id)
    const src = c.source.type === 'camera' ? c.source.camera : 'drone:' + c.source.vehicle + (c.source.ride ? ':ride' : '')
    if (src.includes('.') || src.includes('~')) fail('Camera id ' + src + ' has no short form.')
    const steps = [o.type + '@' + src]
    for (const n of [...c.cameraOps, ...c.imageOps]) steps.push(stepOf(n))
    items.push(steps.join('.'))
  }
  return items.join('~')
}
function stepOf(n) {
  const d = defaults(n.type)
  switch (n.type) {
    case 'relief':
      return 'vz:' + n.vz
    case 'telephoto':
      return 'tele' + (n.pitch !== d.pitch ? ':' + n.pitch : '')
    case 'topdown':
      return 'top' + (n.height !== d.height ? ':' + n.height : '')
    case 'finish':
      return 'finish' + (n.look !== d.look || n.exposure !== d.exposure ? ':' + n.look : '') + (n.exposure !== d.exposure ? ':x' + Math.round(n.exposure * 100) : '')
    case 'film': {
      const v = ['grain', 'soft', 'halo', 'fade'].map((k) => Math.round(n[k] * 100))
      return 'film' + (v.some((x) => x !== 100) ? ':' + v.join('_') : '')
    }
    case 'pixel':
      return 'pixel' + (n.px !== d.px ? ':' + n.px : '')
    case 'vectrex':
      return 'vectrex' + (n.overlay ? ':overlay' : '')
    case 'paint':
      return 'paint' + (n.dab !== d.dab ? ':' + n.dab : '')
    default:
      return n.type
  }
}
function sameGraph(a, b) {
  const key = (g) =>
    JSON.stringify(
      g.nodes.map((n) => Object.fromEntries(Object.entries(n).sort(([x], [y]) => (x < y ? -1 : 1)))).sort((x, y) => (x.id < y.id ? -1 : 1)),
    )
  return key(a) === key(b)
}

/** Read a short form (or a preset id) into a normalised graph. */
export function fromShort(short) {
  const s = String(short ?? '').trim()
  if (!s) fail('Empty compositor link.')
  if (s.length > 1500) fail('The compositor link is 1500 characters at most.')
  if (PRESETS[s]) return presetGraph(s)
  const nodes = [{ id: 'scene', type: 'layers' }], people = []
  const used = new Map()
  const id = (base) => {
    const k = (used.get(base) ?? 0) + 1
    used.set(base, k)
    return base + (k > 1 ? k : '')
  }
  for (const item of s.split('~')) {
    const steps = item.split('.')
    if (steps[0] === 'L') {
      for (const st of steps.slice(1)) {
        const [k, v] = st.split(':')
        if (['solid', 'ghost', 'off'].includes(k)) nodes[0].buildings = k
        else if (k === 'under') Object.assign(nodes[0], { under: true }, v != null ? { cut: Number(v) } : {})
        else if (k === 'nomirror') nodes[0].mirror = false
        else if (k === 'noshadows') nodes[0].shadows = false
        else if (k === 'noclouds') nodes[0].clouds = false
        else if (k === 'nosmog') nodes[0].smog = false
        else if (k === 'nohaze') nodes[0].haze = false
        else if (k === 'water' && WATER_IDS.includes(v)) nodes[0].water = v
        else if (k === 'skin' && ['solid', 'ghost', 'off'].includes(v)) nodes[0].skin = v
        else if (k === 'anat' && v) nodes[0].anatomy = v
        else fail('Unknown layers setting ' + st + '.')
      }
      continue
    }
    if (steps[0] === 'P') {
      const figure = steps[1]
      if (!FIGURES[figure]) fail('Unknown person ' + figure + '. ' + FIGURE_IDS.join(', ') + '.')
      for (const st of steps.slice(2)) {
        const [layer, ...ops] = st.split(':')
        if (RETIRED.includes(layer)) continue
        if (!LAYER_IDS.includes(layer)) fail('Unknown layer ' + layer + '. Layers: ' + LAYER_IDS.join(', ') + '.')
        try {
          people.push([figure, layer, ops.map(opFromShort)])
        } catch (e) {
          fail(e.message)
        }
      }
      continue
    }
    const [type, ...srcParts] = steps[0].split('@')
    if (!OUTPUT_TYPES.includes(type)) fail('Unknown output ' + type + '. Outputs: ' + OUTPUT_TYPES.join(', ') + '.')
    const src = srcParts.join('@')
    if (!src) fail('Output ' + type + ' needs a source: ' + type + '@person.')
    let up
    if (src.startsWith('drone:')) {
      const [, vehicle, ride] = src.split(':')
      up = { id: id(vehicle || 'drone'), type: 'drone', vehicle, ride: ride === 'ride', in: ['scene'] }
    } else up = { id: id('cam'), type: 'camera', camera: src, in: ['scene'] }
    const existing = nodes.find((n) => (n.type === 'camera' && up.type === 'camera' && n.camera === up.camera) || (n.type === 'drone' && up.type === 'drone' && n.vehicle === up.vehicle && n.ride === up.ride))
    if (existing) up = existing
    else nodes.push(up)
    let last = up.id
    for (const st of steps.slice(1)) {
      const [k, v, w] = st.split(':')
      const n = { id: id(k), in: [last] }
      if (k === 'vz') Object.assign(n, { type: 'relief', vz: Number(v) })
      else if (k === 'tele') Object.assign(n, { type: 'telephoto' }, v != null ? { pitch: Number(v) } : {})
      else if (k === 'top') Object.assign(n, { type: 'topdown' }, v != null ? { height: Number(v) } : {})
      else if (k === 'finish') Object.assign(n, { type: 'finish' }, v != null ? { look: v } : {}, w != null ? { exposure: /^x\d+$/.test(w) ? Number(w.slice(1)) / 100 : NaN } : {})
      else if (k === 'film') Object.assign(n, { type: 'film' }, v != null ? Object.fromEntries(v.split('_').slice(0, 4).map((x, i) => [['grain', 'soft', 'halo', 'fade'][i], x === '' ? NaN : Number(x) / 100])) : {})
      else if (k === 'pixel') Object.assign(n, { type: 'pixel' }, v != null ? { px: Number(v) } : {})
      else if (k === 'lines') n.type = 'lines'
      else if (k === 'vectrex') Object.assign(n, { type: 'vectrex' }, v === 'overlay' ? { overlay: true } : {})
      else if (k === 'paint') Object.assign(n, { type: 'paint' }, v != null ? { dab: Number(v) } : {})
      else fail('Unknown step ' + st + ' in ' + item + '.')
      nodes.push(n)
      last = n.id
    }
    nodes.push({ id: id(type), type, in: [last] })
  }
  let g = normalise({ nodes })
  for (const [figure, layer, ops] of people) {
    if (!ops.length) g = setPart(g, figure, layer)
    for (const [op, values] of ops) g = setPart(g, figure, layer, op, values)
  }
  return g
}

/**
 * The graph from a route hash or search: ?comp=<short form or preset id>, or null when
 * none is given. The one key for looks and passes: no per-style or per-pass flags
 * (owner, 2026-12-15; docs/convergence-plan-20261214.md, section 3c).
 */
export function graphFromQuery(hash = '', search = '') {
  const q = new URLSearchParams(String(hash).split('?')[1] ?? '')
  const s = new URLSearchParams(String(search).replace(/^\?/, ''))
  const v = q.get('comp') ?? s.get('comp')
  return v ? fromShort(v) : null
}

/** The JSON-LD form: inline @vocab only (no remote context). */
export function toJsonLd(graph) {
  const g = normalise(graph)
  return {
    '@context': { '@vocab': VOCAB },
    '@type': 'Compositor',
    version: g.version,
    ...(g.preset ? { preset: g.preset } : {}),
    nodes: g.nodes.map((n) => ({ '@type': NODE_TYPES[n.type].label.replace(/[^A-Za-z]/g, ''), ...n })),
  }
}

// ---------- budget
/**
 * Extra outputs (panels) per tier: how many, their size and rate. Each extra
 * output is one more render of the world (its own stage: colour, depth and its
 * own GPU copies of the meshes), so the phone and Quest tiers get one, small
 * and slow, and none in a headset. Measured costs: docs/compositor-20261215.md.
 */
export const PANEL_TIERS = Object.freeze({
  desktop: { max: 3, width: 320, height: 180, hz: 6 },
  mac: { max: 3, width: 320, height: 180, hz: 6 },
  'desktop-low': { max: 2, width: 240, height: 135, hz: 3 },
  'ios-tablet': { max: 2, width: 240, height: 135, hz: 3 },
  'ios-phone': { max: 1, width: 160, height: 90, hz: 2 },
  phone: { max: 1, width: 160, height: 90, hz: 2 },
  'phone-low': { max: 1, width: 128, height: 72, hz: 1 },
  quest: { max: 1, width: 160, height: 90, hz: 1 },
})
/** Styles per tier: the paint style's dab pass resolution cap, and which styles are allowed in a headset (none). */
export const STYLE_TIERS = Object.freeze({
  desktop: { paintScale: 0.5 },
  mac: { paintScale: 0.5 },
  'desktop-low': { paintScale: 0.4 },
  'ios-tablet': { paintScale: 0.4 },
  'ios-phone': { paintScale: 0.3 },
  phone: { paintScale: 0.3 },
  'phone-low': { paintScale: 0.25 },
  quest: { paintScale: 0.25 },
})

/**
 * Whether panel number `index` (0-based, in graph order) may draw now, its size
 * (minimap: square) and rate. tier, pressure ('ok' ...), quality step, xr, software.
 */
export function panelBudget({ tier = 'desktop', pressure = 'ok', quality = 0, xr = false, software = false, type = 'inset', index = 0 } = {}) {
  if (xr) return { on: false, reason: 'Panels are off in a headset (each is one more render of the world per frame).' }
  const base = PANEL_TIERS[tier] ?? PANEL_TIERS.desktop
  if (index >= base.max) return { on: false, reason: 'The ' + tier + ' tier allows ' + base.max + ' panel' + (base.max > 1 ? 's' : '') + '.' }
  // 'high' is a full cache: the governor frees idle items when it needs room. Pause only when what is on screen is
  // over the budget ('over') or the governor has stepped quality down.
  if (pressure === 'over' || quality > 0) return { on: false, paused: true, reason: 'Paused: memory pressure ' + pressure + ', quality step ' + quality + '.' }
  let { width, height, hz } = base
  if (type === 'minimap') width = height
  if (software) hz = Math.min(hz, 1)
  return { on: true, width, height, hz, reason: software ? 'Software GPU: at most once a second.' : 'Tier ' + tier + '.' }
}

/**
 * The linter: every problem of a graph as a list, without throwing (normalise stops at the first).
 * Each item: { level: 'error' | 'warning', node, message }. Warnings: a node no output reaches,
 * more panels than the phone and Quest tiers draw, a panel in XR, a layer of a person with no data (live: the states
 * that the world reports, { [figure]: { [layer]: 'live'|'part'|'none' } }).
 */
export function lint(graph, { tier = 'desktop', live = null } = {}) {
  const out = []
  const err = (node, message) => out.push({ level: 'error', node, message })
  const warn = (node, message) => out.push({ level: 'warning', node, message })
  if (!graph || !Array.isArray(graph.nodes)) return [{ level: 'error', node: null, message: 'A graph has a nodes list.' }]
  try {
    graph = migrate(graph)
  } catch (e) {
    err(null, String(e?.message || e))
  }
  const byId = new Map()
  for (const n of graph.nodes) {
    if (!n || !NODE_TYPES[n?.type]) {
      err(n?.id ?? null, 'Unknown node type ' + n?.type + '.')
      continue
    }
    if (byId.has(n.id)) err(n.id, 'Duplicate node id.')
    byId.set(n.id, n)
  }
  for (const n of byId.values()) {
    const want = socketsOf(n.type).in
    const links = Array.isArray(n.in) ? n.in : n.in && typeof n.in === 'object' ? Object.entries(n.in).map(([socket, v]) => [socket, Array.isArray(v) ? v[0] : v]) : [].concat(n.in ?? [])
    for (const link of links) {
      const [socket, from] = Array.isArray(link) ? link : [null, link]
      if (socket && !want.includes(socket)) err(n.id, 'Socket ' + socket + ': ' + n.type + ' takes ' + (want.join(' or ') || 'no input') + '.')
      const up = byId.get(from)
      if (!up) {
        err(n.id, 'Input ' + from + ' is not in the graph.')
        continue
      }
      const got = socketsOf(up.type).out
      if (!want.includes(got)) err(n.id, 'Input ' + from + ' gives ' + (got ?? 'nothing') + '; ' + n.type + ' takes ' + (want.join(' or ') || 'no input') + '.')
    }
  }
  // Reachability: walk up from every output.
  const used = new Set()
  for (const o of byId.values())
    if (NODE_TYPES[o.type].kind === 'output') {
      const stack = [o.id]
      while (stack.length) {
        const id = stack.pop()
        if (used.has(id)) continue
        used.add(id)
        const i = byId.get(id)?.in
        for (const up of Array.isArray(i) ? i : i && typeof i === 'object' ? Object.values(i).map((v) => (Array.isArray(v) ? v[0] : v)) : [].concat(i ?? [])) stack.push(up)
      }
    }
  for (const n of byId.values()) if (!used.has(n.id) && n.type !== 'layers') warn(n.id, 'No output uses this node.')
  // The checks of the runtime (first error only), when the socket checks found nothing.
  if (!out.some((x) => x.level === 'error'))
    try {
      const p = plan(graph)
      for (const o of p.outputs) {
        if (o.type === 'xr' && o.style) warn(o.id, 'Styles are not drawn in a headset.')
      }
      const budget = PASS_BUDGET[tier] ?? PASS_BUDGET.desktop
      for (const o of p.outputs) {
        const c = chainOf(p.graph, o.id)
        // A float scene target (every tier but quest: scene-output.js) is always converted: a chain with no
        // finish pays the bare transform, the same full-screen pass.
        const bare = tier !== 'quest' && !c.imageOps.some((n) => n.type === 'finish') ? COSTS.finish : 0
        const cost = c.imageOps.reduce((sum, n) => sum + COSTS[n.type], bare)
        if (o.type === 'main' && cost > budget) warn(o.id, 'Image operations cost ' + cost + ' full-screen passes; the ' + tier + ' tier affords ' + budget + '.')
      }
      // The layers of a person: a glow or a blur needs a picture of its own; a layer with no data draws nothing.
      const own = []
      for (const [figure, parts] of Object.entries(p.figures))
        for (const [id, ops] of Object.entries(parts)) {
          const node = p.graph.nodes.find((n) => n.type === 'part' && n.figure === figure && n.layer === id)?.id ?? null
          if (Object.keys(ops).length && stateOf(figure, id, live?.[figure]) === 'none') warn(node, FIGURES[figure].label + ' has no data for the layer ' + id + ': nothing is drawn.')
          for (const op of Object.keys(ops)) if (!FIGURES[figure].ops.includes(op)) warn(node, FIGURES[figure].label + ' cannot do ' + op + '.')
          if (['glow', 'blur'].some((op) => ops[op] && !isIdle(op, ops[op]))) own.push(node)
          if (DRESSED && figure !== 'character' && (parts.skin?.show?.clear ?? 1) > 0 && id === ALWAYS_WITH_SKIN && Object.keys(ops).some((op) => op !== 'grade' && !isIdle(op, ops[op]))) warn(node, 'Underwear stays on with realistic skin. Its colour is adjustable.')
          if (DRESSED && figure !== 'character' && (parts.skin?.show?.clear ?? 1) > 0 && ['skin', 'fat'].includes(id) && NOT_WHILE_OPEN.some((op) => ops[op] && !isIdle(op, ops[op]))) warn(node, 'Push, glow and blur of skin and fat are drawn only while she is dressed.')
        }
      const pictures = OWN_PICTURES[tier] ?? OWN_PICTURES.desktop
      if (own.length > pictures) warn(own[pictures], own.length + ' layers with glow or blur; the ' + tier + ' tier draws ' + pictures + '.')
      const panels = p.outputs.filter((o) => PANEL_TYPES.includes(o.type)).length
      const limit = (PANEL_TIERS[tier] ?? PANEL_TIERS.desktop).max
      if (panels > limit) warn(null, panels + ' panels; the ' + tier + ' tier draws ' + limit + '.')
    } catch (e) {
      err(null, String(e?.message || e))
    }
  return out
}
