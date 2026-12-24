// The anatomy debug view, pure part: read a simulated body's state as data, build the inner field (bones, sinew,
// fat, muscles, joints, each its own layer) and its channels, colour parts by their state. No DOM, no GPU, so Node
// tests run it. The page part (the x-ray on the field renderer, the overlay, the panel) is src/anatomy-panel.js;
// the design is docs/anatomy-panel-20261215.md.
//
// readAnatomy is the adapter: the one place that knows the simulation's fields (anatomy.js createAnatomy). When
// the soft-physics work gives a read API for per-part and per-joint state, only readAnatomy changes.
import { MATERIALS, eulerFromAxes } from './anatomy.js'

const { hypot, sqrt, max, min, cos, sin, PI } = Math

/** Inner layers in panel order, with the letter of each in the compositor's short form (L.anat:<letters>). */
export const ANATOMY_LAYERS = Object.freeze(['bones', 'sinew', 'fat', 'muscles', 'joints'])
export const LAYER_LETTER = Object.freeze({ bones: 'b', sinew: 's', fat: 'f', muscles: 'm', joints: 'j' })
export const SKIN_MODES = Object.freeze(['solid', 'ghost', 'off'])
/** Field definition (and layer) name of each inner layer. */
export const LAYER_DEF = Object.freeze({ bones: 'Bones', sinew: 'Sinew', fat: 'Fat', muscles: 'Muscles', joints: 'Joints' })

/** 'bmj' -> ['bones', 'muscles', 'joints'] (unknown letters refused). */
export function parseLayers(text) {
  const s = String(text ?? '')
  const out = []
  for (const ch of s) {
    const k = ANATOMY_LAYERS.find((l) => LAYER_LETTER[l] === ch)
    if (!k) throw Error('Unknown anatomy layer letter ' + JSON.stringify(ch) + ': b bones, s sinew, f fat, m muscles, j joints.')
    if (!out.includes(k)) out.push(k)
  }
  return ANATOMY_LAYERS.filter((l) => out.includes(l))
}
/** ['muscles', 'bones'] -> 'bm' (panel order). */
export const formatLayers = (layers) => ANATOMY_LAYERS.filter((l) => layers.includes(l)).map((l) => LAYER_LETTER[l]).join('')

// ---- colours (linear light, for the field's plain finish)
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const COOL = [0.06, 0.22, 0.9],
  WARM = [0.75, 0.08, 0.32],
  HOT = [1.0, 0.42, 0.03]
/** Activation 0 (cool blue) through magenta to 1 (hot orange). */
export function heat(a) {
  const t = max(0, min(1, a))
  return t < 0.5 ? mix3(COOL, WARM, t * 2) : mix3(WARM, HOT, (t - 0.5) * 2)
}
/** Tendon tension as a share of the muscle's peak force: dull ivory (slack) to bright yellow (at peak). */
export const tensionColour = (share) => mix3([0.35, 0.33, 0.28], [1.0, 0.85, 0.15], max(0, min(1, share)))
/** Fat lag as a share of the pad's own size: pale yellow (at home) to red (far from home). */
export const lagColour = (share) => mix3([0.85, 0.72, 0.3], [0.95, 0.12, 0.05], max(0, min(1, share)))
export const BONE_COLOUR = Object.freeze([0.78, 0.74, 0.62])
export const JOINT_COLOUR = Object.freeze({ hinge: [0.1, 0.75, 0.85], ball: [0.2, 0.85, 0.3], saddle: [0.85, 0.75, 0.15], fixed: [0.6, 0.6, 0.6] })

const r3 = (v) => [+v[0].toFixed(3), +v[1].toFixed(3), +v[2].toFixed(3)]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const len = (v) => hypot(v[0], v[1], v[2])
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]

