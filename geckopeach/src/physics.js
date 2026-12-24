// Physical realism of the network voice: sizes that a person sets by ear. At its `off` value a switch changes no sample.
//   physics = { breath: 1, folds: 1.5, ... }   to NetVoice.score(text, { physics }), or NetVoice.physics for all texts; offline: join/say.mjs breath=1 ...
// This file has the table and the parts that belong to the times, the pitch and the pulses; control-voice.js has the parts that make sound.
// 1 (for melody, contrast and clarity: 1 = as today) is about the size in real people. Record: research/physics-20261224/README.md
export const PHYSICS = {
  breath: { off: 0, min: 0, max: 3, name: 'Breath', what: 'a breath in before a phrase and a soft breath out at the end' },
  folds: { off: 0, min: -1, max: 3, name: 'Living folds', what: 'irregular strength and period of the pulses, a creak at the ends, breath noise in soft vowels; under 0: more regular than today' },
  effort: { off: 0, min: 0, max: 3, name: 'Effort', what: 'loudness, brightness and pitch move together: strong at the start and on stressed syllables, weak at the end' },
  melody: { off: 1, min: 0.5, max: 1.8, name: 'Melody', what: 'size of the pitch movement; the ends of the phrases stay' },
  contrast: { off: 1, min: 0.5, max: 1.8, name: 'Rhythm', what: 'contrast of long and short syllables; the length of the phrase stays' },
  body: { off: 0, min: 0, max: 3, name: 'Body', what: 'sound through neck and chest, windpipe under the open folds, dips of the nose sinuses' },
  clarity: { off: 1, min: 0.3, max: 2, name: 'Clarity', what: 'reach of the mouth movements: under 1 lazier, over 1 clearer' },
}
// All values, inside their ranges; null if all are off.
export function physicsOf(p) {
  if (!p) return null
  const o = {}
  let on = false
  for (const [k, q] of Object.entries(PHYSICS)) {
    const v = p[k] == null || !Number.isFinite(+p[k]) ? q.off : Math.min(q.max, Math.max(q.min, +p[k]))
    o[k] = v
    if (v !== q.off) on = true
  }
  return on ? o : null
}

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
export const lineAt = ({ t: T, v }, t) => {
  const n = T.length
  if (!n) return 0
  if (t <= T[0]) return v[0]
  if (t >= T[n - 1]) return v[n - 1]
  let a = 0
  let b = n - 1
  while (b - a > 1) {
    const m = (a + b) >> 1
    if (T[m] <= t) a = m
    else b = m
  }
  return v[a] + ((v[b] - v[a]) * (t - T[a])) / Math.max(1e-6, T[b] - T[a])
}

// Lengths of the phones -> longer long and shorter short syllables (c > 1). syl: { ph: [phones], pp: [first, last syllable of the phrase] }, isVowel(phone index).
// A vowel takes all of the change, a consonant half (in ln). The last syllable of a phrase takes half. The phrase keeps its length.
export function contrastLengths(len, syl, isVowel, c) {
  const L = syl.map((s) => Math.log(s.ph.reduce((a, j) => a + len[j], 0)))
  const o = len.slice()
  syl.forEach((s, i) => {
    const [a, b] = s.pp
    const near = L.slice(Math.max(a, i - 4), Math.min(b, i + 4) + 1)
    const d = Math.max(-0.7, Math.min(0.7, (c - 1) * (L[i] - mean(near)))) * (i === b ? 0.5 : 1)
    for (const j of s.ph) o[j] = Math.max(Math.min(len[j], 0.025), len[j] * Math.exp(isVowel(j) ? 1.3 * d : 0.65 * d))
  })
  for (let i = 0; i < syl.length; i = syl[i].pp[1] + 1) {
    const all = syl.slice(i, syl[i].pp[1] + 1).flatMap((s) => s.ph)
    const f = all.reduce((a, j) => a + len[j], 0) / all.reduce((a, j) => a + o[j], 0)
    for (const j of all) o[j] *= f
  }
  return o
}

