// Fit the articulated hand mesh to the same forearm and palm field on both
// sides. Done when baking clothes, before the wrist can bend or twist.
import { skinShapes } from '../characters/skin-shapes.js'
import { wristField } from '../characters/body-tape.js'

const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

/** Open skin edges near height y (m) on one arm. of maps duplicate positions to one index. */
export function border({ pos, flesh, n }, tris, y, side) {
  const key = i => [0, 1, 2].map(k => Math.round(pos[3 * i + k] * 1e5)).join(), seen = new Map(), of = new Map(), near = [], edges = new Map()
  const same = i => { if (!of.has(i)) { const k = key(i); if (!seen.has(k)) seen.set(k, i); of.set(i, seen.get(k)) } return of.get(i) }
  for (let j = 0; j < tris.length; j += 3) {
    const t = [tris[j], tris[j + 1], tris[j + 2]]; if (!t.every(i => i < n && flesh[i] >= .5 && side * pos[3 * i + 2] > .1 && Math.abs(pos[3 * i + 1] - y) < .06)) continue
    near.push(t); for (let e = 0; e < 3; e++) { const a = same(t[e]), b = same(t[(e + 1) % 3]), k = a < b ? a + '_' + b : b + '_' + a; edges.has(k) ? edges.set(k, null) : edges.set(k, [a, b]) }
  }
  return { free: [...edges.values()].filter(e => e && Math.abs(pos[3 * e[0] + 1] - y) < .035 && Math.abs(pos[3 * e[1] + 1] - y) < .035), of, near }
}

// One edge on the sleeve side meets two on the hand. Split the coarser
// triangle and share indices. A point interpolated at rest would tear off
// the edge when its two neighbours take different shares of the bend.
function stitch(a, lists, y, side) {
  const { free, of } = border(a, lists.flatMap(g => g.l), y, side)
  const adjacent = new Map(), edge = (i, j) => Math.min(i,j) * a.n + Math.max(i,j)
  for (const [i,j] of free) {
    if (!adjacent.has(i)) adjacent.set(i, new Set())
    if (!adjacent.has(j)) adjacent.set(j, new Set())
    adjacent.get(i).add(j)
    adjacent.get(j).add(i)
  }
  const split = new Map()
  for (const [i,j] of free) {
    const mid = [...adjacent.get(i)].find(k => adjacent.get(j).has(k))
    if (mid == null) continue
    const error = Math.hypot(...[0,1,2].map(c => a.pos[3*mid+c] - .5*(a.pos[3*i+c]+a.pos[3*j+c])))
    if (error < .0005) split.set(edge(i,j), mid)
  }
  for (const { l } of lists) {
    const end = l.length
    for (let i = 0; i < end; i++) {
      const first = of.get(l[i])
      if (adjacent.has(first) || (a.part[first] === 1 && Math.abs(a.pos[3*first+1]-y) < .021)) l[i] = first
    }
    for (let i = 0; i < end; i += 3) {
      for (let c = 0; c < 3; c++) {
        const j = i+(c+1)%3, mid = split.get(edge(l[i+c], l[j]))
        if (mid == null) continue
        l.push(mid, l[j], l[i+(c+2)%3])
        l[j] = mid
        break
      }
    }
  }
}

export function fitWrists(a, lists, rest) {
  const transition = new Map()
  const body = skinShapes(), field = wristField(body)
  const [x,y,z] = body.joints.wrist
  const [wx,wy,wz] = rest[4]
  for (const side of [-1,1]) stitch(a, lists, wy - .012, side)
  for (let i = 0; i < a.n; i++) {
    if (a.part[i] !== 1) continue
    const j = 3*i, h = 1000*(a.pos[j+1]-wy), side = Math.sign(a.pos[j+2])
    const u = 1000*(a.pos[j]-wx), v = 1000*(Math.abs(a.pos[j+2])-wz)
    // Fade out before the cuff, free thumb and knuckles. Use the same
    // function on either side, in the palm's rest frame.
    const share = step(-72,-30,h) * (1-step(35,85,h)) * (1-step(40,60,Math.hypot(u,v)))
    if (!share) continue
    if (share < 1) transition.set(i, { weight: 4*share*(1-share), sum: [0,0,0] })
    const point = t => [x + u*t, y+h, z + v*t]
    let lo = 0, hi = 2
    for (let k = 0; k < 14; k++) {
      const mid = (lo+hi)/2
      if (field(point(mid)) > 0) hi = mid
      else lo = mid
    }
    const r = (lo+hi)/2, p = point(r)
    a.pos[j] += .001*share*u*(r-1)
    a.pos[j+2] += .001*side*share*v*(r-1)
    const normal = p.map((_, k) => field(p.with(k,p[k]+.5)) - field(p.with(k,p[k]-.5)))
    normal[2] *= side
    const len = Math.hypot(...normal) || 1
    const blended = normal.map((n,k) => share*n/len + (1-share)*a.nor[j+k])
    const scale = Math.hypot(...blended) || 1
    a.nor.set(blended.map(n => n/scale), j)
  }
  // Where the projection fades, the slope also depends on the change in
  // its weight. Take it from the triangles there. At either end keep the
  // smooth field gradient or the hand model's original normal.
  for (const { l } of lists) for (let t = 0; t < l.length; t += 3) {
    const i = l[t], j = l[t+1], k = l[t+2]
    if (!transition.has(i) && !transition.has(j) && !transition.has(k)) continue
    const delta = v => [0,1,2].map(c => a.pos[3*v+c] - a.pos[3*i+c])
    const u = delta(j), v = delta(k)
    for (const index of [i,j,k]) {
      const blend = transition.get(index)
      if (!blend) continue
      for (let c = 0; c < 3; c++) {
        const b = (c+1)%3, d = (c+2)%3
        blend.sum[c] += u[b]*v[d] - u[d]*v[b]
      }
    }
  }
  for (const [i, { weight, sum }] of transition) {
    const len = Math.hypot(...sum)
    if (!len) continue
    const n = sum.map((v,c) => weight*v/len + (1-weight)*a.nor[3*i+c])
    const scale = Math.hypot(...n) || 1
    a.nor.set(n.map(v => v/scale), 3*i)
  }
}
