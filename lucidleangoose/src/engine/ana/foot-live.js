// The front of Ana's foot from an edited list of toes: only the bricks that a changed toe can reach are calculated again. No GPU and no DOM.
// The same rules as scripts/sdf-body/feet.mjs, so that the present list gives the stored bricks. Record: docs/people-body/feet.md, "Live foot".
import { JOIN, SEAM, footForm, onFloor, soft, toe } from '../characters/foot-form.js'
import { FIRST as TOES } from './foot-doc.js'

const SIDE = 8, S = SIDE + 1, W = S + 2, HALF = 8 // HALF: from the middle of a brick to its farthest sample and one more, mm
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** Distances of the foot with one list of toes at the samples of the bricks and one row round them, each calculated when it is first needed. ground: the foot without toes, shared by all lists. */
function field(lo, m, ground) {
  const N = m[0] * m[1] * m[2], { form, foot } = ground, one = TOES.map(() => new Float32Array(N).fill(NaN)), forms = TOES.map(toe), whole = new Float32Array(N), when = new Int32Array(N), p = [0, 0, 0]; let turn = 1, old = null, oldForm = null
  const at = (o, i, j, k) => { p[0] = lo[0] + i - 1; p[1] = lo[1] + j - 1; p[2] = lo[2] + k - 1; const f = foot[o]; return f === f ? f : (foot[o] = form.foot(p)) }
  return {
    forms,
    /** Another toe. The numbers of the one before stay until the next call, for changed(). */
    put(i, t) { const spare = old ?? new Float32Array(N); spare.fill(NaN); old = one[i]; oldForm = forms[i]; one[i] = spare; forms[i] = toe(t, i); turn++ },
    /** Whether the last new toe changes the distance somewhere in this brick, seen at every second sample. */
    changed(q, b, near) {
      for (let k = 1; k < W; k += 2) for (let j = 1; j < W; j += 2) for (let i = 1; i < W; i += 2) {
        const x = b[0] * SIDE + i, y = b[1] * SIDE + j, z = b[2] * SIDE + k, o = x + m[0] * (y + m[1] * z), f = at(o, x, y, z); let v = one[q][o], w = old[o]
        if (v !== v) v = one[q][o] = forms[q].at(p); if (w !== w) w = old[o] = oldForm.at(p)
        if (Math.abs(v - w) > 1e-4 && Math.min(f, v, w) < near && Math.min(v, w) < f + JOIN[q]) return true
      }
      return false
    },
    /** The distances of a brick and one row round it. */
    block(b, out) {
      for (let k = 0; k < W; k++) for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
        const x = b[0] * SIDE + i, y = b[1] * SIDE + j, z = b[2] * SIDE + k, o = x + m[0] * (y + m[1] * z)
        if (when[o] !== turn) {
          const f = at(o, x, y, z); let d = f
          if (p[0] > 88) for (let t = 0; t < forms.length; t++) { let v = one[t][o]; if (v !== v) v = one[t][o] = forms[t].at(p); d = Math.min(d, soft(f, v, JOIN[t])) }
          whole[o] = onFloor(d, p[1]); when[o] = turn
        }
        out[i + W * (j + W * k)] = whole[o]
      }
    },
  }
}

