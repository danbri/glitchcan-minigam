// Squibb's mass from his tissues: the skin's SDF primitives give each part's volume (sampled on a grid, the regions'
// own smooth unions and cuts), the anatomy table gives each part's tissue shares, the tissue densities give its
// mass; then the total, the centre of mass and the inertia tensor at a pose. The membrane is not sampled (it is a
// few millimetres thick): its mass is its area (the wing model's cloth) times an areal density. The game flies
// 1800 kg; the tissues give far more; one fiction factor scales every density, so the distribution (centre of mass,
// the inertia's shape) is the tissues'. The flight's centre of lift (the membrane's quarter chord, and the blade
// elements' centre of pressure in the wing model) is measured against it. No DOM, no three.js.
// Docs: docs/squibb-anatomy-20261215.md section 9; skill: skills/tetrapods/SKILL.md (Wings: the hexapod).
import { compileField } from '../engine/field-program.js'
import { regionDistance } from '../engine/field-sample.js'
import { jointRest, mulM } from '../engine/characters/wing.js'
import { createSquibbWings } from './squibb-body.js'
import { applyFlightPose } from './flight-pose.js'
import { dragonMind } from './dragonMind.js'

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const { max, min, floor, ceil, hypot } = Math
const G = 9.81

/**
 * Tissue densities, kg/m^3, and their sources.
 * bone: compact bone 1900 (mammal cortical bone 1.8 to 2.0 g/cm^3). flierBone: a pneumatised flier's bone as a
 * whole (thin cortex round an air space: bird humeri and bat-sized hollow bones 0.6 to 1.0 g/cm^3 as whole
 * bones; Dumont 2010 measured that bird and bat bone MATERIAL is denser than other mammals', 2.0 to 2.2, but the
 * hollow shaft is mostly air); we take 800. muscle 1060 (Mendez and Keys 1960). fat 900 (adipose tissue
 * 0.90 to 0.92). skin 1100 (dermis and epidermis 1.09 to 1.11). keratin 1300 (scales, claws, spurs, horn: 1.28 to
 * 1.32). viscera 1050 (liver, gut with contents, heart, blood: 1.04 to 1.06). lung 300 (inflated lung and bronchi,
 * 0.2 to 0.4). air 1.2 (air sacs, sinuses, trachea). membrane 1100 (the patagium: skin, elastin and its small
 * muscles).
 */
export const TISSUES = Object.freeze({ bone: 1900, flierBone: 800, muscle: 1060, fat: 900, skin: 1100, keratin: 1300, viscera: 1050, lung: 300, air: 1.2, membrane: 1100 })

/**
 * The anatomy table: each part of the skin (by its layer path in the field document) and its tissue shares (they
 * sum to 1). Order matters: the first rule whose prefix matches a layer wins (scales before the part they sit on).
 * Shares after vertebrate whole-body dissections (birds: skeleton 5 to 8 % of the body, flight muscles 15 to 25 %,
 * air sacs and lungs about 15 % of the volume; lizards: tail 20 to 50 % fat at the base). The trunk carries the
 * second girdle's flight muscles (the hexapod: docs section 2.1).
 */
