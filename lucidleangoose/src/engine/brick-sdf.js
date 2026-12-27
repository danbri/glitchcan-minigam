// Signed distance to closed surfaces, kept only near the surface in bricks of 8³ cells with 9³ samples: the same layout as splat-bake-bricks.js
// (a shared face of samples at the positive end), so linear filtering inside one brick is exact and needs no neighbour. Used for bodies in their rest pose
// (characters/skin-shell.js). Values are signed bytes: distance / band. Positive outside. Record: docs/people-body/body-sdf.md.
const SIDE = 8, SAMPLES = SIDE + 1

/**
 * Distance of a grid of points to a closed triangle surface, exact within `band`; farther points get ±band. Points m, triangles as indices.
 * gaps: the surface has small gaps; the sign then comes from the winding number (Jacobson, Kavan and Sorkine-Hornung 2013), which is slower.
 */
export function distanceGrid(points, triangles, { lo, n, h, band, gaps = false }) {
  const [nx, ny, nz] = n, d = new Float32Array(nx * ny * nz).fill(9), P = points, T = triangles, count = T.length / 3
  // Sign from the angle weighted normal of the nearest face, edge or corner (Bærentzen and Aanæs 2005).
  const face = new Float64Array(3 * count), corner = new Float64Array(P.length), edges = new Map(), key = (a, b) => (a < b ? a * 1048576 + b : b * 1048576 + a)
  for (let t = 0; t < count; t++) {
    const v = [T[3 * t], T[3 * t + 1], T[3 * t + 2]], p = v.map((i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]), s = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
    const e = s(p[1], p[0]), f = s(p[2], p[0]), c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...c) || 1
    for (let k = 0; k < 3; k++) face[3 * t + k] = c[k] / l
    for (let k = 0; k < 3; k++) {
      const a = s(p[(k + 1) % 3], p[k]), b = s(p[(k + 2) % 3], p[k]), w = Math.acos(Math.min(1, Math.max(-1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1))))
      for (let q = 0; q < 3; q++) corner[3 * v[k] + q] += (w * c[q]) / l
      const id = key(v[k], v[(k + 1) % 3]), g = edges.get(id) ?? [0, 0, 0]; for (let q = 0; q < 3; q++) g[q] += c[q] / l; edges.set(id, g)
    }
  }
  const hit = [0, 0, 0]
  for (let t = 0; t < count; t++) {
    const A = T[3 * t], B = T[3 * t + 1], C = T[3 * t + 2], ax = P[3 * A], ay = P[3 * A + 1], az = P[3 * A + 2], bx = P[3 * B] - ax, by = P[3 * B + 1] - ay, bz = P[3 * B + 2] - az, cx = P[3 * C] - ax, cy = P[3 * C + 1] - ay, cz = P[3 * C + 2] - az
    const bb = bx * bx + by * by + bz * bz, bc = bx * cx + by * cy + bz * cz, cc = cx * cx + cy * cy + cz * cz, det = bb * cc - bc * bc
    if (det < 1e-22) continue
    const range = [[ax, bx, cx], [ay, by, cy], [az, bz, cz]].map(([o, u, v], k) => [Math.max(0, Math.ceil((o + Math.min(0, u, v) - band - lo[k]) / h)), Math.min(n[k] - 1, Math.floor((o + Math.max(0, u, v) + band - lo[k]) / h))])
    const EA = edges.get(key(A, B)), EB = edges.get(key(B, C)), EC = edges.get(key(C, A))
    for (let k = range[2][0]; k <= range[2][1]; k++) for (let j = range[1][0]; j <= range[1][1]; j++) for (let i = range[0][0]; i <= range[0][1]; i++) {
      const x = lo[0] + i * h - ax, y = lo[1] + j * h - ay, z = lo[2] + k * h - az, off = x * face[3 * t] + y * face[3 * t + 1] + z * face[3 * t + 2], at = i + nx * (j + ny * k), old = Math.abs(d[at])
      if (Math.abs(off) >= old + 1e-7 || Math.abs(off) > band) continue
      const pb = x * bx + y * by + z * bz, pc = x * cx + y * cy + z * cz; let u = (cc * pb - bc * pc) / det, v = (bb * pc - bc * pb) / det, way
      if (u >= 0 && v >= 0 && u + v <= 1) way = null
      else { // nearest edge or corner
        let best = 1e9
        for (let q = 0; q < 3; q++) {
          let s, uu, vv
          if (q === 0) { s = Math.min(1, Math.max(0, pb / bb)); uu = s; vv = 0 } else if (q === 1) { s = Math.min(1, Math.max(0, pc / cc)); uu = 0; vv = s } else { const ex = cx - bx, ey = cy - by, ez = cz - bz; s = Math.min(1, Math.max(0, ((x - bx) * ex + (y - by) * ey + (z - bz) * ez) / (ex * ex + ey * ey + ez * ez))); uu = 1 - s; vv = s }
          const gx = x - uu * bx - vv * cx, gy = y - uu * by - vv * cy, gz = z - uu * bz - vv * cz, g = gx * gx + gy * gy + gz * gz
          if (g < best) { best = g; u = uu; v = vv; const c = q === 0 ? (s <= 0 ? A : s >= 1 ? B : -1) : q === 1 ? (s <= 0 ? A : s >= 1 ? C : -1) : s <= 0 ? B : s >= 1 ? C : -1; if (c < 0) way = q === 0 ? EA : q === 1 ? EC : EB; else { hit[0] = corner[3 * c]; hit[1] = corner[3 * c + 1]; hit[2] = corner[3 * c + 2]; way = [hit[0], hit[1], hit[2]] } }
        }
      }
      const gx = x - u * bx - v * cx, gy = y - u * by - v * cy, gz = z - u * bz - v * cz, g = Math.sqrt(gx * gx + gy * gy + gz * gz)
      if (g >= old || g > band) continue
      const side = way ? gx * way[0] + gy * way[1] + gz * way[2] : off
      d[at] = side < 0 ? -g : g
    }
  }
  if (gaps) for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const at = i + nx * (j + ny * k); if (d[at] === 9) continue
    // between two neighbours that are both farther than a cell from the surface the sign cannot change
    if (i && d[at - 1] !== 9 && Math.abs(d[at]) > h && Math.abs(d[at - 1]) > h) { d[at] = d[at - 1] < 0 ? -Math.abs(d[at]) : Math.abs(d[at]); continue }
    const x = lo[0] + i * h, y = lo[1] + j * h, z = lo[2] + k * h; let sum = 0
    for (let t = 0; t < T.length; t += 3) {
      const a = 3 * T[t], b = 3 * T[t + 1], c = 3 * T[t + 2], ax = P[a] - x, ay = P[a + 1] - y, az = P[a + 2] - z, bx = P[b] - x, by = P[b + 1] - y, bz = P[b + 2] - z, cx = P[c] - x, cy = P[c + 1] - y, cz = P[c + 2] - z
      const la = Math.sqrt(ax * ax + ay * ay + az * az), lb = Math.sqrt(bx * bx + by * by + bz * bz), lc = Math.sqrt(cx * cx + cy * cy + cz * cz)
      sum += Math.atan2(ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx), la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb)
    }
    d[at] = (sum > Math.PI ? -1 : 1) * Math.abs(d[at]) // the sum is half the solid angle: 2 pi inside
  }
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) { let s = 1; for (let i = 0; i < nx; i++) { const at = i + nx * (j + ny * k); if (d[at] < 9) s = d[at] < 0 ? -1 : 1; else d[at] = s * band } }
  return d
}

