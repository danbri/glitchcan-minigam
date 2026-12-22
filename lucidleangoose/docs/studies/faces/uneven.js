// Left and right of a face differ, and flesh is not smooth. This file moves the rest points of face.js by a few millimetres before the muscles act. No
// Three.js, no files. The seed comes from the shape of the person, so each person always gets the same face. See docs/people-body/skin.md.
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const random = seed => { let s = seed >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
/** A whole number that belongs to one person. */
export const seedOf = person => { let h = 2166136261; for (const v of [...person.at, ...person.move, ...person.eyes.flatMap(e => [e.r, e.gap])]) h = Math.imul(h ^ Math.round(v * 1e6), 16777619); return h >>> 0 }
// Largest shift in mm (choices, inside the 2 to 5 mm that Lum and others 2020 call moderate).
export const LIMIT = { chin: 3.4, nose: 2.4, bridge: 1.3, eye: 1.3, brow: 2.9, corner: 2.3, cheek: 2.6, jaw: 2.8, ear: 3, lid: .12, lump: .8, fold: 1.3 }

function noise3(seed) { const h = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ seed; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296 * 2 - 1 }, f = t => t * t * (3 - 2 * t), m = (a, b, t) => a + (b - a) * t
  return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = f(x - i), v = f(y - j), w = f(z - k), e = (a, b, c) => h(i + a, j + b, k + c); return m(m(m(e(0, 0, 0), e(1, 0, 0), u), m(e(0, 1, 0), e(1, 1, 0), u), v), m(m(e(0, 0, 1), e(1, 0, 1), u), m(e(0, 1, 1), e(1, 1, 1), u), v), w) } }

// The fold from the wing of the nose to the side of the mouth: a groove, and a soft ridge of cheek outside it. a, Y in cm from the middle of the eyes.
function fold(a, Y, deep) { const t = (-3.9 - Y) / 3.6; if (t < -.3 || t > 1.3) return 0; const d = a - (2.0 + 1.45 * t + .25 * Math.sin(3.1 * t)), w = smooth(-.3, .15, t) * smooth(1.3, .6, t); return deep * w * (-Math.exp(-((d / .28) ** 2)) + .75 * Math.exp(-(((d - .75) / .6) ** 2))) }

/** Returns { move(x, y, z, out): shift in metres at a point of the rest pose without lumps, lump(x, y, z): height in metres, eye: [left, right] shift, lid: [left, right] share of the opening }. */
export function uneven(person, amount = 1, age = .3) {
  const r = random(seedOf(person)), any = k => { const v = r() * 2 - 1; return amount * LIMIT[k] * Math.sign(v) * (.5 + .5 * Math.abs(v)) }, two = k => { const v = any(k); return [v * .5, -v * .5] } // never near zero: each person shows something
  const [L, R] = person.eyes, my = (L.at[1] + R.at[1]) / 2, mz = (L.at[2] + R.at[2]) / 2, s = person.size, mm = .001, half = Math.abs(L.at[2] - R.at[2]) / 2 / s, front = L.at[0]
  const chin = any('chin'), nose = any('nose'), bridge = any('bridge'), eye = two('eye'), brow = two('brow'), corner = two('corner'), cheek = two('cheek'), jaw = two('jaw'), ear = two('ear'), lid = two('lid'), crease = two('fold'), n = noise3(seedOf(person)), G = (a, b) => Math.exp(-a * a - b * b)
  return { eye: eye.map(v => v * mm), lid, move(x, y, z, out) {
    const X = -(z - mz) / s, Y = (y - my) / s, D = (x - front) / s, side = X > 0 ? 0 : 1, a = Math.abs(X), far = Math.hypot(a - half, Y), still = 1 - smooth(2.3, 3.9, far), mid = smooth(.0, .8, a), face = smooth(-7, -3, D) // cm from the middle of the eyes; half: middle of an eye. The skin round an eye moves as one piece with the eyeball
    let dx = chin * smooth(-2, -11, Y) * face + nose * G(X / 1.7, (Y + 3.6) / 1.7) * smooth(-.5, 1.5, D) - bridge * G(X / 1.1, (Y + .6) / 1.3) * smooth(-1.5, .5, D), dy = 0, df = 0
    dx *= 1 - still; dy += eye[side] * still + (brow[side] * G((a - 3.4) / 2.4, (Y - 2.7) / 1.3) * smooth(1.5, 2.7, far) + corner[side] * G((a - 2.7) / 1.4, (Y + 6.9) / 1.4) + ear[side] * smooth(-3.5, -6, D) * smooth(6.2, 7.6, a) * smooth(-9, -5, Y) * smooth(5, 2, Y)) * mid
    const out_ = (cheek[side] * G((a - 4.6) / 2.2, (Y + 4.2) / 2.4) + jaw[side] * G((a - 6) / 2.2, (Y + 7.6) / 2.6)) * mid * (1 - still) * face; dx += (side ? -1 : 1) * out_ * .75; df += out_ * .5
    out[0] = df * mm; out[1] = dy * mm; out[2] = -dx * mm; return out },
    lump(x, y, z) { const X = -(z - mz) / s, Y = (y - my) / s, D = (x - front) / s, a = Math.abs(X), clear = smooth(2.3, 3.6, Math.hypot((a - half) * .9, Y)) * Math.max(smooth(2.7, 3.7, a), smooth(1.1, 2.1, Math.abs(Y + 6.8))) * smooth(-9, -5, D) * smooth(9, 6.5, Y); const g = fold(a, Y, (LIMIT.fold * (.35 + .75 * age) * amount + crease[X > 0 ? 0 : 1] * .45) * mm) * smooth(-5, -2, D); if (!clear) return g
      const q = 1 / (s * 100); return g + LIMIT.lump * amount * mm * clear * (.75 + .7 * age) * (.75 * n(x * q * 34 + 5, y * q * 34, z * q * 34) + .6 * n(x * q * 62, y * q * 62, z * q * 62) + .42 * n(x * q * 128 + 9, y * q * 128, z * q * 128)) } }
}
