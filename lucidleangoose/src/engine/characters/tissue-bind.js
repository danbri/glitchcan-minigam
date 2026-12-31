// Rest-space search shared by the CPU reference and WebGPU lattice.
// Each muscle corner follows its own bones plus a weighted local tissue
// displacement. The GPU consumes the binding directly in tissue-lattice.js.
import { boneIndex } from './layer-rig.js'

/** The matrices of the limbs; all others are the trunk. */
const LIMB = new Map([0, 1].flatMap((s) => [...['humerus', 'ulna', 'radius'].map((b) => [boneIndex(b, s), 1 + s]), ...['femur', 'shin', 'foot', 'patella'].map((b) => [boneIndex(b, s), 3 + s])]))
/** How much the shape of the tissue counts when it is `late` seconds behind the bones: a shape of an old pose on a new one stands out of the skin by some centimetres. was: the value before, dt: s since then; it changes in steps that nobody sees. */
export function lateTrust(late, was = 1, dt = 1) {
  const t = Math.min(1, Math.max(0, (late - 0.12) / 0.28)), to = 1 - t * t * (3 - 2 * t); return Math.min(was + 3 * dt, Math.max(was - 8 * dt, to))
}
// Outside a tetrahedron the closest material point lies on a face visible
// from the query. Negative barycentric coordinates identify those faces.
// Work in rest metres. Clipping barycentric coordinates instead biases the
// result towards large cells and can collapse a whole patch onto a vertex.
function projectFace(node, tet, t, f, x, y, z, limit, result) {
  const a=(f+1)&3, b=(f+2)&3, c=(f+3)&3
  const A=3*tet[4*t+a], B=3*tet[4*t+b], C=3*tet[4*t+c]
  const px=x-node[A], py=y-node[A+1], pz=z-node[A+2]
  const ux=node[B]-node[A], uy=node[B+1]-node[A+1], uz=node[B+2]-node[A+2]
  const vx=node[C]-node[A], vy=node[C+1]-node[A+1], vz=node[C+2]-node[A+2]
  const uu=ux*ux+uy*uy+uz*uz, uv=ux*vx+uy*vy+uz*vz, vv=vx*vx+vy*vy+vz*vz
  const pu=px*ux+py*uy+pz*uz, pv=px*vx+py*vy+pz*vz
  const det=uu*vv-uv*uv
  const u=(pu*vv-pv*uv)/det, v=(pv*uu-pu*uv)/det
  function check(s,r){
    const dx=px-s*ux-r*vx, dy=py-s*uy-r*vy, dz=pz-s*uz-r*vz
    const d=dx*dx+dy*dy+dz*dz
    if(d<limit){
      limit=d
      result[f]=0;result[a]=Math.max(0,1-s-r);result[b]=s;result[c]=r
    }
  }
  if(u>=0 && v>=0 && u+v<=1)check(u,v)
  else{
    check(Math.min(1,Math.max(0,pu/uu)),0)
    check(0,Math.min(1,Math.max(0,pv/vv)))
    const e=Math.min(1,Math.max(0,(pv-pu+uu-uv)/(uu-2*uv+vv)))
    check(1-e,e)
  }
  return limit
}