/**
 * surfaces: a list of { points, triangles }; they become one body (union). h: size of a cell, m. band: m.
 * map: for each brick 0 outside, 1 inside, or 2 + number in the atlas.
 */
export function bakeBricks(surfaces, { h = 0.001, band = 0.004, gaps = false } = {}) {
  const lo = [9, 9, 9], hi = [-9, -9, -9]
  for (const { points } of surfaces) for (let i = 0; i < points.length; i++) { lo[i % 3] = Math.min(lo[i % 3], points[i]); hi[i % 3] = Math.max(hi[i % 3], points[i]) }
  for (let k = 0; k < 3; k++) lo[k] = (Math.floor(lo[k] / h / SIDE) - 1) * h * SIDE
  const size = hi.map((v, k) => Math.ceil((v - lo[k]) / h / SIDE) + 1), n = size.map((v) => v * SIDE + 1); let whole = null
  for (const { points, triangles } of surfaces) {
    if (surfaces.length === 1) { whole = distanceGrid(points, triangles, { lo, n, h, band, gaps }); break }
    whole ??= new Float32Array(n[0] * n[1] * n[2]).fill(band)
    const a = [9, 9, 9], b = [-9, -9, -9]; for (let i = 0; i < points.length; i++) { a[i % 3] = Math.min(a[i % 3], points[i]); b[i % 3] = Math.max(b[i % 3], points[i]) }
    const from = a.map((v, k) => Math.max(0, Math.floor((v - band - lo[k]) / h) - 1)), m = b.map((v, k) => Math.min(n[k], Math.ceil((v + band - lo[k]) / h) + 2) - from[k])
    const part = distanceGrid(points, triangles, { lo: from.map((v, k) => lo[k] + v * h), n: m, h, band, gaps })
    for (let k = 0; k < m[2]; k++) for (let j = 0; j < m[1]; j++) for (let i = 0; i < m[0]; i++) { const at = i + from[0] + n[0] * (j + from[1] + n[1] * (k + from[2])); whole[at] = Math.min(whole[at], part[i + m[0] * (j + m[1] * k)]) }
  }
  return packBricks(whole, { lo, h, band, size })
}
/** The bricks of a whole grid of distances. near: which bricks to keep, from the smallest and the greatest value. */
export function packBricks(whole, { lo, h, band, size }, near = (low, high) => low < h && high > -h) {
  const n = size.map((v) => v * SIDE + 1)
  const map = new Uint16Array(size[0] * size[1] * size[2]), kept = []
  for (let z = 0; z < size[2]; z++) for (let y = 0; y < size[1]; y++) for (let x = 0; x < size[0]; x++) {
    const values = new Int8Array(SAMPLES ** 3); let low = 9, high = -9
    for (let k = 0; k < SAMPLES; k++) for (let j = 0; j < SAMPLES; j++) for (let i = 0; i < SAMPLES; i++) { const v = whole[x * SIDE + i + n[0] * (y * SIDE + j + n[1] * (z * SIDE + k))]; low = Math.min(low, v); high = Math.max(high, v); values[i + SAMPLES * (j + SAMPLES * k)] = Math.round((127 * Math.max(-band, Math.min(band, v))) / band) }
    map[x + size[0] * (y + size[1] * z)] = near(low, high) ? 2 + kept.push(values) - 1 : low > 0 ? 0 : 1
  }
  if (kept.length > 65533) throw RangeError('Too many bricks')
  return { lo, h, band, size, map, kept }
}
/** Put bricks of several bodies in one atlas. Returns its data and the number of the first brick of each body. */
export function brickAtlas(bodies) {
  const total = bodies.reduce((s, b) => s + b.kept.length, 0), row = Math.min(200, Math.max(1, Math.ceil(Math.cbrt(total)))), size = [row * SAMPLES, row * SAMPLES, Math.max(1, Math.ceil(total / row / row)) * SAMPLES]
  const data = new Int8Array(size[0] * size[1] * size[2]), first = []; let at = 0
  for (const b of bodies) {
    first.push(at)
    for (const v of b.kept) { const o = [at % row, Math.floor(at / row) % row, Math.floor(at / row / row)].map((q) => q * SAMPLES); at++; for (let k = 0; k < SAMPLES; k++) for (let j = 0; j < SAMPLES; j++) data.set(v.subarray(SAMPLES * (j + SAMPLES * k), SAMPLES * (j + SAMPLES * k) + SAMPLES), o[0] + size[0] * (o[1] + j + size[1] * (o[2] + k))) }
  }
  return { data, size, row, first, bricks: total }
}
/** The same reading as the shader, for tests. */
export function readBricks(b, p) {
  const g = p.map((v, k) => (v - b.lo[k]) / b.h), c = g.map((v, k) => Math.max(0, Math.min(b.size[k] - 1, Math.floor(v / SIDE)))), id = b.map[c[0] + b.size[0] * (c[1] + b.size[1] * c[2])]
  if (id < 2) return id ? -b.band : b.band
  const v = b.kept[id - 2], q = g.map((x, k) => Math.max(0, Math.min(SIDE, x - c[k] * SIDE))), i = q.map((x) => Math.min(SIDE - 1, Math.floor(x))), f = q.map((x, k) => x - i[k]); let s = 0
  for (let k = 0; k < 8; k++) { const o = [k & 1, (k >> 1) & 1, k >> 2]; s += v[i[0] + o[0] + SAMPLES * (i[1] + o[1] + SAMPLES * (i[2] + o[2]))] * o.reduce((w, a, r) => w * (a ? f[r] : 1 - f[r]), 1) }
  return (s / 127) * b.band
}
/**
 * Bodies in one atlas and one storage buffer of brick maps. struct Bricks: lo and cell size; size of the map and its first entry; band, first brick, bricks in a row.
 * bricksAt(b, p): distance (m), limited to the band. An empty brick gives the band, but the surface can be one cell (b.lo.w) away: a march must step one cell there.
 */
