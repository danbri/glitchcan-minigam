// Level of fricatives, affricates, stop bursts and aspiration against the neighbouring vowel, on a render: the fast JavaScript form of
// tools/obstruents.py (same windows, same release and voicing rules, 0-7.6 kHz band at 16 kHz). Used by tools/check.mjs and
// research/hiss-20261222. Why it matters: the geckopeach skill, "Hiss level and peaks".
//   levels(audio, fs, segments) -> [{p, level, asp?}]   segments: score.segments of the planner; level in dB re the vowel (middle 60 %)
const VOWEL = /^([AEIOU][A-Z])$/
const FRIC = new Set(['S', 'Z', 'SH', 'ZH', 'F', 'V', 'TH', 'DH', 'HH'])
const AFFR = new Set(['CH', 'JH'])
const STOP = new Set(['P', 'T', 'K', 'B', 'D', 'G'])
const SONOR = new Set(['L', 'R', 'W', 'Y', 'M', 'N', 'NG'])
const FS = 16000
const N = 96
const H = Float64Array.from({ length: 2 * N + 1 }, (_, i) => {
  const n = i - N
  const c = 7600 / 48000
  return (n ? Math.sin(2 * Math.PI * c * n) / (Math.PI * n) : 2 * c) * (0.42 + 0.5 * Math.cos((Math.PI * n) / N) + 0.08 * Math.cos((2 * Math.PI * n) / N))
})
export function to16k(a) {
  const y = new Float32Array(Math.floor(a.length / 3))
  for (let j = 0; j < y.length; j++) {
    let s = 0
    for (let k = Math.max(0, 3 * j - N), e = Math.min(a.length - 1, 3 * j + N); k <= e; k++) s += a[k] * H[k - 3 * j + N]
    y[j] = s
  }
  return y
}
// Butterworth low-pass, order 4 (two biquads), causal.
function low4(x, hz) {
  let y = x
  const w = Math.tan((Math.PI * hz) / FS)
  for (const q of [0.54119610, 1.30656296]) {
    const n = 1 / (1 + w / q + w * w)
    const b = w * w * n
    const a1 = 2 * (w * w - 1) * n
    const a2 = (1 - w / q + w * w) * n
    const o = new Float64Array(x.length)
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0
    for (let i = 0; i < x.length; i++) {
      const v = b * (y[i] + 2 * x1 + x2) - a1 * y1 - a2 * y2
      x2 = x1; x1 = y[i]; y2 = y1; y1 = v; o[i] = v
    }
    y = o
  }
  return y
}
export function levels(audio, fs, segs) {
  if (fs !== 48000) throw new Error('hiss-levels: 48 kHz only')
  const x = to16k(audio)
  const S = new Float64Array(x.length + 1)
  for (let i = 0; i < x.length; i++) S[i + 1] = S[i] + x[i] * x[i]
  const at = (t) => Math.max(0, Math.min(x.length, Math.trunc(t * FS)))
  const pw = (a, b) => (at(b) > at(a) ? (S[at(b)] - S[at(a)]) / (at(b) - at(a)) : 0) + 1e-14
  const dB = (v) => 10 * Math.log10(v)
  let l1, l4
  const out = []
  for (let i = 0; i < segs.length; i++) {
    const p = segs[i]
    if (!FRIC.has(p.p) && !AFFR.has(p.p) && !STOP.has(p.p)) continue
    const j = [i + 1, i - 1, i + 2, i - 2].find((k) => segs[k] && VOWEL.test(segs[k].p))
    if (j === undefined) continue
    const v = segs[j]
    const vd = v.t1 - v.t0
    const vdb = dB(pw(v.t0 + 0.2 * vd, v.t1 - 0.2 * vd))
    const dur = p.t1 - p.t0
    if (FRIC.has(p.p)) {
      let a = p.t0 + 0.2 * dur
      let b = p.t1 - 0.2 * dur
      if (b - a < 0.02) (a = (p.t0 + p.t1) / 2 - 0.01), (b = a + 0.02)
      out.push({ p: p.p, level: dB(pw(a, b)) - vdb })
    } else if (AFFR.has(p.p)) {
      let m = 0
      for (let u = p.t0; u < Math.max(p.t0 + 0.001, p.t1 - 0.03); u += 0.005) m = Math.max(m, pw(u, u + 0.03))
      out.push({ p: p.p, level: dB(m) - vdb })
    } else {
      const a = p.t0 + 0.25 * dur - 0.015
      const e = []
      for (let t = a; t < p.t1 + 0.05; t += 0.001) e.push(dB((S[Math.min(x.length, at(t) + 32)] - S[at(t)]) / 32 + 1e-14))
      const rise = []
      for (let k = 15; k < e.length; k++) rise.push(e[k] - Math.min(...e.slice(k - 15, k)))
      if (!rise.length) continue
      const lim = Math.max(10, 0.6 * Math.max(...rise))
      const rel = a + (15 + Math.max(0, rise.findIndex((r) => r >= lim))) * 0.001
      let onset = null
      const nx = segs[i + 1]
      if (nx && (VOWEL.test(nx.p) || SONOR.has(nx.p))) {
        l1 ||= low4(x, 1000)
        l4 ||= low4(x, 400)
        const n = 320
        let run = 0
        for (let t = rel; t < rel + 0.15 && onset === null; t += 0.0025) {
          const q = Math.trunc(t * FS)
          let ok = q + n <= x.length
          if (ok) {
            let mean = 0, xp = 0, lp = 0
            for (let k = 0; k < n; k++) (mean += l1[q + k]), (xp += x[q + k] ** 2), (lp += l4[q + k] ** 2)
            mean /= n
            ok = dB(xp / n + 1e-14) >= vdb - 25 && lp >= 0.1 * xp
            if (ok) {
              const s = new Float64Array(n)
              for (let k = 0; k < n; k++) s[k] = l1[q + k] - mean
              let best = 0
              for (let lag = 40; lag < 256 && best <= 0.6; lag++) {
                let c = 0, e1 = 0, e2 = 0
                for (let k = 0; k < n - lag; k++) (c += s[k] * s[k + lag]), (e1 += s[k] ** 2), (e2 += s[k + lag] ** 2)
                best = Math.max(best, c / Math.sqrt(e1 * e2 + 1e-20))
              }
              ok = best > 0.6
            }
          }
          run = ok ? run + 1 : 0
          if (run === 3) onset = t - 0.005 + 0.01
        }
      }
      const bw = Math.min(0.03, Math.max(0.01, onset === null ? 0.03 : onset - rel))
      const o = { p: p.p, level: dB(pw(rel, rel + bw)) - vdb }
      if (onset !== null && onset - rel > 0.025) o.asp = dB(pw(rel + 0.01, onset)) - vdb
      out.push(o)
    }
  }
  return out
}
export const median = (v) => {
  const s = [...v].sort((a, b) => a - b)
  const n = s.length
  return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN
}
