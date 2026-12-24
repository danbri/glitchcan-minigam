// What every one-minute listening test needs: answers, order of the clips, result code, points of each kind. Used by code.js (real.html) and ../which/code.js (which.html).
// listening({ version, clips, kinds }): clips = [{ file, kind, text }], kinds = [{ id, real, what, says }]. The rules for the result are in the two code.js files.
export const ANSWERS = ['Not answered', 'Robot', 'Mostly robot', 'In between', 'Mostly person', 'Person'] // 0 to 5
export const DEVICES = ['not said', 'phone loudspeaker', 'headphones', 'something else']

export function listening({ version, clips: CLIPS, kinds: KINDS }) {
  // The order of the clips comes from the number of the visit, so the code also holds the order. Two clips of one kind are never neighbours.
  function orderOf(visit) {
    let s = (visit + 1) * 2654435761
    const random = (n) => {
      s = (s + 0x6d2b79f5) | 0
      let t = Math.imul(s ^ (s >>> 15), 1 | s)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n)
    }
    const a = CLIPS.map((_, i) => i)
    do {
      for (let i = a.length - 1; i > 0; i--) {
        const j = random(i + 1)
        ;[a[i], a[j]] = [a[j], a[i]]
      }
    } while (a.some((c, i) => i && CLIPS[c].kind === CLIPS[a[i - 1]].kind))
    return a
  }

  // 75 bits as 15 letters and digits (Crockford base 32): number of the visit 16, device 2, answers 42 in the order of CLIPS; then a check sum of 15.
  // Answers: 3 bits for each clip and zeros after them; with more than 14 clips one number of base 6 (16 clips at most).
  const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
  const DATA = 60
  const bitsOf = (v, n) => Array.from({ length: n }, (_, i) => Math.floor(v / 2 ** (n - 1 - i)) % 2)
  const valueOf = (bits) => bits.reduce((s, b) => s * 2 + b, 0)
  const wide = CLIPS.length > 14
  const packed = (answers) => (wide ? bitsOf(answers.reduce((s, a) => s * 6 + a, 0), 42) : [...answers.flatMap((a) => bitsOf(a, 3)), ...Array(42 - 3 * CLIPS.length).fill(0)])
  const unpacked = (bits) => (wide ? CLIPS.map((_, i) => Math.floor(valueOf(bits) / 6 ** (CLIPS.length - 1 - i)) % (i ? 6 : Infinity)) : CLIPS.map((_, i) => valueOf(bits.slice(3 * i, 3 * i + 3))))
  function checkSum(bits) {
    let h = 2166136261
    for (const c of version + bits.join('')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
    return bitsOf((h ^ (h >>> 15)) & 32767, 15)
  }
  // answers: 0 to 5 for each clip, in the order of CLIPS
  function encode({ visit, device = 0, answers }) {
    const bits = [...bitsOf(visit, 16), ...bitsOf(device, 2), ...packed(answers)]
    const all = [...bits, ...checkSum(bits)]
    let s = ''
    for (let i = 0; i < all.length; i += 5) s += LETTERS[valueOf(all.slice(i, i + 5))]
    return `${version}-${s.slice(0, 5)}-${s.slice(5, 10)}-${s.slice(10)}`
  }
  // All codes in a text: { codes: [{ code, visit, device, answers }], bad: [text that looks like a code but is not] }
  function decode(text) {
    const codes = []
    const bad = []
    const found = /\b(GL[0-9])[- ]?((?:[0-9A-Z][- ]?){14}[0-9A-Z])\b/g
    for (const [code] of text.toUpperCase().replace(found, ' ').matchAll(/\bGL[0-9]-\S*/g)) bad.push(code)
    for (const [code, ver, body] of text.toUpperCase().matchAll(found)) {
      const bits = [...body.replace(/[- ]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')].flatMap((c) => bitsOf(LETTERS.indexOf(c), 5))
      const data = bits.slice(0, DATA)
      const answers = unpacked(data.slice(18))
      if (ver !== version || checkSum(data).join() !== bits.slice(DATA).join() || answers.some((a) => a > 5)) bad.push(code)
      else codes.push({ code, visit: valueOf(data.slice(0, 16)), device: valueOf(data.slice(16, 18)), answers })
    }
    return { codes, bad }
  }

  // For each kind: its two answers, points 2 to 10, heard as 'person', 'robot' or 'middle' (null if an answer is missing).
  function tally(answers) {
    return Object.fromEntries(KINDS.map(({ id }) => {
      const a = CLIPS.flatMap((c, i) => (c.kind === id ? [answers[i]] : []))
      const points = a.reduce((s, x) => s + x, 0)
      const heard = a.includes(0) ? null : points >= 8 && Math.min(...a) >= 3 ? 'person' : points <= 4 && Math.max(...a) <= 3 ? 'robot' : 'middle'
      return [id, { id, answers: a, points, heard }]
    }))
  }
  return { orderOf, encode, decode, tally }
}
