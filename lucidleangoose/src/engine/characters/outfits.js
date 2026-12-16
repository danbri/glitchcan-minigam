// What people and robots wear and how they are built, as data: the kinds of figure the one parametric SDF person
// (person-field.js) can be, with Drift City's walkers and robots ported as presets (drift-city/src/scene.wgsl
// pedFigure, pedKind, surface() case 24; propPerson for the people indoors). A kind is a set of parts, body
// proportions, gait parameters and a palette; it is not a second model. Earth worlds use 'casual' and 'coat';
// Drift City uses Drift's mix out of doors and Drift's coats in its rooms. Docs: docs/drift-crowd-port-20261215.md.

/** Every kind of figure. 'exo' (an exoskeleton with its rider) and 'android' are Drift's robots. */
export const KINDS = Object.freeze(['casual', 'coat', 'loper', 'glider', 'exo', 'android'])
/** Robot kinds: on Earth they appear only as Parkie units (parkie.js), never in a crowd. */
export const ROBOTS = Object.freeze(['exo', 'android'])

/**
 * Drift's mix of walkers out of doors (scene.wgsl pedKind: a hash below 0.28 is an exoskeleton, below 0.46 an
 * android, below 0.82 a loper, the rest cape gliders). Drift's fifth kind, the skater on an overhead cable
 * (22 % of its lanes), needs the cable: not ported.
 */
export const DRIFT_MIX = Object.freeze({ exo: 0.28, android: 0.18, loper: 0.36, glider: 0.18 })

/** The parts (person-field.js FEATURE names) each kind wears always; features by chance are in kindParts. */
export const PRESETS = Object.freeze({
  casual: { parts: ['Legs', 'Body', 'Head'], bulk: 1 },
  coat: { parts: ['Legs', 'Body', 'Head', 'Skirt'], bulk: 1.08 },
  // Drift kind 2: pressure suit (bulk 1.3), bubble helmet, collar ring, belt, chest light, reflective bands at the
  // chest and shins, life-support pack, weighted boots; 30 % have a drone over the shoulder
  loper: { parts: ['Legs', 'Body', 'Suit', 'Pack'], bulk: 1.3 },
  // Drift kind 3: thin (bulk 0.85), a sleek helmet with a gold visor, a wing-cape from the shoulders
  glider: { parts: ['Legs', 'Body', 'Head', 'Helmet', 'Cape'], bulk: 0.85 },
  // Drift kind 0: mechanical legs with knee lamps, a hip frame, side struts to a lit ring over the head, a power
  // pack; the rider is seated in it from the waist up
  exo: { parts: ['Body', 'Head', 'Exo', 'Pack'], bulk: 1 },
  // Drift kind 1: a polished shell a head taller (x 1.12), cinched waist, lit rings at the neck and waist, a lit
  // keel down the chest, a masked head with a lit slit and a crest; half have a lit ring behind the head
  android: { parts: ['Shell'], bulk: 1 },
})

/**
 * The finishes (materials.js names) of a kind's clothes: `upper` the body and arms, `lower` the legs. Drift's
 * walkers wear its workwear suit (scene.wgsl case 24, part 1: quilted, seamed, dusty from the boots); people on
 * Earth and in Drift's rooms wear cloth (propPerson's wool); the exoskeleton's rider sits in a painted frame; an
 * android is its shell.
 */
const FINISHES = Object.freeze({
  casual: { upper: 'cloth', lower: 'cloth' },
  coat: { upper: 'cloth', lower: 'cloth' },
  loper: { upper: 'suit', lower: 'suitLeg' },
  glider: { upper: 'suit', lower: 'suitLeg' },
  exo: { upper: 'suit', lower: 'fitting' },
  android: { upper: 'shell', lower: 'shell' },
})
export const kindFinishes = (kind) => FINISHES[kind] ?? FINISHES.casual

// ---- Drift's colours (linear albedo, as scene.wgsl writes them) ----

