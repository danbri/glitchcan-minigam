// Timing and pitch from text, learned from one man (CMU ARCTIC bdl). Plain JavaScript, no library. The network voice uses it (net-timing.js).
// Record, method and numbers: docs/geckopeach-prosody4-20261223.md. Training: research/natural-20261222/pros/.
//
//   const P = new Prosody(JSON.parse(text of data/prosody-man.json))
//   P.say(words)  ->  { phones: [{ p, t0, t1 }], pulses: [closure instants, s], dur, breaks, f0: [[t, Hz], ...] }
//   words: [{ t: text, func: 0 | 1, end: '' | ',' | '.' | '?' | '!', phones: [[phone, stress | -1], ...] }]   (wordsOf(textToPhrases(text)))
//
// Three small networks give the usual times and pitch: a pause after a word, the length of a phone, four pitch values
// for a syllable. An average is flat, so the part that the text does not explain comes from the bank: for each phrase a real
// phrase of the same man with the same stress pattern is found, and its own deviations (length and pitch together) are added.
import { contrastLengths, melodyKnots, effortLine, breathLength, livingPulses, lineAt, INHALE } from './physics.js'
export const wordsOf = (phrases) => phrases.flatMap((p) => p.words.map((w, i) => ({ t: w.text, func: +!!w.func, end: i === p.words.length - 1 ? p.end : '', phones: w.phones.map((q) => [q.p, q.stress ?? -1]) })))

