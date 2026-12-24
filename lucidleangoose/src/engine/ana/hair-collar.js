/** The points of the present shirt that her hair can lie on, for overCloth() of docs/studies/faces/hair-made.js: 1.33 to 1.56 m high, without the lining of the collar, which looks to the neck. part: the number of the shirt (docs/studies/rummage/parts.js). */
export function collarOf({ n, pos, nor, part }, shirt = 2) {
  const p = [], q = []; for (let i = 0; i < n; i++) { const [x, y, z] = pos.subarray(3 * i, 3 * i + 3); if (part[i] !== shirt || y < 1.33 || y > 1.56) continue
    const r = Math.hypot(x + 0.01, z) || 1, out = (nor[3 * i] * (x + 0.01) + nor[3 * i + 2] * z) / r; if (r < 0.11 && y > 1.4 && out < -0.2) continue // the axis of the neck: x = -10 mm
    p.push(x, y, z); q.push(...nor.subarray(3 * i, 3 * i + 3)) }
  return { pos: Float32Array.from(p), nor: Float32Array.from(q) }
}