/**
 * The state of a muscle-driven body (anatomy.js createAnatomy) as data, in the actor's frame (metres, +Y up,
 * +Z forward). id, name: the character; height: its height in metres (sets the drawn sizes of sinew and joints).
 * Every part has id, kind, name and density (kg/m^3); kinds bone, joint, muscle, tendon, fat.
 * soft: where the soft layer (bellies, fat) is solved: on 'gpu' its points are not read back, so belly and fat
 * positions are their guides and homes and fat displacement is null.
 * The changing values (angles, activation, force, length, belly, tendon ends, fat positions) come from the
 * simulation's own read API, sim.inspect() (anatomy.js); the sizes, names and the axial skeleton from its body.
 */
export function readAnatomy(sim, { id = 'character', name = id, height = 2 } = {}) {
  const T = (p) => sim.trunkPoint(p)
  const D = (p) => sim.trunkDir(p)
  const live = sim.inspect()
  const soft = live.soft ?? 'cpu'
  const liveJoint = new Map(live.joints.map((j) => [j.id, j]))
  const liveMuscle = new Map(live.muscles.map((m) => [m.id, m]))
  const body = sim.body
  const bones = [],
    joints = [],
    muscles = [],
    tendons = [],
    fat = []
  const boneDensity = MATERIALS.bone.density
  // limb segments and their joints (hinges in the sagittal plane of the trunk)
  const across = D([1, 0, 0]),
    down = D([0, -1, 0]),
    ahead = D([0, 0, 1])
  for (const limb of sim.limbs) {
    let before = 0
    limb.segments.forEach((seg, k) => {
      const j = liveJoint.get(limb.joints[k].name)
      const a = T(limb.points[k]),
        b = T(limb.points[k + 1])
      const flesh = sqrt(seg.mass / (MATERIALS.muscle.density * PI * seg.length))
      const r = 0.3 * flesh
      bones.push({ id: limb.name + '.' + k, kind: 'bone', name: boneName(limb, k), a: r3(a), b: r3(b), r1: +r.toFixed(3), r2: +(r * 0.8).toFixed(3), length: +seg.length.toFixed(3), mass: +(boneDensity * PI * r * r * seg.length).toFixed(1), density: boneDensity })
      joints.push({
        id: j.id,
        kind: 'joint',
        name: jointName(limb, k),
        socket: seg.joint ?? 'hinge',
        at: r3(a),
        axis: r3(across),
        // the hinge's plane: the bone points along u cos(offset + angle) + v sin(offset + angle)
        plane: { u: r3(down), v: r3(ahead), offset: +before.toFixed(4) },
        reach: +(0.5 * seg.length).toFixed(3),
        angle: +j.angle.toFixed(4),
        rest: j.rest,
        lo: j.lo,
        hi: j.hi,
        rate: +j.rate.toFixed(4),
        torque: +(j.torque ?? 0).toPrecision(4),
        density: boneDensity,
      })
      before += j.angle
    })
  }
  // the axial skeleton from the limb roots: girdles, spine, neck and skull
  const roots = (fore) => sim.limbs.filter((l) => !!l.fore === fore).map((l) => l.attach)
  const centre = (ps) => ps.reduce((s, p) => [s[0] + p[0] / ps.length, s[1] + p[1] / ps.length, s[2] + p[2] / ps.length], [0, 0, 0])
  const fore = roots(true),
    hind = roots(false)
  const spineR = 0.025 * height
  const axial = (id, name, a, b, r1, r2) => bones.push({ id, kind: 'bone', name, a: r3(a), b: r3(b), r1: +r1.toFixed(3), r2: +r2.toFixed(3), length: +len(sub(b, a)).toFixed(3), mass: +(boneDensity * PI * r1 * r2 * len(sub(b, a))).toFixed(1), density: boneDensity })
  if (fore.length === 2) axial('girdle.fore', 'Shoulder girdle', T(fore[0]), T(fore[1]), spineR * 0.8, spineR * 0.8)
  if (hind.length === 2) axial('girdle.hind', 'Pelvis', T(hind[0]), T(hind[1]), spineR, spineR)
  const chest = fore.length ? centre(fore) : [0, 0, 0],
    hip = hind.length ? centre(hind) : [0, 0, 0]
  axial('spine', 'Spine', T(hip), T(chest), spineR * 1.1, spineR)
  const head = body.head
  if (head) {
    const skull = sim.headPoint([0, 0, 0])
    const neck = liveJoint.get('neck'),
      yaw = liveJoint.get('yaw')
    axial('neck', 'Neck', T(chest), T(head.base), spineR, spineR * 0.9)
    axial('neck.2', 'Upper neck', T(head.base), skull, spineR * 0.9, spineR * 0.8)
    bones.push({ id: 'skull', kind: 'bone', name: 'Skull', c: r3(skull), radii: r3([head.radius * 0.62, head.radius * 0.6, head.radius * 0.7]), q: r3(eulerFromAxes(sim.headFrame.y, sim.headFrame.x)), mass: +(boneDensity * 0.15 * (4 / 3) * PI * head.radius ** 3).toFixed(1), density: boneDensity })
    joints.push({ id: 'neck', kind: 'joint', name: 'Neck (pitch)', socket: 'hinge', at: r3(T(head.base)), axis: r3(across), plane: { u: r3(down), v: r3(ahead), offset: 0 }, reach: +(0.5 * head.length).toFixed(3), angle: +neck.angle.toFixed(4), rest: neck.rest, lo: neck.lo, hi: neck.hi, rate: +neck.rate.toFixed(4), torque: +(neck.torque ?? 0).toPrecision(4), density: boneDensity })
    joints.push({ id: 'yaw', kind: 'joint', name: 'Neck (turn)', socket: 'hinge', at: r3(skull), axis: r3(D([0, 1, 0])), plane: { u: r3(ahead), v: r3(across), offset: 0 }, reach: +head.radius.toFixed(3), angle: +yaw.angle.toFixed(4), rest: 0, lo: yaw.lo, hi: yaw.hi, rate: +yaw.rate.toFixed(4), torque: +(yaw.torque ?? 0).toPrecision(4), density: boneDensity })
  }
  // muscles: Hill-type, primary joint and optional proximal joint; the length of the muscle-tendon unit is the simulation's (inspect)
  for (const m of sim.muscles) {
    const x = liveMuscle.get(m.name)
    const L = x.length
    const entry = {
      id: m.name,
      kind: 'muscle',
      name: muscleName(m.name),
      joint: x.joint,
      ...(x.route?.proximal && { proximal: x.route.proximal, forceSample: x.route.forceSample }),
      drawn: x.drawn,
      activation: +x.activation.toFixed(4),
      command: +(x.excitation ?? 0).toFixed(4),
      force: +x.force.toPrecision(5),
      fmax: m.fmax,
      force_share: +(x.force / m.fmax).toFixed(4),
      length: +L.toFixed(4),
      rest_length: +x.rest.toFixed(4),
      length_ratio: +(L / x.rest).toFixed(4),
      fibre_ratio: +x.fibre.toFixed(4),
      density: MATERIALS.muscle.density,
    }
    if (x.drawn) {
      const belly = x.belly
      Object.assign(entry, {
        origin: r3(x.origin),
        insertion: r3(x.insertion),
        belly: r3(belly),
        direction: r3(x.direction), // contraction pulls the insertion toward the origin
        span: +(x.span ?? len(sub(x.insertion, x.origin))).toFixed(3),
        radius: m.radius,
        thick: +m.thick.toFixed(4),
        mass: +(m.mass ?? 0).toPrecision(5),
      })
      for (const [k, a, b] of [[1, x.origin, belly], [2, belly, x.insertion]]) {
        const length = len(sub(b, a))
        tendons.push({ id: m.name + '.t' + k, kind: 'tendon', name: entry.name + (k === 1 ? ', origin tendon' : ', insertion tendon'), muscle: m.name, a: r3(a), b: r3(b), length: +length.toFixed(4), rest_length: +(entry.span / 2).toFixed(4), tension: entry.force, tension_share: entry.force_share, density: MATERIALS.tendon.density })
      }
    }
    muscles.push(entry)
  }
  for (const f of live.fat) {
    const d = soft === 'cpu' ? sub(f.position, f.home) : null // on the GPU the position is the home: no readback
    const size = (f.radii[0] + f.radii[1] + f.radii[2]) / 3
    fat.push({ id: f.id, kind: 'fat', name: fatName(f.id), home: r3(f.home), at: r3(f.position), radii: f.radii, displacement: d && r3(d), lag: d && +len(d).toFixed(4), lag_share: d && +(len(d) / size).toFixed(4), mass: +f.mass.toPrecision(5), density: MATERIALS.fat.density })
  }
  return { character: id, name, height, soft, time: +(live.time ?? sim.time ?? 0).toFixed(3), frame: 'actor: metres, +Y up, +Z forward', bones, joints, muscles, tendons, fat }
}