/** file: readHeadSdf() of scripts/layers/volume.py. */
export function tissueCarrier(file) {
  const { a, volume } = file, n = a.node.length / 3, nt = a.tet.length / 4, names = volume.bones.map((b) => boneIndex(b.replace(/\/1$/, ''), b.endsWith('/1') ? 1 : 0)), bone = Uint8Array.from(a.bone, (b) => names[b]), at = new Float32Array(3 * n), shift = new Float32Array(3 * n), size = 0.03, cells = new Map(), key = (x, y, z) => (x + 64) * 65536 + (y + 64) * 256 + z + 64
  const limbs = Uint8Array.from(bone, b => LIMB.get(b) ?? 0)
  const inverse = new Float32Array(12 * nt), cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  for (let t = 0; t < nt; t++) {
    const p = [0, 1, 2, 3].map((k) => [0, 1, 2].map((c) => a.node[3 * a.tet[4 * t + k] + c])), e = [1, 2, 3].map((k) => p[k].map((v, c) => v - p[0][c])), r = [cross(e[1], e[2]), cross(e[2], e[0]), cross(e[0], e[1])], det = e[0][0] * r[0][0] + e[0][1] * r[0][1] + e[0][2] * r[0][2]
    inverse.set([...r.flat().map((v) => v / det), ...p[0]], 12 * t)
    const lo = [0, 1, 2].map((c) => Math.floor((Math.min(...p.map((q) => q[c])) - 0.012) / size)), hi = [0, 1, 2].map((c) => Math.floor((Math.max(...p.map((q) => q[c])) + 0.012) / size))
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z), list = cells.get(k); if (list) list.push(t); else cells.set(k, [t]) }
  }
  let scale = 1
  return {
    nodes: n,
    /** What the worker sent: 3 numbers for each node, m at the size of the rest pose; null: the bones only. */
    take(s) { if (s) shift.set(s); else shift.fill(0) },
    /** Places of the nodes in the world. M: 12 numbers for each matrix. trust: 1 the shape of the tissue counts in full, 0 the bones only (lateTrust). */
    follow(M, trust = 1) {
      const k = Math.hypot(M[0], M[4], M[8]) * trust; scale = k
      for (let i = 0; i < n; i++) {
        const x = a.node[3 * i], y = a.node[3 * i + 1], z = a.node[3 * i + 2]; let u = shift[3 * i] * k, v = shift[3 * i + 1] * k, w = shift[3 * i + 2] * k
        for (let j = 0; j < 4; j++) { const s = a.share[4 * i + j]; if (!s) continue; const m = 12 * bone[4 * i + j]; u += s * (M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]); v += s * (M[m + 4] * x + M[m + 5] * y + M[m + 6] * z + M[m + 7]); w += s * (M[m + 8] * x + M[m + 9] * y + M[m + 10] * z + M[m + 11]) }
        at[3 * i] = u; at[3 * i + 1] = v; at[3 * i + 2] = w
      }
      return at
    },
    /** Tie points (3 numbers each, rest pose). How sure each one is: 1 in the volume or near it, 0 far away from it, for example in the hand or the head.
     * bones, shares: 4 for each point, the bones that carry it without the volume: a point goes only with cells of its own limb, so a hand beside the thigh does not stick to it. */
    bind(points, bones = null, shares = null) {
      const same = (i, t) => { if (!bones) return true; let s = 0, all = 0; for (let j = 0; j < 4; j++) { const u = shares[4 * i + j]; all += u; for (let k = 0; k < 4 && u; k++) for (let q = 0; q < 4; q++) { const n = 4 * a.tet[4 * t + k] + q; if (a.share[n] > 0.02 && bone[n] === bones[4 * i + j]) { s += u; k = 9; break } } } return s > 0.6 * all }
      const count = points.length / 3, node = new Uint16Array(4 * count), share = new Float32Array(4 * count), sure = new Float32Array(count), w = [0, 0, 0, 0]
      // A point's limb distribution is independent of the neighbouring
      // cells. Compute it once, and reuse the same five bins for each cell.
      // Keep single-precision accumulation for consistency with the cache.
      const own = new Float32Array(5), parts = new Float32Array(5)
      const sum = v => v[0] + v[1] + v[2] + v[3] + v[4]
      const agree = (t, total) => {
        parts.fill(0)
        for (let k = 0; k < 4; k++) {
          const weight = Math.max(0, w[k]), offset = 4 * a.tet[4*t + k]
          for (let j = offset; j < offset + 4; j++) parts[limbs[j]] += weight * a.share[j]
        }
        const all = sum(parts)
        let overlap = 0
        for (let j = 0; j < 5; j++) overlap += Math.min(parts[j] / all, own[j] / total)
        return overlap
      }
      // Keep exterior candidates for projection. The matching limb fraction
      // is known only once the whole neighbourhood has been scored.
      const candidates = [], closest = new Float64Array(4)
      for (let i = 0; i < count; i++) {
        const x = points[3 * i], y = points[3 * i + 1], z = points[3 * i + 2]; let best = -1, low = -1.2, fit = 1, top = -9
        if (bones) {
          own.fill(0)
          for (let j = 4*i; j < 4*i + 4; j++) own[LIMB.get(bones[j]) ?? 0] += shares[j]
        }
        const total = sum(own)
        const nearby = cells.get(key(Math.floor(x / size), Math.floor(y / size), Math.floor(z / size))) ?? []
        candidates.length = 0
        let settled = false
        for (const t of nearby) {
          const o = 12 * t, p = x - inverse[o + 9], q = y - inverse[o + 10], r = z - inverse[o + 11]
          for (let k = 0; k < 3; k++) w[k + 1] = inverse[o + 3 * k] * p + inverse[o + 3 * k + 1] * q + inverse[o + 3 * k + 2] * r
          w[0] = 1 - w[1] - w[2] - w[3]
          const least = Math.min(w[0],w[1],w[2],w[3])
          if (least <= -1.2 || !same(i, t)) continue
          const g = bones ? agree(t, total) : 1
          if (bones && least < 0) {
            let visible = 0
            for (let f = 0; f < 4; f++) if (w[f] < 0) visible |= 1 << f
            candidates.push(t, g, visible)
          }
          if (settled) continue
          const score = Math.min(0, least) + 1.5 * Math.min(1, g / 0.7)
          if (score > top) {
            top = score; low = least; fit = g; best = t; share.set(w, 4 * i)
          }
          // Keep the first close match for confidence. Just outside a
          // face, still consider the remaining cells for interpolation.
          settled = low >= -1e-4 && fit > 0.7
          if (settled && (!bones || low >= 0)) break
        }
        if (best < 0) continue
        if (bones && low < 0) {
          let distance = Infinity
          for (let j = 0; j < candidates.length; j += 3) {
            if (candidates[j+1] < Math.min(.7, fit)) continue
            const t = candidates[j], visible = candidates[j+2]
            for (let f = 0; f < 4; f++) if (visible & (1 << f)) {
              const next = projectFace(a.node,a.tet,t,f,x,y,z,distance,closest)
              if (next < distance) { best = t; distance = next }
            }
          }
          if(!Number.isFinite(distance))throw Error('No compatible face on the tissue volume')
          share.set(closest,4*i)
        }
        node.set(a.tet.subarray(4 * best, 4 * best + 4), 4 * i); sure[i] = Math.min(1, Math.max(0, (low + 1.2) / 0.4)) * Math.min(1, Math.max(0, (fit - 0.15) / 0.35))
      }
      return { node, share, sure, bones, shares }
    },
    /** Move bound points: 4 numbers for each in `out`; where a point is not sure the place that is there already counts. from: number of the first point in `out`. */
    move({ node, share, sure, bones }, out, from = 0) {
      for (let i = 0; i < sure.length; i++) {
        if(!sure[i])continue
        // A bone-bound point already has its own posed location in out.
        // Unbound probes still interpolate absolute node positions.
        const source=bones?shift:at
        for(let r=0;r<3;r++){
          let d=0
          for(let k=0;k<4;k++)d+=share[4*i+k]*source[3*node[4*i+k]+r]
          const j=4*(i+from)+r
          out[j]+=sure[i]*(bones?scale*d:d-out[j])
        }
      }
    },
  }
}