export const brickWGSL = (group, atlas, sampler, maps) => /* wgsl */ `
struct Bricks{ lo:vec4f, size:vec4u, more:vec4f }
@group(${group}) @binding(${atlas}) var brickAtlas:texture_3d<f32>;
@group(${group}) @binding(${sampler}) var brickLinear:sampler;
@group(${group}) @binding(${maps}) var<storage,read> brickMap:array<u32>;
fn brickId(b:Bricks,c:vec3u)->u32{ let i=b.size.w+c.x+b.size.x*(c.y+b.size.y*c.z); return (brickMap[i>>1u]>>(16u*(i&1u)))&65535u; }
fn bricksAt(b:Bricks,p:vec3f)->f32{
 let g=(p-b.lo.xyz)/b.lo.w; let c=vec3u(clamp(floor(g/8.),vec3f(0.),vec3f(b.size.xyz)-1.)); let id=brickId(b,c);
 if(id<2u){return select(b.more.x,-b.more.x,id==1u);}
 let n=id-2u+u32(b.more.y); let r=u32(b.more.z); let o=vec3f(vec3u(n%r,(n/r)%r,n/(r*r)))*9.;
 return b.more.x*textureSampleLevel(brickAtlas,brickLinear,(o+.5+clamp(g-8.*vec3f(c),vec3f(0.),vec3f(8.)))/vec3f(textureDimensions(brickAtlas)),0.).x; }
fn bricksWay(b:Bricks,p:vec3f,e:f32)->vec3f{ let x=vec2f(e,0.);
 return vec3f(bricksAt(b,p+x.xyy)-bricksAt(b,p-x.xyy),bricksAt(b,p+x.yxy)-bricksAt(b,p-x.yxy),bricksAt(b,p+x.yyx)-bricksAt(b,p-x.yyx)); }
`