const SIDE = { L: 'left', R: 'right' }
const side = (s) => SIDE[s.at(-1)] ?? ''
function boneName(limb, k) {
  const names = limb.fore ? ['upper arm', 'forearm', 'hand'] : ['thigh', 'shin', 'foot']
  return cap(side(limb.name) + ' ' + names[k])
}
function jointName(limb, k) {
  const names = limb.fore ? ['shoulder', 'elbow', 'wrist'] : ['hip', 'knee', 'ankle']
  return cap(side(limb.name) + ' ' + names[k])
}
const MUSCLES = { delt: 'deltoid', lat: 'latissimus', bic: 'biceps', tri: 'triceps', ffl: 'forearm flexor', fex: 'forearm extensor', glu: 'gluteal', hfl: 'hip flexor', vas: 'vastus', ham: 'hamstring', calf: 'calf', tib: 'tibialis', nek: 'neck', nflex: 'deep neck flexor', yaw: 'neck rotator' }
function muscleName(id) {
  const m = /^([a-z]+)([LR]?)$/.exec(id)
  if (!m) return id
  return cap((m[2] ? SIDE[m[2]] + ' ' : '') + (MUSCLES[m[1]] ?? m[1]))
}
const FATS = { belly: 'belly fat', flank: 'flank fat', saddle: 'saddle fat', cheek: 'cheek pad', armfat: 'upper-arm fat' }
function fatName(id) {
  const m = /^([a-z]+)([LR]?)$/.exec(id)
  if (!m) return id
  return cap((m[2] ? SIDE[m[2]] + ' ' : '') + (FATS[m[1]] ?? m[1]))
}
const cap = (s) => s.trim().charAt(0).toUpperCase() + s.trim().slice(1)

