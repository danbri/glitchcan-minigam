// One right-side description. Sites are owned by the bone field in osteology.js.
// Peaks (N), via points (mm) and fascicle length estimates (mm) are starting
// values for fitting. The anatomical names identify muscles, not training data.
import cervical from './cervical.json' with { type: 'json' }
import { bones, skeleton, attachment } from './osteology.js'
import { LINK, HINGES } from './model.js'
import { sub, mul, dot, cross, len, mv, tmv, turn, clamp } from './vec.js'

const via = (link, ...at) => ({ link, at })
const arm = (...p) => via('upper', ...p), leg = (...p) => via('thigh', ...p), shin = (...p) => via('shank', ...p)
const routes = [
  ['Deltoid, anterior', 720, 125, 'clavicle', arm(36, -44, 18), 'tuberosity'],
  ['Deltoid, middle', 1080, 115, 'acromion', arm(0, -37, 41), 'tuberosity'],
  ['Deltoid, posterior', 780, 135, 'spine', arm(-36, -45, 28), 'tuberosity'],
  ['Supraspinatus', 550, 72, 'supra', 'greater'],
  ['Infraspinatus', 680, 82, 'infra', 'posterior'],
  ['Subscapularis', 940, 85, 'subscapular', 'lesser'],
  ['Pectoralis major, sternocostal', 980, 152, 'sternum', 'crest'],
  ['Latissimus dorsi', 1100, 210, 'ribs', 'floor'],
  ['Biceps brachii, long head', 530, 132, 'supraglenoid', arm(27, -145, 45), 'radial'],
  ['Biceps brachii, short head', 480, 124, 'coracoid', arm(21, -135, 37), 'radial'],
  ['Brachialis', 890, 94, 'brachialis', 'ulnar'],
  ['Triceps brachii, long head', 780, 141, 'infraglenoid', arm(-36, -136, 13), 'olecranon'],
  ['Triceps brachii, lateral head', 750, 113, 'triceps', 'olecranon'],
  ['Iliacus', 1200, 116, 'iliac', via('pelvis', 40, 52, 78), 'lesserTrochanter'],
  ['Gluteus maximus', 2140, 159, 'posteriorIlium', via('pelvis', -87, -24, 93), 'tuberosityFemur'],
  ['Gluteus medius', 1900, 105, 'gluteal', via('pelvis', 39, 62, 125), 'greaterTrochanter'],
  ['Adductor longus', 1000, 138, 'pubis', 'lineaAspera'],
  ['Rectus femoris', 1030, 106, 'aiis', leg(50, -235, 17), 'tibialTuberosity'],
  ['Vastus medialis', 1380, 108, 'medialLip', leg(39, -304, -26), 'tibialTuberosity'],
  ['Vastus lateralis', 1890, 111, 'lateralLip', leg(39, -302, 36), 'tibialTuberosity'],
  ['Vastus intermedius', 1250, 107, 'anteriorShaft', 'tibialTuberosity'],
  ['Biceps femoris, long head', 980, 121, 'ischial', leg(-47, -225, 27), 'fibularHead'],
  ['Semitendinosus', 570, 191, 'ischial', leg(-47, -249, -12), 'pes'],
  ['Semimembranosus', 1280, 108, 'ischial', leg(-40, -233, -9), 'popliteal'],
  ['Gastrocnemius, medial head', 1350, 65, 'medialCondyle', shin(-47, -138, -15), 'achilles'],
  ['Gastrocnemius, lateral head', 790, 70, 'lateralCondyle', shin(-43, -139, 19), 'achilles'],
  ['Soleus', 3350, 54, 'solealLine', 'achilles'],
  ['Tibialis anterior', 1050, 82, 'tibia', shin(39, -388, -13), 'cuneiform'],
  ['Tibialis posterior', 1020, 58, 'posteriorTibia', shin(-16, -425, -36), 'navicular'],
  ['Fibularis brevis', 620, 65, 'fibula', shin(-16, -427, 19), 'fifth'],
]

// Axial muscle slips share forces across flexion, side bend and axial rotation.
routes.push(
  ['Rectus abdominis', 850, 241, 'symphysis', 'costal'],
  ['Longissimus thoracis', 1450, 150, 'sacroiliac', 'transverse'],
  ['External oblique', 920, 176, 'crestFront', 'lateralRib'],
  ['Internal oblique', 900, 162, 'crestBack', 'costal'],
  ['Sternocleidomastoid', 240, 146, 'manubrium', 'mastoid'],
  ['Splenius capitis', 310, 120, 'cervical', 'occipital'],
)