/** Suits by a hash hs (scene.wgsl case 24, part 1): teal, off-white, rust red, ochre workwear. */
export function driftSuit(hs) {
  return hs < 0.25 ? [0.16, 0.36, 0.38] : hs < 0.5 ? [0.7, 0.68, 0.62] : hs < 0.7 ? [0.5, 0.12, 0.08] : [0.62, 0.42, 0.2]
}
/** Drift's six neon hues (scene.wgsl neonColor). */
export const NEON = Object.freeze([[1, 0.12, 0.5], [0.1, 0.85, 1], [1, 0.55, 0.08], [0.45, 1, 0.2], [0.65, 0.25, 1], [1, 0.1, 0.12]])
export const neon = (k) => NEON[Math.min(5, Math.floor(k * 6))]
/** Android shells (part 7): black lacquer, brass, porcelain, chrome. */
export function driftShell(hs) {
  return hs < 0.25 ? [0.03, 0.03, 0.035] : hs < 0.55 ? [0.72, 0.52, 0.25] : hs < 0.75 ? [0.82, 0.8, 0.74] : [0.75, 0.76, 0.78]
}
/** The lit parts' colours: Drift's warm amber and cold cyan (parts 6 and 8). */
export const AMBER = Object.freeze([1, 0.62, 0.28])
export const CYAN = Object.freeze([0.4, 0.9, 1])
const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const frac = (x) => x - Math.floor(x)

/**
 * The kind of person k in a setting: 'earth' (casual or a coat, the character's own `coat` flag), 'titan' (out of
 * doors: Drift's mix), 'titan-indoor' (Drift's rooms: people in coats, no suits, no robots). r(j): a hash 0..1.
 * Children on Titan are lopers (Drift has no children; a suit, not a robot).
 */
export function kindOf(p, setting, r) {
  if (setting === 'titan') {
    if (p.ident.age < 14) return 'loper'
    const h = r(1)
    return h < DRIFT_MIX.exo ? 'exo' : h < DRIFT_MIX.exo + DRIFT_MIX.android ? 'android' : h < DRIFT_MIX.exo + DRIFT_MIX.android + DRIFT_MIX.loper ? 'loper' : 'glider'
  }
  if (setting === 'titan-indoor') return 'coat'
  return p.coat ? 'coat' : 'casual'
}

/**
 * The parts a person of `kind` wears (FEATURE names): the preset's, and features by chance (r(j) a hash):
 * Earth coats a hood or a hat, indoor coats Drift's hat, scarf and beard (propPerson: hats in three of seven
 * poses, a scarf on one in two, a beard on 30 %), a drone over 30 % of lopers, a halo behind half the androids.
 */
export function kindParts(p, kind, setting, r) {
  const parts = [...PRESETS[kind].parts]
  const child = p.ident.age < 14
  if (kind === 'casual' || kind === 'coat') {
    if (setting === 'titan-indoor') {
      if (r(3) < 0.4) parts.push('Hat')
      if (r(4) < 0.5) parts.push('Scarf')
      if (!child && r(5) < 0.3) parts.push('Beard')
    } else if (r(2) < (setting === 'titan' ? 0.35 : 0.18)) parts.push('Hood')
    else if (r(3) < 0.25) parts.push('Hat')
    if (p.bag && !child) parts.push('Bag')
  }
  if (kind === 'loper' && r(6) < 0.3) parts.push('Drone')
  if (kind === 'android' && r(7) < 0.5) parts.push('Halo')
  return parts
}

/**
 * Body proportions of a kind (mutates gait.js bodyParams b; plain data). The android is Drift's: x 1.12, small
 * exact steps (Drift's gait half-stride 0.13 m) and no lope (over-built for the gravity); the exoskeleton's legs
 * reach 1.08 m to the hip under a rider of ordinary size; gliders are thin and hop long and high on their capes;
 * lopers bound with a longer float than the default lope (Drift's 0.12 m bob).
 */
export function shapeBody(b, kind) {
  if (b.kindShaped === kind) return b
  b.kindShaped = kind
  if (kind === 'android') {
    const k = 1.12 * (1.7 / b.H)
    scaleLengths(b, k)
    // a machine's gait, a little shorter and stiffer than a person's but not a shuffle (owner, 2026-12-16: "Knees
    // look locked like Asimo robots, shuffling along"): Drift's 0.8 leg lengths a cycle and arms held still read
    // as a bent-knee shuffle at phone size
    Object.assign(b, { weight: 0.5, stride: 1.3, lift: 0.1, bounce: 0.004, sway: 0.008, armSwing: 0.16, armOut: 0.12, posture: 0.0, hipTwist: 0.04, lope: 0, pace: Math.min(b.pace, 1.2) })
  } else if (kind === 'exo') {
    // the rider's own size (1.7 m) above the frame's hip; the frame's legs below
    scaleLengths(b, 1.7 / b.H)
    const leg = 1.08
    Object.assign(b, { leg, thigh: 0.5, shin: 0.5, ankle: 0.07, foot: 0.24, H: 1.7 + (leg - 0.53 * 1.7), girthH: 1.7, stride: 1.3, lift: 0.1, bounce: 0.01, armSwing: 0.02, lope: 0, weight: Math.max(b.weight, 0.45) })
  } else if (kind === 'glider') {
    Object.assign(b, { weight: Math.min(b.weight, 0.3), push: 0.3 + 0.1 * b.phase0, stanceTime: 0.3, armOut: 0.2, posture: 0.08 })
  } else if (kind === 'loper') {
    Object.assign(b, { push: 0.22 + 0.06 * b.phase0, armOut: Math.max(b.armOut, 0.15) })
  }
  return b
}
function scaleLengths(b, k) {
  for (const n of ['H', 'leg', 'thigh', 'shin', 'ankle', 'foot', 'hipW', 'shoulderW', 'torso', 'neck', 'headR', 'upperArm', 'foreArm', 'hand']) b[n] *= k
}