/** Every part of a state in one list (bones, joints, muscles, tendons, fat), for picking and the readout. */
export const partsOf = (state) => [...state.bones, ...state.joints, ...state.muscles, ...state.tendons, ...state.fat, ...(state.volumes ?? [])]
/** The layer a part kind is drawn in (a volume constraint is listed with the fat layer's parts, not drawn). */
export const LAYER_OF = Object.freeze({ bone: 'bones', joint: 'joints', muscle: 'muscles', tendon: 'sinew', fat: 'fat', volume: 'fat' })
/** The layers a state has (a provider without bones or sinew offers fewer chips), and the panel's name of each. */
export const layersOfState = (state) => state.layers ?? ANATOMY_LAYERS
export const LAYER_NAMES = Object.freeze({ bones: 'Bones', sinew: 'Sinew', fat: 'Fat', muscles: 'Muscles', joints: 'Joints' })
export const layerName = (state, layer) => state?.labels?.[layer] ?? LAYER_NAMES[layer]

// ---- the inner field: a Lucid fieldVersion 1 document, one definition per layer (the layers the program can hide)
const v = (name) => ({ var: name })
const plain = (id, emit) => ({ finish: 'plain', color: v(id + '_col'), emit })
/**
 * The inner field of a state: bones and tendons as tapers, muscles and fat as ellipsoids, joints as spheres, each
 * coloured by a channel (<id>_col) and placed by channels (<id>_a/_b, _c/_q/_r). reach: { id: metres } for parts a
 * GPU solver moves (their bounds grow by reach x softReach, as in the skin; soft-runner.js matches them by node id).
 */