export const PARTS = Object.freeze([
  { name: 'scales', label: 'Scales, spurs, claws and barbs', match: ['/Carapace/Neck/NeckFan', '/Carapace/Mantle/DorsalSpur', '/Carapace/Mantle/RibScales', '/Carapace/Foreleg/ShoulderGuard', '/Carapace/Foreleg/DorsalSpur', '/Carapace/Hindleg/ShoulderGuard', '/Carapace/Hindleg/DorsalSpur', '/Carapace/Tail/TailBlade', '/Carapace/Tail/Stinger', '/Wings/WingArm/WingBarb', '/Wings/WingArm/WingForearm/WingBarb', '/Wings/WingArm/WingForearm/WingFan/WingBarb', '/Wings/WingArm/WingForearm/WingFan/WingDigit/WingClaw'], tissue: { keratin: 0.85, skin: 0.15 } },
  { name: 'head', label: 'Head (skull, jaws, teeth, brain, sinuses)', match: ['/Skull'], tissue: { bone: 0.22, muscle: 0.3, viscera: 0.2, keratin: 0.08, skin: 0.08, air: 0.12 } },
  { name: 'neck', label: 'Neck (cervical column, throat)', match: ['/Carapace/Neck'], tissue: { bone: 0.12, muscle: 0.58, skin: 0.1, fat: 0.05, viscera: 0.05, air: 0.1 } },
  // the trunk in two: the chest ahead of the plane midway between the fore legs' shoulders (z 0.81) and the hips
  // (z -2.24) carries both girdles' muscles (the flight muscles on the keel), the heart and the lungs; the abdomen
  // behind it the gut and the abdominal air sacs (birds: the pectoral mass on the sternum, the largest air sacs
  // behind the lungs)
  { name: 'chest', label: 'Chest (ribs, both girdles, flight muscles, heart, lungs)', match: ['/Carapace/Thorax', '/Carapace/Mantle'], split: { z: -0.7, part: 'abdomen' }, tissue: { bone: 0.09, muscle: 0.45, viscera: 0.2, lung: 0.12, air: 0.08, fat: 0.02, skin: 0.04 } },
  { name: 'abdomen', label: 'Abdomen (gut, liver, abdominal air sacs)', match: [], tissue: { bone: 0.05, muscle: 0.22, viscera: 0.35, air: 0.25, fat: 0.08, skin: 0.05 } },
  { name: 'forelegs', label: 'Fore legs and paws', match: ['/Carapace/Foreleg'], tissue: { bone: 0.18, muscle: 0.6, fat: 0.06, skin: 0.1, keratin: 0.06 } },
  { name: 'hindlegs', label: 'Hind legs and paws', match: ['/Carapace/Hindleg'], tissue: { bone: 0.18, muscle: 0.6, fat: 0.06, skin: 0.1, keratin: 0.06 } },
  { name: 'tail', label: 'Tail (caudal vertebrae, muscle, fat)', match: ['/Carapace/Tail'], tissue: { bone: 0.15, muscle: 0.5, fat: 0.25, skin: 0.1 } },
  { name: 'wingArm', label: 'Wing arm (humerus and its muscles)', match: ['/Wings/WingArm'], tissue: { flierBone: 0.4, muscle: 0.4, skin: 0.2 }, wing: true },
  { name: 'membrane', label: 'Wing membrane (patagium)', match: ['/Wings/WingArm/WingForearm/WingFan/WingBay'], tissue: { membrane: 1 }, wing: true, areal: true },
])
// the wing's hand and arm are split by layer below the arm rule (each one its own part)
const WING_SPLIT = [
  { name: 'wingDigits', label: 'Wing digits (metacarpals, phalanges, thumb)', match: ['/Wings/WingArm/WingForearm/WingFan', '/Wings/WingArm/WingForearm/WingThumb'], tissue: { flierBone: 0.6, muscle: 0.1, skin: 0.3 }, wing: true },
  { name: 'wingForearm', label: 'Wing forearm (radius, ulna and the hand\'s muscles)', match: ['/Wings/WingArm/WingForearm'], tissue: { flierBone: 0.45, muscle: 0.35, skin: 0.2 }, wing: true },
]
const RULES = [...PARTS.filter((p) => p.name === 'membrane' || p.name === 'scales'), ...WING_SPLIT, ...PARTS.filter((p) => p.name !== 'membrane' && p.name !== 'scales')]
export const ALL_PARTS = Object.freeze(RULES)

/** The membrane's areal density (kg/m^2 of one wing's area): thickness times density. 3 mm at Squibb's size (a bat's
 * plagiopatagium is 0.03 to 0.3 mm on a 0.3 m wing; scaled by span to 24 m: 2.4 to 24 mm; we take the thin end). */
export const MEMBRANE_THICKNESS = 0.003

/** The flying mass the game uses (kg): flyer.js SQUIBB_WING. */
export const FLIGHT_MASS = 1800

/** A tissue mix's density (kg/m^3). */
export function densityOf(tissue) {
  let d = 0,
    s = 0
  for (const [k, share] of Object.entries(tissue)) {
    if (TISSUES[k] == null) throw Error('Unknown tissue ' + k)
    d += share * TISSUES[k]
    s += share
  }
  if (Math.abs(s - 1) > 1e-9) throw Error('Tissue shares sum to ' + s)
  return d
}

/** The rule a layer path belongs to (or null). */
export function partOf(layerId) {
  for (const r of RULES) for (const m of r.match) if (layerId === m || layerId.startsWith(m + '/')) return r
  return null
}

