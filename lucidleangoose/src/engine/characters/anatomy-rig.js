// Anatomy states for characters that have no muscle simulation of Crumble's kind (anatomy.js): a kinematic
// skeleton with joint limits and actuators (Parkie, the crowd's people) and a soft body of the model kind (the
// jellyfish). Pure: no DOM, no GPU. The parts have the shapes readAnatomy gives (anatomy-view.js), so the panel,
// the inner field, the overlay and get_anatomy work on them unchanged. Design: docs/anatomy-panel-20261215.md,
// section "More characters".

const { hypot, atan2, max, min, PI } = Math
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = (a) => hypot(a[0], a[1], a[2])
export const unit = (a, fallback = [0, 1, 0]) => {
  const l = len(a)
  return l > 1e-12 ? scale(a, 1 / l) : fallback.slice()
}
export const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const r3 = (v) => [+v[0].toFixed(4), +v[1].toFixed(4), +v[2].toFixed(4)]
const D2R = PI / 180

/** Densities (kg/m^3) of the parts that are not tissue: steel for a robot's frame and rams. */
export const STEEL = 7850

/** A bone between two points (taper r1 at a, r2 at b; metres). */
export function boneOf(id, name, a, b, r1, r2 = r1, density = 1900) {
  const length = len(sub(b, a))
  return { id, kind: 'bone', name, a: r3(a), b: r3(b), r1: +r1.toFixed(4), r2: +r2.toFixed(4), length: +length.toFixed(4), mass: +(density * PI * r1 * r2 * length).toFixed(2), density }
}

/**
 * A hinge (or the bend of a ball joint) at `at`: the parent bone runs along `parent` (into the joint), the child
 * along `child` (out of it), both directions. axis: the hinge axis; null for a ball joint (the plane of the bend
 * then). The angle is the child's turn from the parent's line about the axis (radians, signed by the axis); lo, hi
 * and rest in degrees (the limits are data of the character). reach: the drawn needle's length (m).
 */
export function hingeOf({ id, name, at, parent, child, axis = null, lo, hi, rest = 0, reach = 0.1, socket = 'hinge', rate = 0, torque = 0, density = 1900 }) {
  const pu = unit(parent)
  let ax = axis ? unit(axis) : unit(cross(pu, unit(child)), Math.abs(pu[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])
  // the plane of the hinge: u the parent's line (made normal to the axis), v = axis x u
  const u = unit(sub(pu, scale(ax, dot(pu, ax))), Math.abs(ax[1]) < 0.9 ? cross(ax, [0, 1, 0]) : cross(ax, [1, 0, 0]))
  const v = cross(ax, u)
  const angle = atan2(dot(child, v), dot(child, u))
  return {
    id,
    kind: 'joint',
    name,
    socket,
    at: r3(at),
    axis: r3(ax),
    plane: { u: r3(u), v: r3(v), offset: 0 },
    reach: +reach.toFixed(3),
    angle: +angle.toFixed(4),
    rest: +(rest * D2R).toFixed(4),
    lo: +(lo * D2R).toFixed(4),
    hi: +(hi * D2R).toFixed(4),
    rate: +rate.toFixed(4),
    torque: +(+torque).toPrecision(4),
    density,
  }
}

/**
 * A linear actuator (a "muscle" with state) across a joint, from `origin` on the parent to `insertion` on the
 * child: shortening pulls the insertion toward the origin. activation 0..1, command 0..1 (what it is told), force
 * and fmax (N), rest (its length at the joint's rest angle, m). thick: its drawn radius (m).
 */
export function actuatorOf({ id, name, joint, origin, insertion, activation, command = activation, force, fmax, rest, thick, density = STEEL, drive = null }) {
  const span = sub(origin, insertion)
  const length = len(span)
  const out = {
    id,
    kind: 'muscle',
    name,
    joint,
    drawn: true,
    activation: +clamp01(activation).toFixed(4),
    command: +clamp01(command).toFixed(4),
    force: +(+force).toPrecision(5),
    fmax,
    force_share: +(force / fmax).toFixed(4),
    length: +length.toFixed(4),
    rest_length: +rest.toFixed(4),
    length_ratio: +(length / max(rest, 1e-9)).toFixed(4),
    fibre_ratio: +(length / max(rest, 1e-9)).toFixed(4),
    density,
    origin: r3(origin),
    insertion: r3(insertion),
    belly: r3(lerp3(origin, insertion, 0.5)),
    direction: r3(unit(span)),
    span: +length.toFixed(4),
    radius: thick,
    thick: +thick.toFixed(4),
    mass: +(density * PI * thick * thick * length * 0.25).toFixed(2),
  }
  if (drive) out.drive = drive
  return out
}
const clamp01 = (x) => max(0, min(1, x))

/**
 * A state for the panel: { character, name, height, soft, time, frame, bones, joints, muscles, tendons, fat } and,
 * for these characters, labels (the panel's names of the layers: a jellyfish has no bones), layers (the layers it
 * has), volumes (volume constraints: kind 'volume') and extra (a summary the tool returns: Parkie's limp).
 */
export function rigState({ id, name, height, time = 0, soft = 'cpu', bones = [], joints = [], muscles = [], tendons = [], fat = [], volumes = [], labels = null, layers = null, extra = null, note = null, frame = 'actor: metres, +Y up, +Z forward' }) {
  const out = { character: id, name, height, soft, time: +time.toFixed(3), frame, bones, joints, muscles, tendons, fat, volumes }
  if (labels) out.labels = labels
  if (layers) out.layers = layers
  if (extra) out.extra = extra
  if (note) out.note = note
  return out
}

/** Rate (rad/s) of each joint from its last angle: memo keeps the angles and the time between calls. */
export function jointRates(joints, memo, time) {
  const dt = memo.time == null ? 0 : time - memo.time
  for (const j of joints) {
    const last = memo.angles.get(j.id)
    j.rate = dt > 1e-6 && last != null ? +((j.angle - last) / dt).toFixed(4) : 0
    memo.angles.set(j.id, j.angle)
  }
  memo.time = time
  return joints
}
export const rateMemo = () => ({ angles: new Map(), time: null })