export function innerFieldDoc(state, { reach = {} } = {}) {
  const h = state.height
  const tendonR = max(0.004, h / 260),
    jointR = max(0.01, h / 70)
  const soft = (id) => (reach[id] != null ? { reach: { expr: 'mul', args: [reach[id], v('softReach')] } } : {})
  const defs = {
    Bones: state.bones.map((b) =>
      b.radii
        ? { type: 'ellipsoid', id: 'x.' + b.id, params: { radii: b.radii }, material: plain(b.id, 0.15), transform: { translate: v(b.id + '_c'), rotate: v(b.id + '_q') } }
        : { type: 'taper', id: 'x.' + b.id, params: { start: v(b.id + '_a'), end: v(b.id + '_b'), r1: b.r1, r2: b.r2 }, material: plain(b.id, 0.15) },
    ),
    Sinew: state.tendons.map((t) => ({ type: 'taper', id: 'x.' + t.id, params: { start: v(t.id + '_a'), end: v(t.id + '_b'), r1: tendonR, r2: tendonR * 0.8 }, material: plain(t.id, 0.35) })),
    Fat: state.fat.map((f) => ({ type: 'ellipsoid', id: f.id, params: { radii: f.radii.map((r) => +(r * 0.82).toFixed(3)), ...soft(f.id) }, material: plain(f.id, 0.2), transform: { translate: v(f.id + '_c'), rotate: v(f.id + '_q') } })),
    Muscles: state.muscles.filter((m) => m.drawn).map((m) => ({ type: 'ellipsoid', id: m.id, params: { radii: v(m.id + '_r'), ...soft(m.id) }, material: plain(m.id, 0.3), transform: { translate: v(m.id + '_c'), rotate: v(m.id + '_q') } })),
    Joints: state.joints.map((j) => ({ type: 'sphere', id: 'x.' + j.id, params: { r: jointR }, material: plain(j.id, 0.45), transform: { translate: v(j.id + '_c') } })),
  }
  const out = {}
  for (const [name, list] of Object.entries(defs)) if (list.length) out[name] = { type: 'union', children: list }
  const channels = innerChannels(state, {}, { softReach: 0 })
  return {
    title: state.name + ' anatomy',
    version: '2.0',
    fieldVersion: 1,
    description: 'The inner parts of ' + state.name + ' for the anatomy panel: bones, sinew (tendons, by tension), fat (by lag), muscles (by activation), joints (by socket). Placed every frame from the simulation (docs/anatomy-panel-20261215.md).',
    channels,
    defs: out,
    root: { type: 'union', children: Object.keys(out).map((id) => ({ type: 'ref', id })) },
  }
}

/** The inner field's channels from a state (positions, rotations, sizes, colours). */
export function innerChannels(state, out = {}, extra = null) {
  const X = [1, 0, 0]
  for (const b of state.bones) {
    if (b.radii) {
      out[b.id + '_c'] = b.c
      out[b.id + '_q'] = b.q
    } else {
      out[b.id + '_a'] = b.a
      out[b.id + '_b'] = b.b
    }
    out[b.id + '_col'] = BONE_COLOUR
  }
  for (const t of state.tendons) {
    out[t.id + '_a'] = t.a
    out[t.id + '_b'] = t.b
    out[t.id + '_col'] = tensionColour(t.tension_share)
  }
  for (const f of state.fat) {
    out[f.id + '_c'] = f.at
    out[f.id + '_q'] = [0, 0, 0]
    out[f.id + '_col'] = lagColour(f.lag_share == null ? 0 : f.lag_share * 3)
  }
  for (const m of state.muscles) {
    if (!m.drawn) continue
    const axis = sub(m.insertion, m.origin)
    out[m.id + '_c'] = m.belly
    out[m.id + '_q'] = eulerFromAxes(axis, X)
    // inside the skin: the skin's own belly ellipsoid is [thick, 0.92 half, 0.9 thick] (crumble-c-body.js)
    out[m.id + '_r'] = [0.8 * m.thick, 0.85 * 0.5 * m.span, 0.72 * m.thick]
    out[m.id + '_col'] = heat(m.activation)
  }
  for (const j of state.joints) {
    out[j.id + '_c'] = j.at
    out[j.id + '_col'] = JOINT_COLOUR[j.socket] ?? JOINT_COLOUR.fixed
  }
  if (extra) Object.assign(out, extra)
  return out
}