// Only the right forearm, wrist and three digits have these independent axes.
const palm = (deviation, ...p) => ({ ...via('palm', ...p), deviation })
const hand = [
  ['Pronator teres', 330, 64, 'medialEpicondyle', 'radialShaft'],
  ['Supinator', 250, 51, 'lateralEpicondyle', 'supinator'],
  ['Flexor carpi radialis', 290, 77, 'volar', 'radialPalm'],
  ['Flexor carpi ulnaris', 350, 83, 'volarUlnar', 'ulnarPalm'],
  ['Extensor carpi radialis longus', 285, 88, 'dorsalRadius', 'radialBack'],
  ['Extensor carpi ulnaris', 280, 75, 'dorsal', 'ulnarBack'],
  ['Flexor digitorum profundus, index', 150, 72, 'volar', palm(2, 6, -43, -6), 'fingerPad'],
  ['Extensor indicis', 85, 66, 'dorsal', palm(2, 6, -42, 16), 'fingerBack'],
  ['Flexor digitorum profundus, middle', 170, 75, 'volar', palm(-4, -26, -43, -6), 'finger2Pad'],
  ['Extensor digitorum, middle', 90, 65, 'dorsal', palm(-4, -26, -42, 16), 'finger2Back'],
  ['Flexor pollicis longus', 190, 70, 'volar', palm(6, -11, -33, -31), 'thumbPad'],
  ['Extensor pollicis longus', 120, 56, 'dorsal', palm(6, -11, -33, -54), 'thumbBack'],
]
export const PATH_COUNT = 2 * routes.length + hand.length
const mirrored = (link, side) => LINK[side < 0 && link + 'Left' in LINK ? link + 'Left' : link]
function section(model, from, to, radius) {
  const parent = from.body, child = to.body
  const fixed = parent === child
  if (!fixed && model.links[child].parent !== parent) throw Error('Missing intervening link')
  const a = fixed ? from.at : sub(from.at, model.links[child].at), b = to.at
  const first = fixed ? 0 : model.first[child] - 6
  const ulna = child === LINK.fore && (to.id === 'ulnar' || to.id === 'olecranon')
  const seg = { parent, child, a, b, first, count: fixed ? 0 : model.count[child] - +ulna, ulna }
  // A straight chord through a knuckle flips the extensor into a flexor.
  // Approximate a tendon constrained to a circular pulley over the full
  // range. Signed winding gives dL/dq. Radii (metres) are provisional.
  const pulley = { fingerPad: -0.011, fingerBack: 0.009, finger2Pad: -0.011,
    finger2Back: 0.009, thumbPad: -0.013, thumbBack: 0.011,
    radialShaft: -0.016, supinator: 0.016 }[to.id]
  if (to.id === 'tuberosityFemur' || to.id === 'lesserTrochanter') {
    // Opposite sides of the pelvic transverse axis. The iliacus leaves
    // its anterior guide in flexion, when the posterior gluteal route
    // winds on. Effective radii stay inside the minimum radial reach
    // of each insertion through simultaneous abduction and rotation.
    const r = to.id === 'lesserTrochanter' ? -.018 : .038
    const start = Math.sign(r)*Math.atan2(a[1],a[0]) + Math.acos(Math.abs(r)/Math.hypot(a[0],a[1]))
    seg.hip = {r,start}
  } else if (first === 8) {
    // A retinaculum holds wrist tendons on their own side of the joint.
    // Constant effective radii for flexion and radial deviation, in mm.
    const wrist = { radialPalm: [14, 14], ulnarPalm: [14, -16],
      radialBack: [-14, 14], ulnarBack: [-14, -16] }[to.id]
    const radii = wrist ?? [from.id === 'volar' ? 10 : -8, to.deviation]
    seg.guide = radii.map(x => x / 1000)
  } else if (pulley) {
    // Around the radius the guide isolates pronation from elbow flexion.
    if (first === 6) { seg.first = 7; seg.count = 1 }
    const onset = -Math.PI
    seg.wrap = { r: pulley, onset, tangent: len(sub(a, b)) + onset * pulley, dz: 0 }
  } else if (radius) {
    // A taut extensor tendon takes two tangents and an arc when the chord
    // would intersect its circular guide. Arc angle increases with flexion.
    const sign = to.id === 'olecranon' ? -1 : 1, r = radius / 1000
    const x = Math.hypot(a[0], a[1]), y = Math.hypot(b[0], b[1])
    if (Math.min(x, y) <= r) throw RangeError('Attachment inside wrap circle')
    const span = Math.atan2(a[1], sign*a[0]) - Math.atan2(b[1], sign*b[0])
    const onset = Math.acos(r/x) + Math.acos(r/y) - span
    seg.wrap = { r, onset, tangent: Math.sqrt(x*x-r*r) + Math.sqrt(y*y-r*r), dz: a[2]-b[2] }
  }
  return seg
}