/**
 * The palette of a kind: colour slots (person-field.js SLOTS) as linear RGB. `base` is the person's palette of
 * everyday clothes (person-field.js personPalette); hs, hs2: hashes 0..1 (Drift's per-walker hash).
 * The 'hat' slot carries the lit parts' colour for kinds that wear no hat (the far meshes have no slot of their own
 * for it), and the cape's colour for a glider.
 */
export function kindPalette(kind, base, hs, hs2) {
  // Drift's skin range (part 0); everyone hard to place (the drift-city skill, "People's appearance")
  const skin = mix3([0.55, 0.38, 0.28], [0.28, 0.18, 0.13], frac(hs * 3.7))
  const fittings = hs2 > 0.72 ? [0.55, 0.56, 0.58] : hs > 0.6 ? [0.42, 0.3, 0.12] : [0.34, 0.35, 0.37]
  const boots = [0.06, 0.055, 0.055]
  if (kind === 'loper') {
    const suit = driftSuit(hs)
    // gloves (part 2), not bare hands: a loper's only skin slot showing is its hands
    return { ...base, skin: boots, upper: suit, lower: suit.map((v) => v * 0.85), shoe: boots, coat: fittings, hat: CYAN, glass: [0.02, 0.024, 0.03], light: CYAN }
  }
  if (kind === 'glider') {
    const cape = neon(frac(hs * 5.7)).map((v) => v * 0.6)
    return { ...base, skin: boots, upper: [0.07, 0.07, 0.08], lower: [0.06, 0.06, 0.07], shoe: boots, coat: fittings, hat: cape, glass: [0.32, 0.2, 0.05], light: cape }
  }
  if (kind === 'exo') {
    // the rider's coat: dark to warm grey, a neon one in five (part 1, kind 0); the frame painted metal (part 10)
    const coat = hs > 0.8 ? neon(frac(hs * 9.1)).map((v) => v * 0.35) : mix3([0.05, 0.05, 0.06], [0.25, 0.22, 0.2], hs)
    const frame = hs2 > 0.6 ? [0.55, 0.5, 0.42] : [0.34, 0.36, 0.4]
    return { ...base, skin, upper: coat, lower: frame, hair: [0.05, 0.05, 0.055], shoe: boots, coat: fittings, hat: AMBER, light: AMBER }
  }
  if (kind === 'android') {
    const shell = driftShell(hs)
    const light = frac(hs * 7.3) < 0.5 ? AMBER : CYAN
    return { ...base, skin: shell, upper: shell, lower: shell, hair: shell, shoe: shell, coat: shell, hat: light, glass: [0.02, 0.02, 0.025], light }
  }
  return { ...base, light: AMBER }
}

/**
 * Drift's indoor people (propPerson materials, parts 20 to 27): a wool coat of a dark base with a little of the
 * person's hue, a knitted scarf in a contrasting hue, a felt hat, trousers of dark grey to brown, leather boots.
 */
export function indoorPalette(base, hue, hs) {
  const h3 = (h) => {
    const k = (n) => (n + h * 6) % 6
    return [5, 3, 1].map((n) => Math.max(0, Math.min(1, Math.abs(k(n) - 3) - 1)))
  }
  return {
    ...base,
    skin: mix3([0.66, 0.46, 0.36], [0.28, 0.17, 0.11], hs),
    coat: mix3([0.1, 0.09, 0.08], h3(hue).map((v) => v * 0.4), 0.3),
    upper: mix3([0.1, 0.09, 0.08], h3(hue).map((v) => v * 0.4), 0.3),
    lower: mix3([0.05, 0.055, 0.07], [0.12, 0.1, 0.08], frac(hs * 5.3)),
    shoe: [0.035, 0.028, 0.024],
    hat: mix3([0.3, 0.28, 0.25], h3(frac(hue + 0.45)).map((v) => v * 0.5), 0.6),
    light: AMBER,
  }
}
