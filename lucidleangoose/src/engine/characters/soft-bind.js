// Points of a surface (skin, underwear, clothes) that go with the swing of the tissue volume (tissue/src/swing.rs): each one takes it from the nearest points of the skin of the volume. No renderer.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const REACH = 0.08 // m: a point further away from the skin than this does not swing

/** The skin of a volume file (readHeadSdf): the numbers of its nodes, their places (m, rest), and the part of the body of each one: 0 trunk, 1 and 2 arms, 3 and 4 legs. */
export function skinOf({ a, volume }) {
  const node = Uint32Array.from(new Set(a.skin)), at = new Float32Array(3 * node.length), part = new Uint8Array(node.length)
  const of = volume.bones.map((b) => (/^(humerus|ulna|radius)/.test(b) ? 1 : /^(femur|patella|shin|foot)/.test(b) ? 3 : 0) && (/^(humerus|ulna|radius)/.test(b) ? 1 : 3) + +b.endsWith('/1'))
  node.forEach((i, j) => { at.set(a.node.subarray(3 * i, 3 * i + 3), 3 * j); const s = [0, 0, 0, 0, 0]; for (let k = 0; k < 4; k++) s[of[a.bone[4 * i + k]]] += a.share[4 * i + k]; part[j] = s.indexOf(Math.max(...s)) })
  return { node, at, part }
}
/** (point, arm) => { node: 4 numbers of the skin list, share: 4 of 255 }: at(i) gives [x, y, z] in m at rest, part(i) the part of the body or -1 when it is not known, fade(x, y, z, part) how much of the swing it takes. */
export function softBind({ at, part }) {
  const cells = new Map(), key = (x, y, z) => ((Math.floor(x / REACH) + 64) * 128 + Math.floor(y / REACH) + 64) * 128 + Math.floor(z / REACH) + 64
  for (let j = 0; j < part.length; j++) { const k = key(at[3 * j], at[3 * j + 1], at[3 * j + 2]), l = cells.get(k); l ? l.push(j) : cells.set(k, [j]) }
  const best = [0, 0, 0, 0], far = [0, 0, 0, 0]
  return (x, y, z, own, amount, node, share, o) => {
    node.fill(0, o, o + 4); share.fill(0, o, o + 4); if (!(amount > 0)) return
    far.fill(REACH)
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of cells.get(key(x + a * REACH, y + b * REACH, z + c * REACH)) ?? []) {
      let d = Math.hypot(at[3 * j] - x, at[3 * j + 1] - y, at[3 * j + 2] - z); if (own >= 0 && own !== part[j]) d *= own && part[j] ? 3 : 1.6 // the other thigh or an arm that hangs beside the hip is near, but it does not carry this point
      if (d >= far[3]) continue; let k = 3; while (k && far[k - 1] > d) { far[k] = far[k - 1]; best[k] = best[k - 1]; k-- } far[k] = d; best[k] = j
    }
    const w = far.map((d) => (1 - d / REACH) ** 2 / (d * d + 1e-4)), all = w[0] + w[1] + w[2] + w[3]; if (!(all > 0)) return
    const s = amount * (1 - smooth(0.6 * REACH, REACH, far[0])); for (let k = 0; k < 4; k++) if (w[k] > 0) { node[o + k] = best[k]; share[o + k] = Math.round((255 * s * w[k]) / all) }
  }
}