/**
 * Sample a program's solid on a grid of cell h (metres): each cell inside a region is counted once, for the part
 * of that region's first shape. Returns { parts: { name: { volume, first [x, y, z] moment, second [xx, yy, zz, xy,
 * yz, zx] } } } (moments per unit density, metres). Skips the membrane's regions (measured by area).
 */
export function sampleParts(program, h = 0.06) {
  const seen = new Set()
  const parts = {}
  const p = { x: 0, y: 0, z: 0 }
  const v = h * h * h
  // the groups, largest parts first does not matter: a cell goes to the first region that claims it
  for (const g of program.visibleGroups ?? program.groups) {
    const rule = partOf(g.shapes[0].layerId)
    if (!rule || rule.areal) continue
    const part = (name) => (parts[name] ??= { volume: 0, first: [0, 0, 0], second: [0, 0, 0, 0, 0, 0] })
    const front = part(rule.name),
      back = rule.split ? part(rule.split.part) : front,
      cut = rule.split?.z ?? -Infinity
    const i0 = floor(g.min.x / h),
      i1 = ceil(g.max.x / h),
      j0 = floor(g.min.y / h),
      j1 = ceil(g.max.y / h),
      k0 = floor(g.min.z / h),
      k1 = ceil(g.max.z / h)
    for (let i = i0; i <= i1; i++) {
      p.x = (i + 0.5) * h
      for (let j = j0; j <= j1; j++) {
        p.y = (j + 0.5) * h
        for (let k = k0; k <= k1; k++) {
          p.z = (k + 0.5) * h
          const key = (i + 2048) * 16777216 + (j + 2048) * 4096 + (k + 2048)
          if (seen.has(key)) continue
          if (regionDistance(g, p) >= 0) continue
          seen.add(key)
          const acc = p.z < cut ? back : front
          acc.volume += v
          acc.first[0] += v * p.x
          acc.first[1] += v * p.y
          acc.first[2] += v * p.z
          acc.second[0] += v * p.x * p.x
          acc.second[1] += v * p.y * p.y
          acc.second[2] += v * p.z * p.z
          acc.second[3] += v * p.x * p.y
          acc.second[4] += v * p.y * p.z
          acc.second[5] += v * p.z * p.x
        }
      }
    }
  }
  return { parts, h }
}

/**
 * The membrane as point areas from the wing model's cloth (both wings): [{ at [x, y, z], area }] from triangles
 * [[a, b, c]] of points. A thin sheet's own inertia about its plane is neglected.
 */
export function sheetMoments(tris) {
  const out = { area: 0, first: [0, 0, 0], second: [0, 0, 0, 0, 0, 0] }
  for (const [a, b, c] of tris) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const A = 0.5 * hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0])
    // a triangle's second moment: (area / 12) (sum of p p over the corners + 9 c c), exact
    const ctr = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]
    const S = (i, j) => (A / 12) * (a[i] * a[j] + b[i] * b[j] + c[i] * c[j] + 9 * ctr[i] * ctr[j])
    out.area += A
    for (let i = 0; i < 3; i++) out.first[i] += A * ctr[i]
    out.second[0] += S(0, 0)
    out.second[1] += S(1, 1)
    out.second[2] += S(2, 2)
    out.second[3] += S(0, 1)
    out.second[4] += S(1, 2)
    out.second[5] += S(2, 0)
  }
  return out
}

/**
 * Masses, centre of mass and inertia from sampled parts and the membrane. sampled: sampleParts(); sheet:
 * sheetMoments() of both wings' membranes (or null). flightMass: the mass the game flies (kg); every density is
 * scaled by one factor (flightMass / the tissues' total) so the distribution is the tissues'.
 * Returns { tissueMass, fiction, mass, com, inertia (about the CoM, body axes: [[Ixx, Ixy, Ixz], ...]), parts: [{
 * name, label, tissue, density, volume, mass (kg, at the tissues' densities), flightMass, com }] }.
 */