/** The bone direction of a hinge joint at an angle (radians), in the actor frame. */
export function jointDirection(joint, angle) {
  const { u, v: w, offset } = joint.plane
  const c = cos(offset + angle),
    s = sin(offset + angle)
  return [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s]
}

/** A compact form of a state for a tool: rounded numbers, the readout fields, no drawing helpers. */
export function anatomySummary(state, { kinds = null, part = null } = {}) {
  const keep = (list) => (part ? list.filter((x) => x.id === part) : list)
  const want = (k) => !kinds || kinds.includes(k)
  const out = { character: state.character, name: state.name, time_s: state.time, soft_solved_on: state.soft, frame: state.frame }
  if (want('bones')) out.bones = keep(state.bones).map(({ id, name, a, b, c, length, mass, density }) => ({ id, name, ...(c ? { centre: c } : { a, b, length }), mass, density }))
  if (want('joints'))
    out.joints = keep(state.joints).map(({ id, name, socket, at, angle, rest, lo, hi, rate, torque }) => ({ id, name, socket, at, angle_deg: deg(angle), rest_deg: deg(rest), limits_deg: [deg(lo), deg(hi)], rate_deg_s: deg(rate), torque_nm: torque }))
  if (want('muscles'))
    out.muscles = keep(state.muscles).map(({ id, name, joint, proximal, forceSample, drawn, activation, command, force, force_share, length, rest_length, length_ratio, direction, belly, density, mass }) => ({ id, name, joint, ...(proximal && {proximal, forceSample}), drawn, activation, command, force_n: force, force_share, length_m: length, rest_length_m: rest_length, length_ratio, ...(direction ? { contraction_direction: direction, belly } : {}), density, ...(mass ? { mass } : {}) }))
  if (want('sinew')) out.tendons = keep(state.tendons).map(({ id, name, muscle, length, rest_length, tension, tension_share, density }) => ({ id, name, muscle, length_m: length, rest_length_m: rest_length, tension_n: tension, tension_share, density }))
  if (want('fat')) out.fat = keep(state.fat).map(({ id, name, home, at, displacement, lag, mass, density }) => ({ id, name, home, at, displacement, lag_m: lag, mass, density }))
  if (want('fat') && state.volumes?.length)
    out.volumes = keep(state.volumes).map(({ id, name, at, rest_volume, volume, ratio, compliance, density }) => ({ id, name, at, rest_volume_m3: rest_volume, volume_m3: volume, ratio, compliance, density }))
  if (state.labels) out.layer_names = state.labels
  if (state.extra) out.extra = state.extra
  if (state.note) out.note = state.note
  else if (state.soft === 'gpu') out.note = 'The soft layer (muscle bellies, fat) is solved on the GPU with no readback: belly and fat positions are their guides and homes, and fat displacement is null.'
  return out
}
const deg = (r) => +((r * 180) / PI).toFixed(2)
/** A summary with only the parts that match a text (id or name), one page of them: the lists in order, counted as one. */
export function pageAnatomy(summary, { search = null, offset = 0, limit = null } = {}) {
  const q = search?.trim().toLowerCase(), out = { ...summary }, end = limit == null ? Infinity : offset + limit
  let n = 0
  for (const k of ['bones', 'joints', 'muscles', 'tendons', 'fat', 'volumes']) {
    if (!out[k]) continue
    const found = q ? out[k].filter((x) => x.id.toLowerCase().includes(q) || x.name.toLowerCase().includes(q)) : out[k]
    out[k] = found.filter((_, i) => n + i >= offset && n + i < end)
    n += found.length
  }
  return { ...out, page: { total: n, offset, limit, next: end < n ? end : null } }
}
