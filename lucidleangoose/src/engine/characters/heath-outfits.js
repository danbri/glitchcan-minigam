// Extract the near crowd's authored geometry at setup. A renderer supplies
// live transforms for symbolic frames and live points for symbolic endpoints.
import {bodyParams, JOINT_COUNT, poseInto} from './gait.js'
import {FEATURE, hslToRgb, personParts, personSignals} from './person-field.js'
import {kindFinishes, kindPalette, PRESETS, shapeBody} from './outfits.js'

const featureBits = {
  ...FEATURE,
  Legs: FEATURE.LegL,
  Body: FEATURE.Torso,
  Suit: FEATURE.Bubble,
  Shell: FEATURE.ShellTorso,
  Exo: FEATURE.ExoFrame,
}
const extras = {coat: ['Hat', 'Bag'], android: ['Halo']}
const zero = [0, 0, 0]

function resolve(value, signals) {
  if (typeof value === 'string') {
    if (!Object.hasOwn(signals, value)) throw new Error('Unknown outfit parameter: ' + value)
    return signals[value]
  }
  if (Array.isArray(value)) return value.map(v => resolve(v, signals))
  if (typeof value === 'number') return value
  if (value.var) return resolve(value.var, signals)
  const [a, b] = value.args.map(arg => resolve(arg, signals))
  if (value.expr === 'max') return Math.max(a, b)
  if (value.expr !== 'mul') throw new Error('Unknown outfit expression: ' + value.expr)
  if (Array.isArray(a)) return a.map((v, i) => v * (Array.isArray(b) ? b[i] : b))
  return Array.isArray(b) ? b.map(v => a * v) : a * b
}

function outfitSignals(kind, form) {
  const female = form === 'F'
  const body = shapeBody(bodyParams(7, {build: female ? 0.32 : 0.56, height: female ? 1.67 : 1.74}), kind)
  const features = [...PRESETS[kind].parts, ...(extras[kind] ?? [])].reduce((bits, name) => bits | featureBits[name], 0)
  const look = {outfit: kind, features}
  const burgundy = hslToRgb(0.96, 0.41, 0.31)
  const palette = kindPalette(kind, {
    skin: hslToRgb(0.07, 0.40, 0.57),
    upper: kind === 'coat' ? burgundy : hslToRgb(0.54, 0.27, female ? 0.46 : 0.38),
    lower: hslToRgb(0.60, 0.17, 0.26),
    hair: hslToRgb(0.06, 0.25, 0.21),
    shoe: [0.036, 0.029, 0.025],
    coat: burgundy,
    hat: hslToRgb(0.76, 0.43, 0.42),
    band: [0.6, 0.62, 0.58],
  }, 0.60, 0.53)
  const pose = new Float32Array(JOINT_COUNT * 3)
  poseInto(pose, body, {walk: 0, t: 0, speed: 0})
  const signals = personSignals({}, pose, body, {look, palette})
  const finishes = kindFinishes(kind)
  return {features, signals: {...signals, fUpper: finishes.upper, fLower: finishes.lower}}
}

function extract(node, group, context, signals) {
  const {type, params = {}, transform = {}} = node
  const {translate, rotate, scale} = transform
  let {frame, offset, rotation, sizeScale, material} = context
  if (typeof translate === 'string') {
    if (frame !== null) throw new Error('Nested outfit frames in ' + group.part)
    frame = translate
  } else if (translate) {
    offset = resolve(translate, signals).map((v, i) => offset[i] + sizeScale * v)
  }
  // Symbolic turns belong to the live frame. Only authored local angles are stored.
  if (Array.isArray(rotate)) rotation = resolve(rotate, signals)
  if (scale) sizeScale *= resolve(scale, signals)

  if (type === 'material' || type === 'transform') {
    extract(node.child, group, {frame, offset, rotation, sizeScale, material: type === 'material' ? params : material}, signals)
    return
  }
  if (type === 'union' || type === 'smoothUnion') {
    if (type === 'smoothUnion') group.k = sizeScale * resolve(node.k, signals)
    for (const child of node.children) extract(child, group, {frame, offset, rotation, sizeScale, material}, signals)
    return
  }

  const scaled = value => sizeScale * resolve(value, signals)
  const endpoint = value => typeof value === 'string' ? value : resolve(value, signals).map(v => v * sizeScale)
  const rgb = group.part === 'Hat' ? [0.083, 0.068, 0.058] : resolve(material.color, signals)
  const shape = {
    type, frame, a: null, b: null, offset: [...offset], rotation: [...rotation],
    radii: null, r1: 0, r2: 0, round: 0, rgb: [...rgb],
    finish: typeof material.finish === 'object' ? resolve(material.finish, signals) : material.finish,
    emit: material.emit ?? 0,
  }
  switch (type) {
    case 'ellipsoid':
      shape.radii = resolve(params.radii, signals).map(v => v * sizeScale)
      break
    case 'box':
      shape.radii = resolve(params.size, signals).map(v => v * sizeScale)
      shape.round = scaled(params.round ?? 0)
      break
    case 'torus':
      shape.r1 = scaled(params.major)
      shape.r2 = scaled(params.minor)
      break
    case 'taper':
    case 'cylinder':
    case 'cone':
      shape.a = endpoint(params.start)
      shape.b = endpoint(params.end)
      shape.r1 = scaled(params.r1)
      shape.r2 = scaled(params.r2 ?? params.r1)
      break
    default:
      throw new Error('Unsupported outfit primitive: ' + type)
  }
  group.shapes.push(shape)
}

/**
 * Return named parts with their authored smooth-union width k and primitives.
 * Positions are [left, up, forward] in metres, local to frame when it is set.
 * Endpoints a and b are channel names, local positions or null when unused.
 * Symbolic frame turns follow the original channels: capAt/capTurn, head/headTurn,
 * calf and shin / ShinTurn, packAt/packTurn, capeAt/capeTurn. Remaining frames
 * use the body turn, except Band and the round shoulder and knee shells.
 * Local rotation is XYZ in degrees. RGB is linear. Box radii are half extents.
 * Torus r1 and r2 are its major and minor radii. Unused scalar fields are zero.
 */
export function heathOutfit(kind, form = 'M') {
  if (!Object.hasOwn(PRESETS, kind)) throw new RangeError('Unknown Heath outfit: ' + kind)
  if (form !== 'M' && form !== 'F') throw new RangeError('Unknown Heath form: ' + form)
  const {features, signals} = outfitSignals(kind, form)
  return Object.entries(personParts('near')).filter(([part]) => features & FEATURE[part]).map(([part, node]) => {
    const group = {part, k: 0, shapes: []}
    extract(node, group, {frame: null, offset: zero, rotation: zero, sizeScale: 1, material: null}, signals)
    return group
  })
}