// Use the elbow frame for the approach to the radial tuberosity. The
// distal tendon winds onto the radius during pronation. A reduced wrap
// model gives both heads a common effective radius, largest at 90 degrees.
// The 6 mm maximum and 55% extension factor are estimates.
export function articulatedPaths(model) {
  // Express the fitted points in the pivot frame also used by the
  // hands-enabled Rust body and its per-actor WebGPU link table.
  const links = model.links.slice()
  links[LINK.head] = { ...links[LINK.head], rest: cervical.pivot,
    at: sub(cervical.pivot, links[LINK.chest].rest) }
  return musclePaths({ ...model, links }, skeleton, true)
}

export function musclePaths(model, doc = skeleton, articulated = false) {
  const pieces = bones(doc)
  return [1, -1].flatMap(side => {
    const sites = {}
    for (const piece of pieces.filter(p => p.side === side)) {
      for (const [id, at] of Object.entries(piece.anatomy.sites)) sites[id] = { link: piece.link, at, id, piece }
    }
    const radius = pieces.find(p => p.id === 'patella').children[0].children[0].params.at[0]
    return (side === 1 && !articulated ? routes.concat(hand) : routes).map(([name, peak, fibre, ...ends]) => {
      const points = ends.map(e => {
        const { id = 'guide', link, at, piece } = typeof e === 'string' ? sites[e] : e
        if (articulated && piece && Object.hasOwn(cervical.sites[0], id)) {
          const body = mirrored(link, side)
          const site = cervical.sites[side === 1 ? 0 : 1][id]
          return { id, body, at: sub(site, model.links[body].rest) }
        }
        const [x, y, z] = piece ? attachment(piece, at) : at
        return { id, deviation: e.deviation, body: mirrored(link, side), at: [x / 1000, y / 1000, side * z / 1000] }
      })
      if (articulated && ends[1] === 'mastoid') {
        const guide = cervical.sites[side === 1 ? 0 : 1].guide
        points.splice(1, 0, { id: 'cervical guide', body: LINK.chest, at: sub(guide, model.links[LINK.chest].rest) })
      }
      const segments = points.slice(1).map((to, i) => section(model, points[i], to,
        to.id === 'tibialTuberosity' ? radius : to.id === 'olecranon' ? 21 : 0))
      if (articulated) for (const seg of segments) {
        // The articulated head has pitch, axial turn and lateral
        // flexion. All three share the same measured line of tension.
        if (seg.child === LINK.head) seg.count = 3
        if (seg.child === LINK.fore && seg.first === 6) {
          seg.ulna = true
          seg.count = 1
        }
      }
      if (articulated && points.at(-1).id === 'radial') {
        const seg = segments.at(-1)
        if (seg.count !== 1 || seg.wrap || seg.guide) throw Error('Unexpected distal biceps route')
        seg.radial = { axis: side > 0 ? 7 : 51, radius: .006 }
      }
      let slack = 0
      for (const seg of segments) slack += segmentLength(seg, null, null)
      return { name, side, peak, fibre: fibre / 1000, points, segments, slack }
    })
  })
}

