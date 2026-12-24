// Several expressions of the face at one time, in every task. An expression is a set of pulls of the face muscles (docs/studies/faces/expressions.js), so the sum is made
// in the muscles: a smile of the mouth with worried brows is one face. Two kinds: held ones, each with its own amount, and short ones that come and go by themselves.
// Record: docs/people-body/faces.md, "Expressions together".
import { STARTS } from '../../../docs/studies/faces/expressions.js'

export const NAMES = Object.keys(STARTS).filter((k) => k !== 'Rest' && k !== 'Relaxed')
/** A short expression, seconds: it comes, stays and goes. The times are choices inside the usual limit for such an expression, half a second. */
export const SHORT = Object.freeze({ come: 0.08, stay: 0.2, go: 0.2 })
/** Time in which a held amount follows a new one, s. */
const EASE = 0.18
const amount = (v) => Math.min(1, Math.max(0, +v || 0)), soft = (u) => u * u * (3 - 2 * u), sides = (v) => (Array.isArray(v) ? v : [v, v])
/** The strength of a short expression after t seconds, 0 to 1. */
export const shortAt = (t) => (t < 0 ? 0 : t < SHORT.come ? soft(t / SHORT.come) : t < SHORT.come + SHORT.stay ? 1 : soft(Math.max(0, 1 - (t - SHORT.come - SHORT.stay) / SHORT.go)))

/** Sets of pulls with amounts -> one set. A muscle that two sets pull gets more, but never more than its full pull. */
export function together(list) {
  const out = {}
  for (const [set, w] of list) if (w > 0) for (const [k, v] of Object.entries(set)) { const a = out[k] ?? [0, 0], b = sides(v); out[k] = [0, 1].map((i) => 1 - (1 - a[i]) * (1 - amount(b[i] * w))) }
  return out
}
/** 'smile.60_worried-brows.30' <-> { Smile: 0.6, 'Worried brows': 0.3 }, for a link. Unknown names are left out. */
const short = (name) => name.toLowerCase().replaceAll(' ', '-')
export const mixText = (held) => NAMES.filter((n) => held[n] > 0).map((n) => short(n) + '.' + Math.round(100 * held[n])).join('_')
export const readMix = (text) => Object.fromEntries((text ?? '').split('_').map((p) => { const [k, v] = p.split('.'); return [NAMES.find((n) => short(n) === k), amount(v / 100)] }).filter(([n, v]) => n && v > 0))

export function createMix() {
  let held = {}, flashes = []; const now = {}
  return {
    /** The amounts that a person set, by name. */
    get held() { return held },
    set(next) { held = Object.fromEntries(NAMES.filter((n) => amount(next?.[n]) > 0).map((n) => [n, amount(next[n])])) },
    /** One short expression, now, over all others. */
    flash(name, size = 1) { if (!NAMES.includes(name)) throw Error('No such expression: ' + name); flashes = flashes.filter((f) => f.name !== name); flashes.push({ name, size: amount(size), t: 0 }) },
    get busy() { return flashes.length > 0 || NAMES.some((n) => (now[n] ?? 0) > 0) },
    /** base: the pulls that the task asks for, and those of the resting face. Returns null when nothing is mixed: the face is then exactly the one of the task. */
    step(dt, base, resting) {
      for (const n of NAMES) { const to = held[n] ?? 0, a = now[n] ?? 0, next = a + (to - a) * (1 - Math.exp(-dt / EASE)); now[n] = Math.abs(next - to) < 0.002 ? to : next }
      const list = NAMES.map((n) => [STARTS[n], now[n]]); for (const f of flashes) { f.t += dt; list.push([STARTS[f.name], f.size * shortAt(f.t)]) }
      flashes = flashes.filter((f) => f.t < SHORT.come + SHORT.stay + SHORT.go)
      const most = Math.max(0, ...list.map((l) => l[1])); if (!most) return null
      // The resting face goes as the mixed ones come; the expression of a task stays under them.
      const own = base && Object.keys(base).length ? [base, 1] : [resting ?? {}, 1 - most]
      return together([own, ...list])
    },
  }
}
