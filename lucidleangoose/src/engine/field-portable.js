import { Vector3 } from 'three'

// A rotating wing or finger can occupy only a sliver of its axis-aligned
// region. Fit an orthonormal frame to the control points, then bound the
// full endpoint balls in that frame. This includes every point of a taper,
// a thick membrane or a quadratic sweep (including the varying radius).
const axes = [new Vector3(), new Vector3(), new Vector3()]
const [x, y, z] = axes
const delta = new Vector3()
const up = new Vector3(0, 1, 0)
const right = new Vector3(1, 0, 0)
const points = []
const radii = []
const cache = new WeakMap()
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]

function oriented(g, out) {
  let n = 0
  for (const s of g.shapes) {
    if (!s.a) return false
    points[n] = s.a
    radii[n++] = s.size.x
    points[n] = s.b
    radii[n++] = s.c ? s.size.y : s.size.z
    if (s.c) {
      points[n] = s.c
      radii[n++] = s.size.z
    }
  }

  // Two linear walks approximate the diameter. The most distant point
  // from that chord supplies the plane of a folded sail or bent limb.
  let first = points[0],
    last = first
  for (let j = 0; j < 2; j++) {
    first = last
    let distance = 0
    for (let i = 0; i < n; i++) {
      const d = points[i].distanceToSquared(first)
      if (d > distance) {
        last = points[i]
        distance = d
      }
    }
    if (distance < 1e-12) return false
  }
  x.subVectors(last, first).normalize()
  let width = 0
  for (let i = 0; i < n; i++) {
    delta.subVectors(points[i], first)
    delta.addScaledVector(x, -x.dot(delta))
    const d = delta.lengthSq()
    if (d > width) {
      y.copy(delta)
      width = d
    }
  }
  if (width < 1e-12) y.copy(Math.abs(x.y) < 0.9 ? up : right)
  z.crossVectors(x, y).normalize()
  y.crossVectors(z, x)
  // Cover the polynomial smooth-min inflation, plus the maximum hit
  // tolerance for the portable marcher, including in Lite.
  const margin = g.margin + 0.009
  for (let j = 0; j < 3; j++) {
    const axis = axes[j]
    let lo = Infinity,
      hi = -Infinity
    for (let i = 0; i < n; i++) {
      const center = axis.dot(points[i])
      lo = Math.min(lo, center - radii[i])
      hi = Math.max(hi, center + radii[i])
    }
    out[j] = lo - margin
    out[j + 4] = hi + margin
    axis.toArray(out, 12 + j * 4)
  }
  // Expected projected area, averaged over viewing directions.
  const a = out[4] - out[0],
    b = out[5] - out[1],
    c = out[6] - out[2]
  delta.subVectors(g.max, g.min)
  return a * (b + c) + b * c < delta.x * (delta.y + delta.z) + delta.y * delta.z
}

export function packBounds(g, out, offset) {
  // Both eyes and all instances of a shared pose use the same frame.
  let entry = cache.get(g)
  if (!entry) {
    entry = { data: new Float32Array(24), version: -1 }
    cache.set(g, entry)
  }
  if (entry.version !== g.boundsVersion) {
    if (!oriented(g, entry.data)) {
      g.min.toArray(entry.data, 0)
      g.max.toArray(entry.data, 4)
      entry.data.set(identity, 12)
    }
    entry.version = g.boundsVersion
  }
  out.set(entry.data, offset)
}

// Precompute the cone slope and triangle basis once per pose instead of
// rebuilding them for every ray step, normal sample and pigment lookup.
export function packPrimitive(s, out, i) {
  const { a, b, c, size } = s
  if (s.type === 'bell') {
    // apex, axis rotation, (margin radius, apex height, bulge), half thickness at apex, middle and margin
    s.center.toArray(out, i)
    s.quat.toArray(out, i + 4)
    size.toArray(out, i + 8)
    s.profile.toArray(out, i + 16)
    return
  }
  x.subVectors(b, a)
  if (s.type === 'taper' || s.type === 'cone') {
    s.center.toArray(out, i)
    s.quat.toArray(out, i + 4)
    size.toArray(out, i + 8)
    const h = size.y
    if (h < 5e-9) x.copy(up)
    else x.multiplyScalar(0.5 / h)
    x.toArray(out, i + 16)
    // a capped cone reads only its centre, axis and size (field-shader.js cone2)
    if (s.type === 'cone') return
    if (2 * h <= Math.abs(size.x - size.z)) {
      // The smaller end ball is entirely inside its partner.
      out[i + 19] = out[i + 20] = 0
      out[i + 21] = out[i + 22] = size.x >= size.z ? -h : h
      out[i + 23] = Math.max(size.x, size.z)
    } else {
      const slope = (size.x - size.z) / (2 * h)
      out[i + 19] = slope
      out[i + 20] = slope / Math.sqrt(1 - slope * slope)
      out[i + 21] = -h
      out[i + 22] = h
      out[i + 23] = 0.5 * (size.x + size.z)
    }
    return
  }
  a.toArray(out, i)
  delta.subVectors(c, a)
  const length = x.length()
  if (length === 0) x.copy(delta)
  if (!x.lengthSq()) x.copy(right)
  x.normalize()
  z.crossVectors(x, delta)
  if (z.lengthSq() < 1e-24) z.crossVectors(x, Math.abs(x.y) < 0.9 ? up : right)
  z.normalize()
  y.crossVectors(z, x)
  x.toArray(out, i + 16)
  y.toArray(out, i + 4)
  z.toArray(out, i + 20)
  // a membrane: its half thickness, and its ruffle (signed amplitude) and folds (field-shader.js ruffleOf)
  out[i + 7] = s.thickness ?? size.x
  // A collapsed panel has no fold frame. Both samplers use the plain stroke.
  out[i + 19] = length > 1e-6 && y.dot(delta) > 1e-6 ? (s.ruffle ?? 0) : 0
  out[i + 23] = s.folds ?? 0
  out[i + 8] = length
  out[i + 9] = x.dot(delta)
  out[i + 10] = y.dot(delta)
}