/** leg: the parts of the leg of skinShapes(). stored: the body of ana-feet.bin (readHeadSdf). deep: how far under the skin the bricks go, mm (SKIN of suit-body.js). */
export function createFootLive(leg, stored, deep = 2) {
  const lo = stored.lo.map((v) => Math.round(1000 * v)), band = 1000 * stored.band, size = [...stored.size], m = size.map((v) => v * SIDE + 3), cells = size[0] * size[1] * size[2]
  const form = footForm(leg), ground = { form, foot: new Float32Array(m[0] * m[1] * m[2]).fill(NaN) }, now = field(lo, m, ground), map = Uint16Array.from(stored.map), kept = stored.kept.slice(), free = [], block = new Float32Array(W ** 3)
  let toes = structuredClone(TOES), was = null
  const place = (c) => [c % size[0], Math.floor(c / size[0]) % size[1], Math.floor(c / size[0] / size[1])]
  /** True distances of one brick, mm: the value through the length of the slope. */
  const brick = (from, b, out) => {
    from.block(b, block)
    for (let k = 0; k < S; k++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const o = i + 1 + W * (j + 1 + W * (k + 1)), x = block[o + 1] - block[o - 1], y = block[o + W] - block[o - W], z = block[o + W * W] - block[o - W * W]; out[i + S * (j + S * k)] = block[o] / Math.max(Math.sqrt(x * x + y * y + z * z) / 2, 0.6) }
  }
  const value = new Float32Array(S ** 3), first = new Float32Array(S ** 3)
  function make(c) {
    const b = place(c), x0 = lo[0] + b[0] * SIDE; brick(now, b, value)
    // At the seam the stored numbers go over into the stored skin: there only the change against the first list counts.
    if (x0 < SEAM + 10) { brick((was ??= field(lo, m, ground)), b, first); const id = stored.map[c], v = id > 1 ? stored.kept[id - 2] : null
      for (let o = 0; o < value.length; o++) { const x = x0 + (o % S); if (x >= SEAM + 10) continue; const s = smooth(SEAM + 1, SEAM + 10, x), held = v ? (v[o] / 127) * band : id ? -band : band; value[o] = Math.abs(value[o] - first[o]) < 1e-4 || Math.abs(held) < band * 0.99 ? held + s * (value[o] - first[o]) : (1 - s) * held + s * value[o] } }
    const out = new Int8Array(S ** 3); let low = 99, high = -99
    for (let o = 0; o < value.length; o++) { const v = value[o]; if (v < low) low = v; if (v > high) high = v; out[o] = Math.round((127 * Math.max(-band, Math.min(band, v))) / band) }
    return low < 1 && high > -(deep + 1) ? out : low > 0 ? 0 : 1
  }
  // The middle of each brick with the distance to the foot without toes. Left out: bricks behind the toes, and bricks deep inside the foot.
  const mid = Array.from({ length: cells }, (_, c) => { const p = place(c).map((v, k) => lo[k] + v * SIDE + SIDE / 2), f = p[0] + HALF <= 88 ? -99 : form.foot(p); return f > -(band + HALF) ? [p, f] : null })
  /** The bricks that the last new toe i changes. a, b: the toe before and now. */
  function reach(i, a, b) {
    const k = JOIN[i], near = band + k / 4, list = []
    for (let c = 0; c < cells; c++) {
      if (!mid[c]) continue
      const [p, f] = mid[c], v = Math.min(a.at(p), b.at(p)) // farther than this both lists give the band, or the toe does not bend the foot
      if (Math.min(f, v) < near + HALF && v < f + k + 2 * HALF && now.changed(i, place(c), near + 2)) list.push(c)
    }
    return list
  }
  return {
    size, map, kept, make, get toes() { return toes },
    /** Calculates the places near the toes before the first edit, one brick for each step. */
    *warm() { for (let c = 0; c < cells; c++) if (mid[c]) { now.block(place(c), block); yield c } },
    /** next: a whole list of toes. -> { bricks: [[number, samples]], map: whether the map changed, toes: numbers of the changed toes }. */
    set(next) {
      const todo = new Set(), changed = [], home = same(next, TOES)
      next.forEach((t, i) => { if (same(t, toes[i])) return; const old = now.forms[i]; now.put(i, t); for (const c of reach(i, old, now.forms[i])) todo.add(c); changed.push(i) })
      if (home) for (let c = 0; c < cells; c++) todo.add(c) // the first list: the stored file, to the last bit
      const bricks = []; let other = false
      for (const c of todo) {
        const id = map[c], from = stored.map[c], made = home ? (from > 1 ? stored.kept[from - 2] : from) : make(c)
        if (typeof made === 'number') { if (id !== made) { if (id > 1) free.push(id - 2); map[c] = made; other = true } continue }
        let n = id - 2; if (id < 2) { n = free.length ? free.pop() : kept.length; map[c] = n + 2; other = true } else if (kept[n] === made || kept[n].every((v, o) => v === made[o])) continue
        kept[n] = made; bricks.push([n, made])
      }
      toes = structuredClone(next); return { bricks, map: other, reached: todo.size, toes: changed }
    },
  }
}