export function massProperties(sampled, sheet, { flightMass = FLIGHT_MASS } = {}) {
  const rows = []
  const M1 = [0, 0, 0],
    M2 = [0, 0, 0, 0, 0, 0]
  let total = 0
  for (const rule of RULES) {
    let volume, first, second, rho
    if (rule.areal) {
      if (!sheet) continue
      rho = TISSUES.membrane
      volume = sheet.area * MEMBRANE_THICKNESS
      first = sheet.first.map((x) => x * MEMBRANE_THICKNESS)
      second = sheet.second.map((x) => x * MEMBRANE_THICKNESS)
    } else {
      const s = sampled.parts[rule.name]
      if (!s) continue
      rho = densityOf(rule.tissue)
      ;({ volume, first, second } = s)
    }
    const m = rho * volume
    total += m
    for (let i = 0; i < 3; i++) M1[i] += rho * first[i]
    for (let i = 0; i < 6; i++) M2[i] += rho * second[i]
    rows.push({ name: rule.name, label: rule.label, tissue: rule.tissue, density: +rho.toFixed(1), volume: +volume.toFixed(4), mass: +m.toFixed(1), com: first.map((x) => +(x / volume).toFixed(4)), ...(rule.areal ? { area: +sheet.area.toFixed(2), thickness: MEMBRANE_THICKNESS } : {}) })
  }
  const com = M1.map((x) => x / total)
  // the inertia about the CoM (kg m^2 at the tissues' densities): I = sum m (r.r 1 - r r), shifted to the CoM
  const [xx, yy, zz, xy, yz, zx] = M2.map((x, i) => x - total * [com[0] * com[0], com[1] * com[1], com[2] * com[2], com[0] * com[1], com[1] * com[2], com[2] * com[0]][i])
  const f = flightMass / total
  const I = [
    [yy + zz, -xy, -zx],
    [-xy, zz + xx, -yz],
    [-zx, -yz, xx + yy],
  ].map((row) => row.map((x) => +(x * f).toFixed(0)))
  for (const r of rows) r.flightMass = +(r.mass * f).toFixed(2)
  return { tissueMass: +total.toFixed(0), fiction: +f.toFixed(5), mass: flightMass, com: com.map((x) => +x.toFixed(4)), inertia: I, parts: rows }
}

/**
 * The aerodynamic centre of a wing's planform: the area-weighted quarter chord (top view; z forward, x out along
 * the span). tris: the membrane's triangles as point triples (one wing). The planform is rasterised on strips of
 * width h across the span; in each strip the chord runs from the most forward to the most rearward covered point,
 * and the quarter chord lies c/4 behind the leading edge. Returns { z (the quarter chord's fore-aft place, m), mac
 * (the area-weighted mean chord, m), area (m^2 of the projection) }.
 */
export function quarterChord(tris, h = 0.1) {
  const strips = new Map()
  const cover = (x, z) => {
    const i = floor(x / h)
    const s = strips.get(i) ?? { lo: Infinity, hi: -Infinity, cells: new Set() }
    s.lo = min(s.lo, z)
    s.hi = max(s.hi, z)
    s.cells.add(floor(z / h))
    strips.set(i, s)
  }
  for (const [a, b, c] of tris) {
    // sample the triangle densely (barycentric grid finer than the cell)
    const span = max(hypot(b[0] - a[0], b[2] - a[2]), hypot(c[0] - a[0], c[2] - a[2]), hypot(c[0] - b[0], c[2] - b[2]))
    const n = max(2, ceil((2 * span) / h))
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n - i; j++) {
        const u = i / n,
          v = j / n,
          w = 1 - u - v
        cover(w * a[0] + u * b[0] + v * c[0], w * a[2] + u * b[2] + v * c[2])
      }
  }
  let A = 0,
    Az = 0,
    Ac = 0
  for (const s of strips.values()) {
    // the chord: the covered length (gaps between bays are not lift)
    const c = s.cells.size * h
    const area = c * h
    A += area
    Az += area * (s.hi - 0.25 * c)
    Ac += area * c
  }
  return { z: Az / A, mac: Ac / A, area: A }
}

/** The pose the mass is measured in: level gliding flight (flight-pose.js with the air 1, no beat, legs tucked) and
 * the wings at their joints' rest (the beat's set point at mid stroke). Returns { signals, wings (createSquibbWings),
 * membrane: triangles of both wings as point triples (left, then right mirrored) }. */
export function glidePose(doc) {
  const wings = createSquibbWings(doc)
  const signals = { ...doc.channels }
  applyFlightPose(signals, dragonMind().pose, { air: 1, flap: Math.PI / 2, power: 0, bank: 0, time: 0 })
  wings.write(signals)
  const { sim, rig, spec } = wings
  const q = jointRest(spec.wing)
  const p = rig.place(1, q, [0, 0, 0], signals)
  const rays = p.local.rays.map((ray) => ray.map((x) => add(p.S, mulM(p.R, x))))
  const at = new Map()
  sim.membrane.anchors.forEach((row, r) => row.forEach((id, j) => at.has(id) || at.set(id, rays[r][j])))
  sim.membrane.nodes.forEach((row, b) => row.forEach((id, j) => at.set(id, rays[b][j + 1].map((x, k) => 0.5 * (x + rays[b + 1][j + 1][k])))))
  const left = sim.membrane.triangles.map((t) => t.map((id) => at.get(id)))
  const right = left.map((t) => t.map((x) => [-x[0], x[1], x[2]]))
  return { signals, wings, membrane: [...left, ...right], left }
}

