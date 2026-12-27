// The pairs, the result code and the counting: used by index.html and by count.mjs. Record: README.md
// A new set of pairs needs a new VERSION, so that old codes are not read with the wrong key.
export const VERSION = 'GL1'

// a and b are files in clips/. "same": the same file two times.
export const PAIRS = [
  { id: 'a1', q: 'Q1', a: 'dqjwdc.mp3', b: 'fxcfvg.mp3' },
  { id: 'a2', q: 'Q1', a: 'qvxdpw.mp3', b: 'mmhkzt.mp3' },
  { id: 'a3', q: 'Q1', a: 'snsrwm.mp3', b: 'rxzqzd.mp3' },
  { id: 'a4', q: 'Q1', a: 'gzpnch.mp3', b: 'khhbfw.mp3' },
  { id: 'b1', q: 'Q2', a: 'wszrmp.mp3', b: 'kqwjrw.mp3' },
  { id: 'b2', q: 'Q2', a: 'hrnftj.mp3', b: 'cdgszb.mp3' },
  { id: 'b3', q: 'Q2', a: 'brpkxk.mp3', b: 'sjsnjp.mp3' },
  { id: 'b4', q: 'Q2', a: 'gbkpjc.mp3', b: 'tpvrkz.mp3' },
  { id: 'c1', q: 'Q3', a: 'rvfsbj.mp3', b: 'nwjvjm.mp3' },
  { id: 'c2', q: 'Q3', a: 'mrwcqt.mp3', b: 'pbqmhc.mp3' },
  { id: 'c3', q: 'Q3', a: 'rtcnvn.mp3', b: 'xrcgnk.mp3' },
  { id: 'c4', q: 'Q3', a: 'bgdcjx.mp3', b: 'jdhtmv.mp3' },
  { id: 's1', q: 'same', a: 'bwrfzg.mp3', b: 'bwrfzg.mp3' },
  { id: 's2', q: 'same', a: 'jtbdff.mp3', b: 'jtbdff.mp3' }
]

export const QUESTIONS = {
  Q1: { title: 'Man 2: the voice of today or the next version', a: 'Today', b: 'Next version' },
  Q2: { title: 'Next version of man 2: as it is or with more variation', a: 'As it is', b: 'More variation' },
  Q3: { title: 'Man 3: the voice of today or the new version', a: 'Today', b: 'New version' },
}
export const DEVICES = ['not said', 'headphones', 'phone loudspeaker', 'something else']
export const NONE = 0 // answers: not answered, the first clip, the second clip, no difference
export const FIRST = 1
export const SECOND = 2
export const SAME = 3

// 75 bits as 15 letters and digits (Crockford base 32): number of the visit 16, device 2, for each pair in the order of
// PAIRS: 1 bit = b was played as clip 1, 2 bits = answer; then a check sum of 15 bits.
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const bitsOf = (v, n) => Array.from({ length: n }, (_, i) => (v >> (n - 1 - i)) & 1)
const valueOf = (bits) => bits.reduce((s, b) => s * 2 + b, 0)
function checkSum(bits) {
  let h = 2166136261
  for (const c of VERSION + bits.join('')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return bitsOf((h ^ (h >>> 15)) & 32767, 15)
}

// answers: { pair id: { swapped, answer } }
export function encode({ visit, device = 0, answers }) {
  const bits = [...bitsOf(visit, 16), ...bitsOf(device, 2), ...PAIRS.flatMap((p) => [+!!answers[p.id]?.swapped, ...bitsOf(answers[p.id]?.answer || NONE, 2)])]
  const all = [...bits, ...checkSum(bits)]
  let s = ''
  for (let i = 0; i < all.length; i += 5) s += LETTERS[valueOf(all.slice(i, i + 5))]
  return `${VERSION}-${s.slice(0, 5)}-${s.slice(5, 10)}-${s.slice(10)}`
}

// All codes in a text: { codes: [{ code, visit, device, answers }], bad: [text that looks like a code but is not] }
export function decode(text) {
  const codes = []
  const bad = []
  const found = /\b(GL[0-9])[- ]?((?:[0-9A-Z][- ]?){14}[0-9A-Z])\b/g
  const rest = text.toUpperCase().replace(found, ' ')
  for (const [code] of rest.matchAll(/\bGL[0-9]-\S*/g)) bad.push(code)
  for (const [code, version, body] of text.toUpperCase().matchAll(found)) {
    const bits = [...body.replace(/[- ]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')].flatMap((c) => bitsOf(LETTERS.indexOf(c), 5))
    const data = bits.slice(0, 60)
    if (version !== VERSION || checkSum(data).join() !== bits.slice(60).join()) {
      bad.push(code)
      continue
    }
    const answers = {}
    PAIRS.forEach((p, i) => (answers[p.id] = { swapped: !!data[18 + 3 * i], answer: valueOf(data.slice(19 + 3 * i, 21 + 3 * i)) }))
    codes.push({ code, visit: valueOf(data.slice(0, 16)), device: valueOf(data.slice(16, 18)), answers })
  }
  return { codes, bad }
}

// Counts of one person: { Q1: { a, b, none, missing }, ..., same: { heard, none, missing }, clip: [clip 1 preferred, clip 2 preferred] }
export function tally(answers) {
  const t = { same: { heard: 0, none: 0, missing: 0 }, clip: [0, 0] }
  for (const q in QUESTIONS) t[q] = { a: 0, b: 0, none: 0, missing: 0 }
  for (const p of PAIRS) {
    const { swapped, answer } = answers[p.id] || {}
    const c = t[p.q]
    if (!answer) c.missing++
    else if (answer === SAME) c.none++
    else {
      t.clip[answer - 1]++
      if (p.q === 'same') c.heard++
      else c[(answer === SECOND) !== !!swapped ? 'b' : 'a']++
    }
  }
  return t
}

// Exact two-sided sign test: the chance of a result at least so uneven if both versions are equally good
export function signTest(a, b) {
  const n = a + b
  let term = -n * Math.LN2 // logarithm, so that a large n is no problem
  let sum = 0
  for (let k = 0; k <= Math.min(a, b); k++) {
    sum += Math.exp(term)
    term += Math.log((n - k) / (k + 1))
  }
  return n ? Math.min(1, 2 * sum) : 1
}