// Pitch knots [t, semitones] of the phrases [[first, last knot]] -> movement round the straight line of each phrase times g. The last 0.3 s go back to today's values.
export function melodyKnots(knots, phrases, g) {
  for (const [a, b] of phrases) {
    const K = knots.slice(a, b + 1)
    const mt = mean(K.map((k) => k[0]))
    const mv = mean(K.map((k) => k[1]))
    const slope = K.length < 9 ? 0 : K.reduce((s, k) => s + (k[0] - mt) * (k[1] - mv), 0) / Math.max(1e-6, K.reduce((s, k) => s + (k[0] - mt) ** 2, 0))
    const end = K[K.length - 1][0]
    for (const k of K) {
      const line = mv + slope * (k[0] - mt)
      k[1] = line + (k[1] - line) * (1 + (g - 1) * Math.min(1, (end - k[0]) / 0.3))
    }
  }
}

// Effort of each syllable in dB round 0, at size 1. level: how loud the text model wants each vowel (units of 4 dB); it already sounds, this makes its range that of the man.
export function effortLine(syl, words, phones, level, size) {
  const at = level ? (t) => lineAt(level, t) : () => 0
  const T = []
  const V = []
  const P = [] // power of the syllable today
  syl.forEach((s) => {
    const p = phones[s.v >= 0 ? s.v : s.ph[0]]
    const mid = (p.t0 + p.t1) / 2
    const [a, b] = s.pp
    const from = phones[syl[a].ph[0]].t0
    const lastOnes = syl[b].ph
    const u = (mid - from) / Math.max(0.05, phones[lastOnes[lastOnes.length - 1]].t1 - from)
    const stress = s.acc ? 1.4 : s.stress === 1 && !words[s.w].func ? 0.8 : -1.4
    T.push(mid)
    P.push(10 ** (0.2 * at(mid)) * (p.t1 - p.t0))
    V.push(1.5 * at(mid) + stress + 0.6 * (0.5 - u) * Math.min(1, (b - a) / 4))
  })
  // Round the level that keeps the power of the sentence.
  const m = 10 * Math.log10(V.reduce((a, v, i) => a + P[i] * 10 ** ((size * v) / 10), 0) / P.reduce((a, b) => a + b, 0))
  return { t: T, v: V.map((v) => Math.max(-18, Math.min(5, size * v - m))) }
}

// The breaths of one sentence. gaps: [[end of a phone, start of the next one, syllables before since the last breath, syllables after]].
export const INHALE = { before: 0.07, after: 0.05, out: 0.26, least: 5, most: 0.38 }
export const breathLength = (syllables, rate) => Math.min(INHALE.most, 0.2 + 0.009 * syllables) * Math.sqrt(rate)

// Closure instants with the irregularity of living folds, size s. runs: voiced parts [t0, t1]; ends: [{ t: end of a phrase, size }] where the voice may creak.
// Returns the new instants and for each one its ln strength. A longer period is weaker.
export function livingPulses(pulses, ends, s, rand) {
  const N = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand())
  const waves = (n, lo, hi, sd) => Array.from({ length: n }, (_, i) => [2 * Math.PI * lo * (hi / lo) ** ((i + rand()) / n), 2 * Math.PI * rand(), sd * Math.sqrt(2 / n)])
  const sum = (W, t) => W.reduce((a, [w, p, g]) => a + g * Math.sin(w * t + p), 0)
  const drift = waves(3, 0.25, 1.5, 0.01)
  const flutter = waves(5, 2, 10, 0.012)
  const o = [pulses[0]]
  const amp = [0]
  const last = pulses[pulses.length - 1]
  for (let k = 0, i = 0, t = pulses[0]; t < last; i++) {
    while (k < pulses.length - 2 && pulses[k + 1] <= t) k++
    const T = pulses[k + 1] - pulses[k]
    let c = 0
    for (const e of ends) if (t < e.t + 0.03 && t > e.t - 0.24) c = e.size * Math.min(1, (t - e.t + 0.24) / 0.14)
    const a = N()
    const f = sum(flutter, t)
    const e = s * (sum(drift, t) + f + 0.004 * (1 + 3 * c) * a + 0.2 * c + (i % 2 ? 0.05 : -0.05) * c)
    t += T * Math.exp(Math.max(-0.2, Math.min(0.6, e)))
    o.push(t)
    amp.push(Math.max(-1.6, Math.min(0.5, s * (0.055 * (0.87 * N() - 0.5 * a) - 6 * f + (i % 2 ? -0.2 : 0.1) * c - 0.12 * c))))
  }
  return { pulses: o, amp }
}