/** Part volumes (m^3) at the glide pose, sampled on cells of h (metres). */
export function partVolumes(doc, h = 0.12) {
  const { signals } = glidePose(doc)
  const program = compileField(doc)
  program.update(signals)
  const s = sampleParts(program, h)
  return Object.fromEntries(Object.entries(s.parts).map(([k, p]) => [k, p.volume]))
}

/**
 * The lift's centre over the beat in the wing model (blade elements on the cloth): run the muscle wing at a demand
 * for `settle` s, then average over `seconds`. Returns { z (m, the lift's centre fore-aft), lift (per weight),
 * thrust (per weight), pitch (N m about com, nose up +), quarterChord (the planform's, averaged over the beat), mac }.
 */
export function beatLift(doc, com, { power = 0.6, speed = 22, settle = 4, seconds = 8 } = {}) {
  const wings = createSquibbWings(doc)
  const { sim } = wings
  const demand = { power, speed, bank: 0, airborne: 1 }
  const signals = {}
  for (let t = 0; t < settle; t += 1 / 60) wings.step(1 / 60, demand, signals)
  let L = 0,
    LZ = 0,
    T = 0,
    TY = 0,
    qz = 0,
    mac = 0,
    n = 0
  for (let t = 0; t < seconds; t += 1 / 60) {
    wings.step(1 / 60, demand, signals)
    for (const w of sim.wings) {
      L += w.lift
      LZ += w.liftZ
      T += w.thrust
      TY += w.thrustY
    }
    if (n % 4 === 0) {
      const tris = sim.membrane.triangles.map((tr) => tr.map((i) => sim.soft(i, 0)))
      const q = quarterChord(tris)
      qz += q.z
      mac += q.mac
    }
    n++
  }
  const W = wings.spec.mass * G
  const k = Math.ceil(n / 4)
  return {
    power,
    speed,
    z: +(LZ / L).toFixed(3),
    lift: +(L / n / W).toFixed(3),
    thrust: +(T / n / W).toFixed(3),
    pitch: +((LZ - com[2] * L + com[1] * T - TY) / n).toFixed(0),
    quarterChord: +(qz / k).toFixed(3),
    mac: +(mac / k).toFixed(3),
  }
}

/**
 * Squibb's mass section for the document (physics.mass): densities, the table by part, the total at the tissues'
 * densities and the fiction factor to the flying mass, the centre of mass and inertia at the glide pose, and the
 * centre of lift (the glide planform's quarter chord and the beat's blade-element centre at three powers).
 */
export function squibbMass(doc, { h = 0.06, lift = true } = {}) {
  const pose = glidePose(doc)
  const program = compileField(doc)
  program.update(pose.signals)
  const mp = massProperties(sampleParts(program, h), sheetMoments(pose.membrane))
  const qc = quarterChord(pose.left)
  const out = {
    note: 'Tissue densities (kg/m^3) times part volumes sampled on the skin\'s SDF regions (cell ' + h + ' m) at the glide pose; the membrane by area. One fiction factor scales every density to the flying mass. Body axes: x left wing, y up, z forward (head). src/worlds/squibb-mass.js; docs/squibb-anatomy-20261215.md section 9.',
    tissues: { ...TISSUES },
    membraneThickness: MEMBRANE_THICKNESS,
    cell: h,
    ...mp,
    shoulder: pose.wings.rig.shoulder,
    lift: { quarterChord: +qc.z.toFixed(3), mac: +qc.mac.toFixed(3), planform: +qc.area.toFixed(2) },
  }
  out.lift.margin = +(out.com[2] - qc.z).toFixed(3)
  out.lift.marginMac = +(out.lift.margin / qc.mac).toFixed(3)
  if (lift) out.lift.beat = [0.3, 0.6, 1].map((power) => beatLift(doc, out.com, { power }))
  return out
}

export { G }
