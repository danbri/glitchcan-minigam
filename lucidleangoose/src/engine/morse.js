// One Morse key for a whole city: Drift City's masts and radio tone (drift-city/src/morse.js), as a pure module.
// A dot is one unit (0.14 s, about 9 words a minute), a dash three; one unit between marks, three between letters,
// seven between words, 24 after a message. The messages go round and round; a story's `# morse: <text>` replaces
// them (override), an empty one brings them back. Used by #titancity's mast lights (gpu-mesh.js, kind 27 with
// userData.blink) and by the drift world (drift-world.js). docs/titan-world-20261214.md section 11.13.2.

export const MORSE_CODE = Object.freeze({
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...',
  8: '---..', 9: '----.',
})
// Drift's messages: the Asters' motto in English and in their own words
export const MORSE_MESSAGES = Object.freeze(['AD ASTRA PER ASPERA', 'O TAWA MUN', 'KON SELI'])
export const MORSE_UNIT = 0.14

/** A message as on/off runs in units: [[on, length], ...], ending in the pause before the next. */
export function morsePlan(text) {
  const runs = []
  for (const w of String(text).toUpperCase().split(/\s+/)) {
    for (const ch of w) {
      const code = MORSE_CODE[ch]
      if (!code) continue
      for (const m of code) runs.push([1, m === '.' ? 1 : 3], [0, 1])
      runs[runs.length - 1][1] = 3
    }
    if (runs.length) runs[runs.length - 1][1] = 7
  }
  if (runs.length) runs[runs.length - 1][1] = 24
  return runs
}

/** A key: key(t) is 1 while a mark sounds at world time t (seconds); state.text the message being sent. */
export function createMorse({ messages = MORSE_MESSAGES, unit = MORSE_UNIT } = {}) {
  const state = { override: null, key: 0, text: '' }
  let plan = null
  function key(t) {
    const list = state.override ? [state.override] : messages
    const src = list.join('|')
    if (!plan || plan.src !== src) {
      plan = list.map((m) => {
        const r = morsePlan(m)
        return { text: m, runs: r, len: r.reduce((a, x) => a + x[1], 0) }
      })
      plan.src = src
      plan.total = plan.reduce((a, p) => a + p.len, 0)
    }
    if (!plan.total) return (state.key = 0)
    let u = ((t / unit) % plan.total + plan.total) % plan.total
    for (const p of plan) {
      if (u >= p.len) {
        u -= p.len
        continue
      }
      state.text = p.text
      for (const [on, n] of p.runs) {
        if (u < n) return (state.key = on)
        u -= n
      }
    }
    return (state.key = 0)
  }
  /** `# morse: <text>`: the story's message; empty or null: Drift's own again. */
  function set(text) {
    const v = typeof text === 'string' ? text.trim().toUpperCase() : ''
    state.override = v || null
  }
  return { key, set, state }
}