const set = (s) => new Set(s.split(' '))
export const VOWELS = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split(' ')
export const CONSONANTS = 'B CH D DH DX F G HH JH K L M N NG P R S SH T TH V W Y Z ZH'.split(' ')
const PHONES = [...VOWELS, ...CONSONANTS]
const VOW = new Set(VOWELS)
const GROUPS = ['AA AE AO AW AY EY IY OW OY UW ER', 'AW AY EY OW OY', 'AA AE AO AW AY', 'IY IH UW UH', 'P B T D K G DX', 'F V TH DH S Z SH ZH HH', 'CH JH', 'M N NG', 'W Y L R', 'B D G DX V DH Z ZH JH M N NG L R W Y', 'S Z SH ZH CH JH', 'P T K', 'T D S Z N L DX'].map(set)
const SON = set('M N NG L R')
export const VOICED = new Set([...VOWELS, ...'B D G DX V DH Z ZH JH M N NG L R W Y'.split(' ')])
const ONSETS = set('P L,P R,P Y,B L,B R,B Y,T R,T W,D R,D W,K L,K R,K W,K Y,G L,G R,G W,F L,F R,F Y,V Y,TH R,TH W,SH R,S L,S W,S P,S T,S K,S M,S N,S P L,S P R,S T R,S K R,S K W,S K Y,M Y,N Y,HH Y,HH W,S F,D Y,T Y'.replace(/ /g, '_').replace(/,/g, ' '))
const CLASS = [
  'the a an this that these those my your his her its our their no every some any each all another',
  'of in on at to for with from by into over under through about after before between upon against without toward towards along across behind beyond among down up out off',
  'i you he she it we they me him us them himself herself itself myself themselves one there',
  'is was are were be been being am have has had do does did will would can could shall should may might must',
  'and or but nor', 'if when that as than because while though where which who what how until since so', 'not never no nothing',
].map(set)
const NCLASS = CLASS.length + 5
function wordClass(w) {
  const t = w.t.toLowerCase(), o = new Array(NCLASS).fill(0)
  CLASS.forEach((c, i) => { if (c.has(t)) o[i] = 1 })
  if (/n't$/.test(t)) o[6] = 1
  if (/'(s|re|m|ll|ve|d)$/.test(t)) o[7] = 1
  const c = !w.func
  o[8] = +(c && /ly$/.test(t)); o[9] = +(c && /ing$/.test(t)); o[10] = +(c && /ed$/.test(t)); o[11] = +c
  return o
}

// words + breaks (breaks[i] = 1: a pause after word i) -> phones, syllables, and the places of all
export function analyse(words, breaks) {
  const syl = [], ph = [], N = words.length
  words.forEach((w, wi) => {
    const p = w.phones, vs = []
    p.forEach((q, i) => { if (VOW.has(q[0])) vs.push(i) })
    const start = [0]
    for (let k = 1; k < vs.length; k++) { // the longest legal onset
      let a = vs[k]
      while (a - 1 > vs[k - 1] && (a === vs[k] ? p[a - 1][0] !== 'NG' : ONSETS.has(p.slice(a - 1, vs[k]).map((q) => q[0]).join('_')))) a--
      start.push(a)
    }
    const S = Math.max(1, vs.length)
    for (let k = 0; k < S; k++) {
      const a = start[k], b = k + 1 < S ? start[k + 1] : p.length, v = vs[k] ?? -1, s = { w: wi, k, S, ph: [], v: -1, stress: v >= 0 ? Math.max(0, p[v][1]) : 0 }
      for (let i = a; i < b; i++) { if (i === v) s.v = ph.length; s.ph.push(ph.length); ph.push({ p: p[i][0], s: syl.length, role: v < 0 || i < v ? 0 : i === v ? 1 : 2, i: i - a, w: wi }) }
      syl.push(s)
    }
  })
  // phrases: between two pauses (pp) and between two marks of the text (tp)
  const isEnd = (i) => i === N - 1
  const spans = (cut) => { const o = []; let a = 0; for (let i = 0; i < syl.length; i++) if (i === syl.length - 1 || (syl[i + 1].w !== syl[i].w && cut(syl[i].w))) { for (let j = a; j <= i; j++) o.push([a, i]); a = i + 1 } return o }
  const pp = spans((w) => breaks[w] || isEnd(w)), tp = spans((w) => words[w].end || isEnd(w))
  syl.forEach((s, i) => { s.pp = pp[i]; s.tp = tp[i]; s.acc = +(s.stress === 1 && !words[s.w].func); s.brk = +(s.k === s.S - 1 && !!(breaks[s.w] || isEnd(s.w))) })
  return { words, breaks, syl, ph, wc: words.map(wordClass) }
}

const cap = (v, m) => Math.min(v, m) / m
function sylFeatures(A, i) {
  const { syl, words, wc, ph } = A, n = syl.length, s = syl[i], o = []
  for (let d = -2; d <= 2; d++) {
    const q = syl[i + d]
    if (!q) { o.push(1, 0, 0, 0, 0, 0, 0); continue }
    const v = q.v >= 0 ? ph[q.v].p : 'AH'
    o.push(0, +(q.stress === 1), +(q.stress === 2), q.acc, words[q.w].func, q.brk, +(v === 'AH' && !q.stress))
  }
  const [a, b] = s.pp, [c, d] = s.tp, cnt = (x, y) => { let k = 0; for (let j = x; j <= y; j++) k += syl[j].acc; return k }
  const before = cnt(a, i - 1), after = cnt(i + 1, b), e = words[syl[d].w].end || '.', fin = words[words.length - 1].end || '.'
  o.push(cap(i - a, 4), cap(i - a, 12), cap(b - i, 4), cap(b - i, 12), cap(i, 4), cap(i, 16), cap(n - 1 - i, 4), cap(n - 1 - i, 16), cap(i - c, 8), cap(d - i, 8), +(b === n - 1), +(a === 0), +(i === b), +(i === a))
  o.push(cap(before, 1), cap(before, 4), cap(after, 1), cap(after, 4), (i - a) / Math.max(1, b - a), i / Math.max(1, n - 1), cap(b - a, 16), cap(n, 24))
  o.push(+(s.k === 0), +(s.k === s.S - 1), cap(s.S - 1, 3), +(e === ','), +(e === '?'), +(fin === '?'), +(fin === '!'), +(/^(who|what|where|when|why|how)$/i.test(words[0].t)))
  o.push(...wc[s.w], ...(wc[s.w + 1] || new Array(NCLASS).fill(0)))
  return o
}
const phoneOne = (p) => { const o = new Array(PHONES.length).fill(0); if (p) o[PHONES.indexOf(p)] = 1; return o }
const phoneGroups = (p) => [+!p, ...GROUPS.map((g) => +g.has(p))]

export function phoneFeatures(A) {
  const { ph, syl, breaks, words } = A, S = syl.map((_, i) => sylFeatures(A, i))
  return ph.map((q, i) => {
    const s = syl[q.s], gap = (a, b) => ph[a] && ph[b] && ph[a].w !== ph[b].w && breaks[ph[a].w] // a pause between the two phones
    const l = gap(i - 1, i) ? '' : ph[i - 1]?.p, r = gap(i, i + 1) ? '' : ph[i + 1]?.p
    const l2 = l ? ph[i - 2]?.p : '', r2 = r ? ph[i + 2]?.p : ''
    const coda = s.ph.filter((j) => ph[j].role === 2).length, ons = s.ph.filter((j) => ph[j].role === 0).length
    return [...phoneOne(q.p), ...phoneOne(l), ...phoneOne(r), ...phoneGroups(l2), ...phoneGroups(r2), +(q.role === 0), +(q.role === 1), +(q.role === 2), cap(coda, 3), cap(ons, 3), cap(s.ph.length - 1 - q.i, 3), cap(q.i, 3), +(l === q.p), +(r === q.p), ...S[q.s]]
  })
}
// for the pitch: the syllable, what it is made of, and the lengths (ln of the length over 0.18 s) of itself and its neighbours
export function pitchFeatures(A, sylDur) {
  const { syl, ph } = A, L = (i) => (i < 0 || i >= syl.length ? 0 : Math.log(Math.max(0.03, sylDur[i]) / 0.18))
  return syl.map((s, i) => {
    const on = s.ph.filter((j) => ph[j].role === 0).map((j) => ph[j].p), co = s.ph.filter((j) => ph[j].role === 2).map((j) => ph[j].p)
    return [...phoneGroups(on[on.length - 1] || ''), ...phoneGroups(s.v >= 0 ? ph[s.v].p : ''), ...phoneGroups(co[0] || ''), L(i), L(i - 1), L(i + 1), ...sylFeatures(A, i)]
  })
}
// For the level of a syllable: what pitchFeatures has, the vowel itself, and the pitch of this syllable and its neighbours (Y: four values for each syllable,
// units of 3 semitones, any zero; here round the mean of the sentence). So a longer or higher syllable of the same text also gets its own level.
export function levelFeatures(A, sylDur, Y) {
  const { syl, ph } = A, m = Y.map((y) => (y[0] + y[1] + y[2] + y[3]) / 4), mid = m.reduce((a, b) => a + b, 0) / m.length
  return pitchFeatures(A, sylDur).map((x, i) => [...x, ...VOWELS.map((v) => +(syl[i].v >= 0 && ph[syl[i].v].p === v)), ...Y[i].map((v) => v - mid), i ? m[i - 1] - mid : 0, i < m.length - 1 ? m[i + 1] - mid : 0])
}
// What must agree between a consonant of the text and a real one: six values of 0 to 3 in one number.
export function dipContext(A, phones) {
  const { ph, syl } = A, v = (i) => +(!!ph[i] && VOICED.has(ph[i].p)), len = (i) => { const d = phones[i].t1 - phones[i].t0; return d < 0.045 ? 0 : d < 0.07 ? 1 : d < 0.1 ? 2 : 3 }
  return ph.map((p, i) => (p.role === 0 ? 2 : 0) + 4 * (syl[p.s].stress === 1 ? 1 : 0) + 16 * 2 * v(i - 1) + 64 * 2 * v(i + 1) + 256 * len(i) + 1024 * (syl[p.s].brk ? 1 : 0))
}
// The place of a syllable, nothing else: how far from the end and from the start of its phrase, and where in the sentence. The usual melody of a place is a line through these (q.base).
export function placeFeatures(A) {
  const n = A.syl.length
  return A.syl.map((s, i) => {
    const [a, b] = s.pp, o = new Array(18).fill(0)
    o[Math.min(4, b - i) + (b === n - 1 ? 0 : 5)] = 1
    o[10 + Math.min(2, i - a) + (a === 0 ? 0 : 3)] = 1
    o[16] = (i - a) / Math.max(1, b - a); o[17] = i / Math.max(1, n - 1)
    return o
  })
}
export function pauseFeatures(words) {
  const N = words.length, wc = words.map(wordClass), ns = words.map((w) => Math.max(1, w.phones.filter((q) => VOW.has(q[0])).length)), o = [], z = new Array(NCLASS).fill(0)
  const tot = ns.reduce((a, b) => a + b, 0)
  let from = 0, all = 0
  for (let i = 0; i < N - 1; i++) {
    from += ns[i]; all += ns[i]
    let to = 0, j = i + 1
    for (; j < N; j++) { to += ns[j]; if (words[j].end) break }
    const e = words[i].end, l = words[i].phones[words[i].phones.length - 1][0], r = words[i + 1].phones[0][0]
    o.push([+!!e, +(e === ','), +(!!e && e !== ','), cap(from, 4), cap(from, 12), cap(to, 4), cap(to, 12), cap(all, 16), cap(tot - all, 16), cap(tot, 24), cap(ns[i], 4), cap(ns[i + 1], 4), ...wc[i], ...wc[i + 1], ...(wc[i + 2] || z), ...phoneGroups(l).slice(1), ...phoneGroups(r).slice(1)])
    if (e) from = 0
  }
  return o
}

// ---------- small numeric parts ----------
const b64 = (s) => { const b = atob(s), a = new Int8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return a }
// a matrix [n rows, m columns] as one signed byte for each value, one scale for each column
function mat(q) { const d = b64(q.d), w = new Float64Array(d.length); for (let i = 0; i < d.length; i++) w[i] = d[i] * q.s[i % q.m]; return { n: q.n, m: q.m, w } }
function mul(x, M, o) { for (let i = 0; i < M.n; i++) { const v = x[i]; if (v) for (let j = 0, k = i * M.m; j < M.m; j++, k++) o[j] += v * M.w[k] } return o }
export class Net {
  constructor(q) { this.w = q.map((w) => ({ a: mat(w.a), b: mat(w.b), o: mat(w.o), l: mat(w.l), ab: w.ab, bb: w.bb, ob: w.ob })) }
  run(x) {
    const y = new Float64Array(this.w[0].ob.length)
    for (const w of this.w) {
      const h = mul(x, w.a, Float64Array.from(w.ab)).map(Math.tanh), g = mul(h, w.b, Float64Array.from(w.bb)).map(Math.tanh)
      for (let i = 0; i < h.length; i++) h[i] += g[i]
      const o = mul(x, w.l, mul(h, w.o, Float64Array.from(w.ob)))
      for (let i = 0; i < y.length; i++) y[i] += o[i] / this.w.length
    }
    return y
  }
  all(X) { return X.map((x) => this.run(x)) }
}
// The same for a network that hears the whole sentence (geckopeach/ci/rhythm/train.py --gru): two layers of GRU, forward and backward, each with a bypass. `all` takes the rows of one sentence in order.
class SeqNet {
  constructor([q]) { this.q = q; for (const k of ['a', 'o', 'l', ...[0, 1, 2, 3].flatMap((j) => ['W' + j, 'U' + j])]) this[k] = mat(q[k]) }
  layer(j, H, back) {
    const U = this['U' + j], d = U.n, n = H.length, out = new Array(n), sig = (v) => 1 / (1 + Math.exp(-v))
    let s = new Float64Array(d)
    for (let i = 0; i < n; i++) {
      const t = back ? n - 1 - i : i, v = mul(H[t], this['W' + j], Float64Array.from(this.q['b' + j])), u = mul(s, U, new Float64Array(3 * d)), rs = new Float64Array(d), next = new Float64Array(d)
      for (let k = 0; k < d; k++) rs[k] = s[k] * sig(v[d + k] + u[d + k])
      const c = mul(rs, U, new Float64Array(3 * d))
      for (let k = 0; k < d; k++) { const z = sig(v[k] + u[k]); next[k] = (1 - z) * s[k] + z * Math.tanh(v[2 * d + k] + c[2 * d + k]) }
      out[t] = s = next
    }
    return out
  }
  all(X) {
    let H = X.map((x) => mul(x, this.a, Float64Array.from(this.q.ab)).map(Math.tanh))
    for (const j of [0, 2]) { const f = this.layer(j, H, false), b = this.layer(j + 1, H, true); H = H.map((h, t) => h.map((v, k) => v + (k < f[t].length ? f[t][k] : b[t][k - f[t].length]))) }
    return H.map((h, t) => mul(X[t], this.l, mul(h, this.o, Float64Array.from(this.q.ob))))
  }
}
const netOf = (q) => (q[0].W0 ? new SeqNet(q) : new Net(q))
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }
export const RIME = [0.04, 0.35, 0.65, 0.96]
const LEAD = 0.0475, TAIL = 0.0575, GAP = 0.45, LONGEST = 18, LONGEST_PLAIN = 24, BREATH = 0.28

// What must agree between a syllable of the text and a real syllable of the bank.
export function signature(A) {
  const { syl, ph, words } = A
  return syl.map((s, i) => {
    const [a, b] = s.pp, v = s.v >= 0 ? ph[s.v].p : ''
    return [s.acc, +(s.stress === 1), words[s.w].func, s.brk, Math.min(3, i - a), Math.min(3, b - i), +(i === syl.length - 1), +(s.k === s.S - 1), +GROUPS[0].has(v), +s.ph.some((j) => ph[j].role === 0), +s.ph.some((j) => ph[j].role === 2), +(a === 0)]
  })
}
const BITS = [1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 1, 1]
const COST = [3, 1.5, 1, 4, 0.7, 1, 2, 0.5, 0.5, 0.8, 0.8, 0.5]

// ---------- the melody of questions ----------
// The man's training texts have no question mark, so what a question does to the pitch comes from measurements of many other
// speakers (research/natural-20261222/melody/README.md).
const WH = set('who whom whose what which where when why how')
const AUX = set('is are was were am do does did have has had can could will would shall should may might must ain')
const LEADERS = set('and but so then well oh now or yes no please')
// The kind of the end of each stretch between two marks: '.' statement, ',' goes on, 'list' (one of some short items), 'yn' can be answered with yes or no, 'wh',
// 'tag' "..., isn't it?", 'say' a statement with "?". "A, or B?" is 'yn' before "or" and 'wh' (it falls) after it.
export const KINDS = ['.', ',', 'list', 'yn', 'wh', 'tag', 'say']
const PRONOUN = /^(i|you|he|she|it|we|they|there|not)$/
export function kindsOf(words) {
  const t = words.map((w) => w.t.toLowerCase().replace(/n?'.*/, '')), n = words.length, part = []
  let a = 0
  words.forEach((w, i) => { if (w.end || i === n - 1) { part.push([a, i]); a = i + 1 } })
  const m = part.length - 1, short = (j) => j >= 0 && j < m && part[j][1] - part[j][0] < 3
  const o = part.map((_, j) => (j === m ? '.' : m > 1 && short(j) && (j === 0 || short(j - 1) || j === m - 1) && (short(j + 1) || short(j - 1)) ? 'list' : ','))
  if (!n || words[n - 1].end !== '?') return o
  const first = ([i, b]) => { while (i < b && LEADERS.has(t[i])) i++; return WH.has(t[i]) || (i < b && wordClass(words[i])[1] && WH.has(t[i + 1])) ? 'wh' : AUX.has(t[i]) ? 'yn' : '' }
  const [c, d] = part[m], tag = m > 0 && d > c && AUX.has(t[c]) && t.slice(c + 1, d + 1).every((x) => PRONOUN.test(x)), k = first(part[0])
  if (tag && k !== 'yn') o[m] = 'tag'
  else if (m > 0 && t[c] === 'or' && (k === 'yn' || first(part[m - 1]) === 'yn')) { o[m] = 'wh'; for (let j = 0; j < m; j++) o[j] = 'yn' }
  else o[m] = (k === 'wh' && first(part[m]) === 'yn' && !AUX.has(t[1]) ? 'yn' : k) || first(part[m]) || part.map(first).find((x) => x) || 'say' // "When it rained, did you go out?" is a yes/no question
  return o
}
// For each syllable: the features of pitchFeatures, then the kind of its stretch and the place round the nucleus of the stretch (its last accented syllable).
// ends (optional): the typical end [level before the nucleus, nine points to the end] of each stretch, or null: its values at the four places of the syllable are added.
export function melodyFeatures(A, sylDur, ends) {
  const { syl, words } = A, kinds = kindsOf(words), X = pitchFeatures(A, sylDur)
  const at = (e, x) => { const k = Math.min(7, Math.floor(x)); return e[k + 1] + (e[k + 2] - e[k + 1]) * (x - k) }
  let j = -1
  return syl.map((s, i) => {
    const [a, b] = s.tp
    if (i === a) j++
    let nu = b
    while (nu > a && !syl[nu].acc) nu--
    if (!syl[nu].acc) for (nu = b; nu > a && syl[nu].stress !== 1;) nu--
    return [...X[i], ...KINDS.map((k) => +(k === kinds[j])), ...KINDS.map((k) => +(k === kinds[kinds.length - 1])), +(i === nu), +(i > nu), cap(Math.max(0, i - nu), 3), cap(Math.max(0, nu - i), 3), cap(Math.max(0, nu - i), 10), cap(b - nu, 4), i > nu ? (i - nu) / (b - nu) : 0, ...(ends?.[j] ? RIME.map((_, k) => (i < nu ? ends[j][0] : at(ends[j], ((4 * (i - nu) + k) / (4 * (b - nu) + 3)) * 8)) / 3) : [])]
  })
}

const mean4 = (knots, i) => (knots[i][1] + knots[i + 1][1] + knots[i + 2][1] + knots[i + 3][1]) / 4

export class Prosody {
  constructor(q) {
    this.q = q
    for (const k of ['pause', 'plen', 'dur', 'f0']) this[k] = netOf(q[k])
    this.melody = new Net(q.melody.net)
    if (q.level) this.level = netOf(q.level)
    const B = q.bank, r = b64(B.r), g = b64(B.g)
    this.n = B.len.reduce((a, b) => a + b, 0)
    // r: for each real syllable the deviations [length before, in, after the vowel,] pitch x 4 [, level]; g: its signature in 14 bits
    const W = B.s.length, off = Math.max(0, 7 - W)
    this.R = (j, c) => (c < off || c - off >= W ? 0 : r[j * W + c - off] * B.s[c - off])
    this.g = new Uint8Array(this.n * COST.length)
    for (let j = 0; j < this.n; j++) for (let c = 0, v = g[2 * j] | (g[2 * j + 1] << 7); c < COST.length; c++) { const k = BITS[c]; this.g[j * COST.length + c] = v & ((1 << k) - 1); v >>= k }
    this.G = (j, c) => this.g[j * COST.length + c]
    this.sent = []
    B.len.forEach((n, i) => { for (let k = 0; k < n; k++) this.sent.push(i) })
  }
  // The real syllables whose deviations are used: the cheapest path through the bank (whole phrases where they fit).
  donors(sig, rand) {
    const n = sig.length, m = this.n, pr = this.q.choice, noise = this.q.bank.len.map(() => rand() * pr.noise), back = []
    let C = null
    for (let i = 0; i < n; i++) {
      const c = new Float64Array(m), bk = new Int32Array(m).fill(-1)
      let best = 0
      if (C) { for (let j = 1; j < m; j++) if (C[j] < C[best]) best = j }
      for (let j = 0; j < m; j++) {
        let t = noise[this.sent[j]]
        for (let k = 0; k < COST.length; k++) t += COST[k] * Math.abs(sig[i][k] - this.G(j, k))
        if (C) {
          // go on in the same sentence, or jump (a jump inside a phrase costs more, and pays for the step of the pitch)
          const go = j > 0 && this.sent[j - 1] === this.sent[j] ? C[j - 1] : Infinity, start = sig[i][4] === 0
          const jump = C[best] + (start ? 0.5 : pr.jump) + pr.step * Math.abs(this.R(best, 6) - this.R(j, 3))
          if (go <= jump) { c[j] = t + go; bk[j] = j - 1 } else { c[j] = t + jump; bk[j] = best }
        } else c[j] = t
      }
      C = c; back.push(bk)
    }
    let j = 0
    for (let k = 1; k < m; k++) if (C[k] < C[j]) j = k
    const o = new Array(n)
    for (let i = n - 1; i >= 0; i--) { o[i] = j; j = back[i][j] }
    return o
  }
  breaks(words) {
    const X = pauseFeatures(words), o = words.map(() => 0), v = this.pause.all(X).map((y) => y[0])
    v.forEach((x, i) => { if (x > this.q.choice.pause) o[i] = 1 })
    // The man read short sentences: 95 % of his stretches between two pauses have LONGEST syllables or fewer. A longer stretch
    // of a new text gets a pause at its best place: a mark of the text, if there is one, else where the network comes nearest to a pause.
    const n = words.map((w) => Math.max(1, w.phones.filter((q) => VOW.has(q[0])).length)), sum = (a, b) => { let k = 0; for (let i = a; i <= b; i++) k += n[i]; return k }
    // Without a mark: after a content word, best before a conjunction, then before a preposition; and only in a longer stretch.
    const wc = words.map(wordClass), at = (i) => (words[i].end ? 100 : words[i].func || wc[i][0] ? -100 : wc[i + 1][4] || wc[i + 1][5] ? 3 : wc[i + 1][1] ? 1.5 : wc[i + 1][8] || wc[i + 1][11] ? -1 : 0)
    const split = (a, b) => {
      if (sum(a, b) <= LONGEST) return
      if (sum(a, b) <= LONGEST_PLAIN && !words.slice(a, b).some((w) => w.end)) return
      let best = -1, top = -Infinity
      for (let i = a; i < b; i++) {
        const l = sum(a, i), r = sum(i + 1, b), c = v[i] + at(i) - 0.15 * Math.max(0, LONGEST / 2 - Math.min(l, r))
        if (Math.min(l, r) >= 4 && c > top) { top = c; best = i }
      }
      if (top < -50) return
      o[best] = 1; split(a, best); split(best + 1, b)
    }
    for (let a = 0, i = 0; i < words.length; i++) if (o[i] || i === words.length - 1) { split(a, i); a = i + 1 }
    return o
  }
  // The closure instants of the glottis. The pitch goes in straight lines through the knots, then a short Gaussian. The irregularity of the periods is that of the
  // man (irr, fitted to his recordings): mostly a slow wander, a step for each period, not white noise; larger where the voice starts and stops; its size is not the same in each voiced part.
  // irr.on: [mean, SD] in ln for each of the first periods of a voiced part (a little shorter, much less regular); irr.onRun: how much that SD differs between the parts.
  pulses(phones, knots, dur, rand, opts = {}) {
    const SM = (opts.dips !== 0 && this.q.dips?.smooth) || 0.012 // s
    const H = 0.005, n = Math.ceil(dur / H) + 12, raw = new Float64Array(n), st = new Float64Array(n), irr = opts.irr || this.q.irr
    for (let i = 0, k = 0; i < n; i++) {
      const t = (i - 6) * H
      while (k < knots.length - 1 && knots[k + 1][0] < t) k++
      const [a, b] = [knots[k], knots[Math.min(k + 1, knots.length - 1)]]
      raw[i] = t <= a[0] || b[0] <= a[0] ? a[1] : t >= b[0] ? b[1] : a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0])
    }
    for (let i = 0; i < n; i++) { let u = 0, w = 0; for (let d = -7; d <= 7; d++) { const g = Math.exp(-0.5 * ((d * H) / SM) ** 2); w += g; u += g * raw[Math.min(n - 1, Math.max(0, i + d))] } st[i] = u / w }
    const at = (t) => { const x = Math.min(n - 2, Math.max(0, t / H + 6)), i = Math.floor(x); return st[i] + (st[i + 1] - st[i]) * (x - i) }
    const runs = []
    for (const p of phones) if (VOICED.has(p.p)) { const r = runs[runs.length - 1]; if (r && p.t0 - r[1] < 0.01) r[1] = p.t1; else runs.push([p.t0, p.t1, 0, 0]) }
    const N = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand())
    for (const r of runs) { r[2] = Math.exp(irr.run * N()); if (irr.on) r[4] = Math.exp(irr.onRun * N()) }
    const o = [-0.02]
    for (let w = 0, k = 0; o[o.length - 1] < dur + 0.02;) {
      const t = o[o.length - 1], T = 0.01 * Math.pow(2, -at(t) / 12)
      while (k < runs.length - 1 && t > runs[k][1]) k++
      const [a, b, g] = runs[k] || [0, 0, 1]
      w *= irr.keep
      let e = 0
      if (t >= a - T && t <= b) { const c = g * (1 + irr.start * Math.exp(-Math.max(0, t - a) / T / irr.nStart) + irr.end * Math.exp(-Math.max(0, b - t) / T / irr.nEnd)); w += irr.walk * c * N(); e = irr.white * c * N(); const f = runs[k] && irr.on?.[runs[k][3]++]; if (f) e += f[0] + f[1] * runs[k][4] * N() }
      o.push(t + T * Math.exp(Math.max(-0.12, Math.min(0.12, w + e))))
    }
    return { pulses: o, st: Array.from(st, (v, i) => [(i - 6) * H, v]) }
  }
  // The pitch of the stretches that end with a comma or a question mark: { from the syllable: four values }, in the units of the man's network. Real speakers end the same kind of
  // question in different ways, so for each stretch one of the measured kinds of ends is drawn with its real share (the same text and seed: the same draw).
  tune(A, sylDur, rand) {
    const m = this.q.melody, kinds = kindsOf(A.words), ask = !'.,list'.includes(kinds[kinds.length - 1]), draw = (p) => { let u = rand() * p.reduce((a, b) => a + b, 0), k = 0; while (k < p.length - 1 && (u -= p[k]) > 0) k++; return k }
    const pick = kinds.map((k) => (m.kinds[k] ? draw(m.kinds[k]) : -1)), X = melodyFeatures(A, sylDur, pick.map((k) => m.ends[k])), n = m.ends.length
    let j = -1
    const Y = A.syl.map((s, i) => { if (i === s.tp[0]) j++; return pick[j] >= 0 && (ask || m.commas) && this.melody.run([...X[i].slice(0, -4), 0, ...m.ends.map((_, k) => +(k === pick[j])), ...X[i].slice(-4)]) })
    const on = Y.filter(Boolean), mid = on.reduce((a, y) => a + y[0] + y[1] + y[2] + y[3], 0) / on.length / 4
    return { end: pick, Y: Y.map((y) => y && Array.from(y, (v) => m.med + mid + m.gain * (v - mid))) }
  }
  // How loud each vowel is said, against the usual level of its kind (units of 4 dB): the input `level` of a network that hears it (net-voice.js). What the text, the length and the
  // pitch of the syllable give, and the rest of the real syllable whose length and pitch are used too.
  levelOf(A, phones, sdur, Y, don, amount = 1) {
    const x = this.level.all(levelFeatures(A, sdur, Y)).map((y, k) => y[0] + amount * this.R(don[k], 7)), on = A.syl.map((s, k) => (s.v < 0 ? -1 : k)).filter((k) => k >= 0), mid = on.reduce((a, k) => a + x[k], 0) / on.length
    return { t: on.flatMap((k) => { const p = phones[A.syl[k].v]; return [p.t0, p.t1] }), v: on.flatMap((k) => { const v = Math.max(-3, Math.min(3, x[k] - mid)); return [v, v] }) }
  }
  // The pitch inside the consonants: the pressure in the closed mouth slows the vocal folds, so the pitch dips there, and no two dips are the same. For each consonant a real one of
  // the same consonant in the nearest context is taken (five values, semitones from the line between the syllables). They are not connected with the other deviations (measured).
  dips(knots, A, phones, rand) {
    const T = this.q.dips, K = [], at = (t) => { let i = 1; while (i < knots.length - 1 && knots[i][0] < t) i++; const [a, b] = [knots[i - 1], knots[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (t - a[0]) / Math.max(1e-6, b[0] - a[0]))) }
    const C = dipContext(A, phones), used = []
    this.dip ||= Object.fromEntries(Object.entries(T.real).map(([p, q]) => [p, { c: q.c, d: b64(q.d) }]))
    A.ph.forEach((p, i) => {
      const q = this.dip[p.p], { t0, t1 } = phones[i]
      if (!q) return
      let best = 0, top = Infinity
      q.c.forEach((c, k) => { let e = 1.5 * rand(); for (let j = 0, m = 1; j < 6; j++, m *= 4) e += Math.abs(((c / m) & 3) - ((C[i] / m) & 3)); if (e < top) { top = e; best = k } })
      for (let j = 0; j < 5; j++) { const t = t0 + (t1 - t0) * (0.1 + 0.2 * j); K.push([t, at(t) + q.d[5 * best + j] * T.s * (this.q.choice.dips ?? 1)]) }
      used.push([t0, t1])
    })
    return [...knots.filter((k) => !used.some(([a, b]) => k[0] >= a && k[0] <= b)), ...K].sort((a, b) => a[0] - b[0])
  }
  // opts.physics: the switches of physics.js (or null).
  // One sentence. opts: seed, spread (scale of the real deviations: [length, pitch, level, mean pitch of a syllable (without it: as pitch)]), breaks, rate (more than 1 = slower), shift (semitones)
  one(words, opts = {}) {
    const q = this.q, rand = rng((opts.seed ?? 0) * 7919 + hash(words.map((w) => w.t).join(' '))), [sd, sf, sl = 1, sw = sf] = opts.spread || q.choice.spread
    const br = opts.breaks || this.breaks(words), A = analyse(words, br), { syl, ph } = A, X = pauseFeatures(words)
    const don = this.donors(signature(A), rand)
    const rate = opts.rate ?? q.choice.rate ?? 1 // more than 1 = slower; a consonant takes half of the change (in ln)
    const px = opts.physics
    let len = this.dur.all(phoneFeatures(A)).map((y, i) => 0.08 * Math.pow(rate, ph[i].role === 1 ? 1 : 0.5) * Math.exp(0.5 * (y[0] + sd * this.R(don[ph[i].s], ph[i].role))))
    if (px && px.contrast !== 1) len = contrastLengths(len, syl, (j) => ph[j].role === 1, px.contrast)
    // In a sentence longer than all of the training a pause after a long stretch is a breath, not only the short stop of the short sentences.
    const breath = syl.length > 28, since = []
    for (let i = 0, k = 0, j = 0; i < words.length; i++) { while (j < syl.length && syl[j].w === i) { j++; k++ } since.push(k); if (br[i]) k = 0 }
    let t = LEAD
    const breaths = []
    const phones = ph.map((p, i) => {
      const o = { p: p.p, t0: t, t1: (t += Math.max(0.02, len[i])) }
      if (br[p.w] && ph[i + 1] && ph[i + 1].w !== p.w) {
        const [a, b] = syl[ph[i + 1].s].pp
        t += Math.max(breath && since[p.w] > 10 ? BREATH * rate : 0.05, 0.1 * rate * Math.exp(this.plen.run(X[p.w])[0] + sd * q.plenSd * (rand() + rand() + rand() - 1.5) * 2))
        if (px?.breath && since[p.w] >= INHALE.least && b - a > 2) {
          const long = breathLength(b - a + 1, rate)
          t = Math.max(t, o.t1 + INHALE.before + long + INHALE.after)
          breaths.push({ from: t - INHALE.after - long, to: t - INHALE.after, kind: 1 })
        }
      }
      return o
    })
    const dur = t + TAIL, sdur = syl.map((s) => phones[s.ph[s.ph.length - 1]].t1 - phones[s.ph[0]].t0)
    const knots = [], gain = opts.gain ?? q.choice.gain ?? 1, Y = this.f0.all(pitchFeatures(A, sdur)), mid = Y.reduce((a, y) => a + y[0] + y[1] + y[2] + y[3], 0) / Y.length / 4
    const tune = this.tune(A, sdur, rng((opts.seed ?? 0) * 104729 + hash('tune ' + words.map((w) => w.t).join(' '))))
    // The gain makes up for an average that is too flat. The usual fall of a sentence is not flat, so with q.base the gain works round the usual melody of the place, not round one mean value.
    const line = q.base && placeFeatures(A).map((x) => RIME.map((_, j) => q.base.b[j] + x.reduce((a, v, c) => a + v * q.base.w[c][j], 0)))
    // A real deviation: its mean moves the whole syllable and can make another word the main one, so it has a size of its own (sw).
    const dev = (k, j) => { const r = this.R(don[k], 3 + j), m = (this.R(don[k], 3) + this.R(don[k], 4) + this.R(don[k], 5) + this.R(don[k], 6)) / 4; return sw === sf ? sf * r : sw * m + sf * (r - m) }
    const Z = Y.map((y, k) => RIME.map((_, j) => { const c = line ? line[k][j] : mid; return tune.Y[k] ? tune.Y[k][j] + (q.melody.spread ?? sf) * this.R(don[k], 3 + j) : c + gain * (y[j] - c) + dev(k, j) }))
    Y.forEach((_, k) => {
      const s = syl[k], v = s.v >= 0 ? s.v : s.ph[0]
      let e = v
      while (e + 1 <= s.ph[s.ph.length - 1] && SON.has(ph[e + 1].p)) e++
      const a = phones[v].t0, b = phones[e].t1
      RIME.forEach((f, j) => knots.push([a + (b - a) * f, (opts.shift || 0) + 3 * Z[k][j]]))
    })
    let effort
    if (px) {
      const spans = syl.filter((s, i) => s.pp[0] === i).map((s) => [RIME.length * s.pp[0], RIME.length * s.pp[1] + RIME.length - 1])
      if (px.melody !== 1) melodyKnots(knots, spans, px.melody)
      if (px.effort) {
        effort = effortLine(syl, words, phones, q.level && this.levelOf(A, phones, sdur, Z, don, sl), px.effort)
        for (const k of knots) k[1] += 0.25 * lineAt(effort, k[0]) // semitones for each dB: the lung pressure moves both
      }
    }
    const curve = q.dips && opts.dips !== 0 ? this.dips(knots, A, phones, rng((opts.seed ?? 0) * 31337 + hash('dips ' + words.map((w) => w.t).join(' ')))) : knots, level = q.level ? this.levelOf(A, phones, sdur, Z, don, sl) : undefined
    const irr = px?.folds < 0 ? { ...q.irr, walk: q.irr.walk * (1 + px.folds), white: q.irr.white * (1 + px.folds) } : opts.irr
    const out = { phones, dur, breaks: br, knots, level, donors: don, ends: tune.end, rand, ...this.pulses(phones, curve, dur, rand, { ...opts, irr }) }
    if (px) {
      Object.assign(out, { breaths, effort })
      if (px.folds > 0) {
        const r = rng((opts.seed ?? 0) * 15485863 + hash('folds ' + words.map((w) => w.t).join(' ')))
        const f0 = (k) => mean4(knots, RIME.length * k)
        // The voice creaks where a phrase ends low; at a comma less.
        const creaks = syl.flatMap((s, i) => (s.pp[1] === i && f0(i) < f0(s.pp[0]) ? [{ t: phones[s.ph[s.ph.length - 1]].t1, size: (i === syl.length - 1 ? 1 : 0.4) * (0.4 + 0.6 * r()) }] : []))
        Object.assign(out, livingPulses(out.pulses, creaks, px.folds, r))
      }
    }
    return out
  }
  say(words, opts = {}) {
    const out = { phones: [], pulses: [], breaks: [], dur: 0 }
    let from = 0, at = 0
    words.forEach((w, i) => {
      if (!/[.?!]/.test(w.end) && i < words.length - 1) return
      const r = this.one(words.slice(from, i + 1), opts), last = out.pulses[out.pulses.length - 1] ?? -1
      for (const p of r.phones) out.phones.push({ p: p.p, t0: p.t0 + at, t1: p.t1 + at })
      for (const g of r.pulses) if (g + at > last + 0.004) out.pulses.push(g + at)
      out.breaks.push(...r.breaks.slice(0, -1), 1)
      out.dur = at + r.dur; at = out.dur + GAP - LEAD - TAIL; from = i + 1
    })
    return out
  }
}
