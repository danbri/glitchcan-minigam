// Geckopeach text front end: text -> phrases -> words -> ARPAbet phones.
// Words come from the CMU Pronouncing Dictionary (data/cmudict.txt, built by
// tools/build-lexicon.mjs); a word not in it goes through letter-to-sound
// rules below. Numbers become words. Punctuation ends phrases.

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

export function numberWords(s) {
  let n = parseInt(s, 10)
  if (!Number.isFinite(n) || s.length > 9) return s.split('').map((d) => ONES[+d] || '').join(' ')
  if (n < 20) return ONES[n]
  const parts = []
  const say = (x) => {
    const w = []
    if (x >= 100) {
      w.push(ONES[Math.floor(x / 100)], 'hundred')
      x %= 100
      if (x) w.push('and')
    }
    if (x >= 20) {
      w.push(TENS[Math.floor(x / 10)])
      x %= 10
      if (x) w.push(ONES[x])
    } else if (x || !w.length) w.push(ONES[x])
    return w.join(' ')
  }
  for (const [v, name] of [[1e6, 'million'], [1e3, 'thousand']]) {
    if (n >= v) {
      parts.push(say(Math.floor(n / v)), name)
      n %= v
    }
  }
  if (n) parts.push(say(n))
  return parts.join(' ')
}

// Function words do not take a pitch accent.
export const FUNCTION_WORDS = new Set(
  'a an the and or but if of to in on at by for with from as is am are was were be been being it its this that these those he she they we you i me him her them us my your his our their not no do does did have has had will would can could shall should may might must so than then there here what which who whom whose when where why how all some any each up out over into'.split(' '),
)

let LEX = null

// lexiconText: "word PH0 PH1 ..." lines.
export function loadLexicon(text) {
  LEX = new Map()
  for (const line of text.split('\n')) {
    const i = line.indexOf(' ')
    if (i > 0) LEX.set(line.slice(0, i), line.slice(i + 1))
  }
  return LEX.size
}
export const lexiconSize = () => (LEX ? LEX.size : 0)

// Parse "HH AH0 L OW1" into [{p, stress}].
export function parsePhones(s) {
  return s
    .trim()
    .split(/\s+/)
    .map((t) => {
      const m = /^([A-Z]+)([012])?$/.exec(t)
      return m ? { p: m[1], stress: m[2] === undefined ? null : +m[2] } : null
    })
    .filter(Boolean)
}

// Letter-to-sound rules, longest match first. Crude by design: the lexicon
// covers 126k words; these only catch names and new words.
const RULES = [
  ['tion', 'SH AH0 N'], ['sion', 'ZH AH0 N'], ['ough', 'AO'], ['augh', 'AO'], ['igh', 'AY'], ['tch', 'CH'], ['dge', 'JH'],
  ['ch', 'CH'], ['sh', 'SH'], ['th', 'TH'], ['ph', 'F'], ['wh', 'W'], ['ng', 'NG'], ['ck', 'K'], ['qu', 'K W'], ['kn', 'N'], ['wr', 'R'],
  ['ee', 'IY'], ['ea', 'IY'], ['oo', 'UW'], ['ou', 'AW'], ['ow', 'OW'], ['ai', 'EY'], ['ay', 'EY'], ['oi', 'OY'], ['oy', 'OY'], ['au', 'AO'], ['aw', 'AO'], ['ie', 'IY'], ['ei', 'EY'], ['ey', 'IY'], ['ue', 'UW'], ['ew', 'UW'], ['oa', 'OW'],
  ['ar', 'AA R'], ['er', 'ER'], ['ir', 'ER'], ['ur', 'ER'], ['or', 'AO R'],
  ['b', 'B'], ['d', 'D'], ['f', 'F'], ['h', 'HH'], ['j', 'JH'], ['k', 'K'], ['l', 'L'], ['m', 'M'], ['n', 'N'], ['p', 'P'], ['r', 'R'], ['s', 'S'], ['t', 'T'], ['v', 'V'], ['w', 'W'], ['x', 'K S'], ['z', 'Z'],
]
const SHORT = { a: 'AE', e: 'EH', i: 'IH', o: 'AA', u: 'AH', y: 'IH' }
const LONG = { a: 'EY', e: 'IY', i: 'AY', o: 'OW', u: 'UW', y: 'AY' }
const isV = (ch) => 'aeiouy'.includes(ch)

export function letterToSound(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '')
  const out = []
  let i = 0
  const silentE = w.length > 2 && w.endsWith('e') && !isV(w[w.length - 2])
  const end = silentE ? w.length - 1 : w.length
  while (i < end) {
    const ch = w[i]
    if (ch === 'c') {
      out.push('ei'.includes(w[i + 1] || '') || w[i + 1] === 'y' ? 'S' : 'K')
      i++
      continue
    }
    if (ch === 'g') {
      out.push('ei'.includes(w[i + 1] || '') ? 'JH' : 'G')
      i += w[i + 1] === 'g' ? 2 : 1
      continue
    }
    let hit = null
    for (const [g, p] of RULES) {
      if (w.startsWith(g, i) && i + g.length <= end) {
        hit = [g, p]
        break
      }
    }
    if (hit) {
      out.push(hit[1])
      i += hit[0].length
      if (hit[0].length === 1 && w[i] === hit[0]) i++ // double consonant
      continue
    }
    if (isV(ch)) {
      if (ch === 'y' && i === 0) {
        out.push('Y')
        i++
        continue
      }
      // Vowel + consonant + silent e, or word-final y: long.
      const long = (silentE && i === end - 2) || (ch === 'y' && i === end - 1 && i > 0)
      out.push(ch === 'y' && i === end - 1 ? 'IY' : long ? LONG[ch] : SHORT[ch])
      i++
      continue
    }
    i++
  }
  // First vowel takes primary stress; later vowels are unstressed.
  let stressed = false
  return parsePhones(
    out
      .join(' ')
      .split(' ')
      .map((p) => {
        if (!/^(AA|AE|AH|AO|AW|AY|EH|ER|EY|IH|IY|OW|OY|UH|UW)$/.test(p)) return p
        const s = stressed ? '0' : '1'
        stressed = true
        return p + s
      })
      .join(' '),
  )
}

export function wordPhones(word) {
  const w = word.toLowerCase()
  const hit = LEX && LEX.get(w)
  if (hit) return { phones: parsePhones(hit), source: 'lexicon' }
  return { phones: letterToSound(w), source: 'rules' }
}

// Text -> [{ words: [{ text, phones, func, source }], end }]
export function textToPhrases(text) {
  const t = text.replace(/\d+/g, (d) => ' ' + numberWords(d) + ' ').replace(/[‘’]/g, "'")
  const phrases = []
  let words = []
  const tokens = t.match(/[A-Za-z']+|[.,;:!?]|\S/g) || []
  for (const tok of tokens) {
    if (/^[.,;:!?]$/.test(tok)) {
      if (words.length) phrases.push({ words, end: tok === ';' || tok === ':' ? ',' : tok })
      words = []
      continue
    }
    if (!/[A-Za-z]/.test(tok)) continue
    const clean = tok.replace(/^'+|'+$/g, '')
    if (!clean) continue
    const { phones, source } = wordPhones(clean)
    if (phones.length) words.push({ text: clean, phones, func: FUNCTION_WORDS.has(clean.toLowerCase()), source })
  }
  if (words.length) phrases.push({ words, end: '.' })
  return phrases
}