// Each section crosses at most one joint. Forces are equal and opposite.
// A unit force on the distal attachment gives r = -d(length)/dq in metres.
function segmentLength(seg, s, arms) {
  const { a, b, parent, child, first, count, wrap } = seg
  if (!count) return len(sub(a, b))
  if (seg.guide) {
    let length = len(sub(a, b))
    for (let k = 0; k < count; k++) {
      if (arms) arms[first+k] += seg.guide[k]
      if (s) length -= seg.guide[k] * s.q[first+k]
    }
    return length
  }
  const angle = s ? s.q[first] : 0
  if (wrap && angle >= wrap.onset) {
    const arc = wrap.tangent + (angle - wrap.onset) * wrap.r
    const length = Math.hypot(arc, wrap.dz)
    if (arms) arms[first] -= wrap.r * arc / length
    return length
  }
  const k = s?.kin
  const dst = s ? mv(seg.ulna ? turn(k.r[child], 1, -s.q[7]) : k.r[child], b) : b
  if (seg.hip) {
    // Unroll the two tangents and arc into one plane. The distal
    // unit tangent gives all three derivatives of this same length.
    const { r, start } = seg.hip
    const [x,y,z] = s ? tmv(k.r[parent], dst) : b, d2 = x*x + y*y
    const t = Math.sqrt(Math.max(0, d2-r*r))
    const sweep = Math.sign(r)*Math.atan2(y,x) - Math.atan2(t,Math.abs(r)) - start
    if (sweep > 0 && d2 > r*r) {
      const run = Math.sqrt(a[0]**2 + a[1]**2 - r*r) + sweep*Math.abs(r) + t
      const dz = a[2]-z, length = Math.hypot(run, dz)
      if (!arms) return length
      const pull = mv(k.r[parent], [run*(r*y-t*x)/d2, -run*(r*x+t*y)/d2, dz])
      const moment = cross(dst, mul(pull, 1/length))
      for (let i = first; i < first+count; i++) arms[i] += dot(moment, k.s[6+i].w)
      return length
    }
  }
  if (!s) return len(sub(a,b))
  const line = sub(mv(k.r[parent], a), dst), length = len(line)
  const moment = cross(dst, mul(line, 1 / Math.max(1e-9, length)))
  for (let i = first; i < first + count; i++) arms[i] += dot(moment, k.s[6+i].w)
  return length
}

export function pathState(path, s) {
  const arms = new Float64Array(HINGES)
  let length = 0, rate = 0
  for (const seg of path.segments) length += segmentLength(seg, s, arms)
  for (let j = 0; j < HINGES; j++) rate -= arms[j] * s.qd[j+6]
  return { length, rate, arms }
}

export function createNetwork(model, doc = skeleton) {
  const paths = musclePaths(model, doc)
  const values = () => new Float64Array(paths.length)
  return { paths, excitation: values(), activation: values(), force: values(), drive: values(),
    length: values(), speed: values(), display: new Float64Array(2 * HINGES), torque: new Float64Array(HINGES) }
}

// Project the reflex request onto non-negative muscle tensions. One recruitment
// coefficient must serve ALL axes and joints of a path. Never apply the residual.
// Optional per-muscle interventions are added AFTER recruitment.
export const SWEEPS = 6
export function recruit(s, request, dt) {
  const n = s.network, md = s.model
  const residual = request.slice()
  n.excitation.fill(0)
  n.torque.fill(0)
  n.display.fill(0)
  const rows = n.paths.map((path, i) => {
    const { arms, length, rate } = pathState(path, s)
    n.length[i] = length
    n.speed[i] = rate
    // Effective shortening scale includes series compliance. No independent
    // tendon state yet. Force falls as the fibre shortens faster.
    const scale = path.fibre + 0.16 * Math.max(0, path.slack - path.fibre)
    const stretch = (length - path.slack) / scale
    const v = clamp(-rate / (10 * scale), -1, 1)
    const fv = v >= 0 ? (1-v)/(1+4*v) : 1.4-0.4*(1+v)/(1-7.56*v)
    const peak = path.peak * Math.exp(-2 * stretch * stretch) * fv
    const joints = []
    let norm = 4 // regularise effort (2 Nm squared)
    for (let j = 0; j < HINGES; j++) if (arms[j]) {
      joints.push(j)
      norm += (peak * arms[j]) ** 2
    }
    return { arms, joints, peak, norm }
  })
  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    for (let i = 0; i < rows.length; i++) {
      const { arms, joints, peak, norm } = rows[i]
      let error = -4 * n.excitation[i]
      for (const j of joints) error += peak * arms[j] * residual[j]
      const next = clamp(n.excitation[i] + error / norm, 0, 1)
      for (const j of joints) residual[j] -= peak * arms[j] * (next - n.excitation[i])
      n.excitation[i] = next
    }
  }
  rows.forEach(({ arms, joints, peak }, i) => {
    const demand = clamp(n.excitation[i] + n.drive[i], 0, 1)
    const tau = (demand > n.activation[i] ? 0.025 : 0.05) * md.slow
    n.activation[i] += (demand - n.activation[i]) * dt / (tau + dt)
    n.force[i] = s.strength * peak * n.activation[i]
    for (const j of joints) {
      n.torque[j] += arms[j] * n.force[i]
      // Legacy tissue/face art expects one value per direction. One-way
      // display projection only. Never used in recruitment or the solver.
      const slot = 2*j + +(arms[j] < 0)
      if (Math.abs(arms[j]) > 0.001) n.display[slot] = Math.max(n.display[slot], n.activation[i])
    }
  })
  return n.torque
}
