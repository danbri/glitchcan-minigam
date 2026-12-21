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

// Variants of a word kept from CMUdict: "word", "word(2)", "word(3)" ...
export function wordVariants(word) {
  const w = word.toLowerCase()
  const out = []
  if (!LEX || !LEX.has(w)) return out
  out.push(LEX.get(w))
  for (let k = 2; LEX.has(`${w}(${k})`); k++) out.push(LEX.get(`${w}(${k})`))
  return out
}

// ---- Context rules: homographs, then weak forms of function words. ----
// Simple word-class guesses from the neighbouring words only; no tagger.
// The limits are listed in the geckopeach skill, "Front end".
const wordSet = (s) => new Set(s.split(' '))
const VOWEL_P = /^(AA|AE|AH|AO|AW|AY|EH|ER|EY|IH|IY|OW|OY|UH|UW)$/
// Before a verb (base form): to, modals, do, subject pronouns, please.
const VERB_CUE = wordSet("to will would can could shall should may might must do does did don't doesn't didn't won't can't couldn't wouldn't shouldn't i we you they please let's i'll we'll you'll they'll he'll she'll")
// Before a noun or adjective: determiners, possessives, prepositions, be, degree words.
const NOUN_CUE = wordSet('a an the this that these those my your his her its our their some any no every each of in on at by for with from into about without under over is was are were be been being am very so too more most quite')
// A following object makes a verb (transitive) reading likely.
const OBJECT_CUE = wordSet('the a an it them him her me us this that these those my your his our their')
const BE_HAVE = wordSet("have has had having was were been be is are being am i've we've you've they've widely well")
// Words whose noun/adjective and verb differ in stress (CMUdict has both).
const STRESS_SHIFT = wordSet('perfect record present object content produce permit project subject conduct contract increase decrease desert refuse progress conflict export import insult rebel suspect address convert defect extract torment transport upset survey contest combat compound contrast digest escort impact insert invite perfume protest recall refund reject relay segment transfer')
// Adjectives that take final stress, unlike the noun (content: con-TENT, "I am content").
const ADJ_FINAL = wordSet('content')

const primaryIndex = (ph) => {
  let v = 0
  for (const x of ph) {
    if (!VOWEL_P.test(x.p)) continue
    if (x.stress === 1) return v
    v++
  }
  return -1
}
// The variant whose primary stress is first (noun) or later (verb).
function byStress(word, wantFirst) {
  for (const v of wordVariants(word)) {
    const ph = parsePhones(v)
    const i = primaryIndex(ph)
    if (i >= 0 && (i === 0) === wantFirst) return ph
  }
  return null
}

// Each rule returns phones, or null to keep the dictionary's first entry.
// ctx: { prev, next (lower case or ''), initial (first word of the phrase) }
const HOMOGRAPH = {
  read: ({ prev, initial }) => {
    if (VERB_CUE.has(prev)) return 'R IY1 D'
    if (BE_HAVE.has(prev)) return 'R EH1 D'
    if (initial) return 'R IY1 D' // imperative: "Read verse out loud"
    return 'R EH1 D' // narrative past, CMUdict's first
  },
  live: ({ prev, next }) => {
    if (wordSet('a an the is are was were be very').has(prev)) return 'L AY1 V'
    if (wordSet('music show broadcast wire coverage stream audience bait ammunition').has(next)) return 'L AY1 V'
    return 'L IH1 V'
  },
  lead: ({ prev, next }) => {
    if (prev === 'of' || wordSet('pipe pipes paint pencil pencils poisoning weight weights shot').has(next)) return 'L EH1 D'
    return 'L IY1 D'
  },
  wind: ({ prev, next, initial }) => ((VERB_CUE.has(prev) || initial) && (OBJECT_CUE.has(next) || next === 'up') ? 'W AY1 N D' : 'W IH1 N D'),
  tear: ({ prev, next, initial }) =>
    VERB_CUE.has(prev) || initial || wordSet('up down apart off open into out through it them').has(next) ? 'T EH1 R' : 'T IH1 R',
  close: ({ prev, next, initial }) => {
    if (wordSet('to by').has(next) || wordSet('is are was were be very so too quite more most').has(prev)) return 'K L OW1 S'
    if (VERB_CUE.has(prev) || initial || OBJECT_CUE.has(next) || wordSet('the').has(prev)) return 'K L OW1 Z'
    return 'K L OW1 S'
  },
  use: ({ prev }) => (NOUN_CUE.has(prev) && !BE_HAVE.has(prev) ? 'Y UW1 S' : 'Y UW1 Z'),
}

function chooseHomograph(word, ctx) {
  const w = word.toLowerCase()
  if (HOMOGRAPH[w]) {
    const r = HOMOGRAPH[w](ctx)
    return r ? parsePhones(r) : null
  }
  if (STRESS_SHIFT.has(w) && wordVariants(w).length > 1) {
    const { prev, next } = ctx
    let verb = false
    if (VERB_CUE.has(prev)) verb = true
    else if (NOUN_CUE.has(prev)) verb = ADJ_FINAL.has(w) && BE_HAVE.has(prev)
    else verb = OBJECT_CUE.has(next) && !ctx.initial
    return byStress(w, !verb)
  }
  return null
}

// ---- Weak forms (per language). ----
// A function word that is unstressed in context takes its weak form: a reduced vowel (schwa, or /I/), and the
// planner then also makes it short, quiet and unaccented (stress 0 + FUNCTION_WORDS). The table is data per
// language; the context rule in applyContext() reads only its fields, so another language adds a table, not code.
// Fields: forms {word: phones | [before a consonant, before a vowel]}; when {word: condition name}, a word with a
// condition is weak only when it holds; nounAfter: after these words the word is a noun ("a can of"), strong;
// coord: before these words the word is coordinated ("to and from"), strong. Every language: the last word of a
// phrase (stranded preposition, "what was it for"; phrase-final auxiliary, "yes it was") and a word written in
// capitals (contrastive stress: "it WAS") keep the strong (dictionary) form.
// Record and measurements: the geckopeach skill, "Weak forms"; docs/geckopeach-errors-20261215.md, "Weak forms".
export const FRONT_KNOBS = {
  weakForms: 1, // 1: use WEAK_FORMS in running speech (textToPhrases opts.weakForms overrides); on since 2026-12-16
  lang: 'en',
  // Table words that keep the strong form everywhere (measured, 2026-12-16; docs/geckopeach-errors-20261215.md,
  // "Weak forms"): "to" (weak T AH0 was lost or heard as "the"/"as": 7 of 28 Parakeet errors), "and" (the source's
  // weak form before a consonant drops /d/), the r-coloured forms her for were are your (the planner's reduction
  // takes the r-colour out of a reduced ER: F3 1740 -> 2390 Hz, man; VOWEL_KNOBS.erReduce, open).
  weakOff: 'to and her for were are your',
  // Function words (2026-12-21; skill "Function words"): these words take the table's `strong` form when they start a
  // phrase. '' = off. CMU ARCTIC bdl's phrase-initial "a" is a full [V] (F1 627, F2 1263 Hz, 3.7 dB louder than the
  // engine's weak one), and the judges heard the engine's weak phrase-initial "a" as "the" in 46 of 112 cases (man).
  initStrong: '',
}
const VOWEL_START = (ph) => !!ph && VOWEL_P.test(ph.p)
export const WEAK_FORMS = {
  en: {
    // Source: P. Roach, English Phonetics and Phonology, 4th ed. (CUP 2009), ch. 12 "Weak forms": the list of
    // words with weak forms and the rules for strong forms (phrase-final, contrastive, coordinated, cited). The
    // weak vowels agree with A. Cruttenden, Gimson's Pronunciation of English, 8th ed. (2014), 10.6.3, and with
    // J. C. Wells, Longman Pronunciation Dictionary, 3rd ed. (2008), entries of these words. Written in CMUdict
    // (General American) symbols: schwa AH0, r-coloured schwa ER0, /I/ IH0. h is kept (Roach: h is dropped
    // only inside a phrase and not always; kept here for intelligibility).
    // Left out on purpose: he, she, we, you, me (Roach: weak forms only shorten /i: u:/; the planner would
    // centralise them and CMU ARCTIC bdl does not, skill "Prominence"); words that have no weak form in Roach's
    // list (in, on, is, it, will, would, by, with, my, its, their, be, been).
    forms: {
      a: 'AH0', an: 'AH0 N', the: ['DH AH0', 'DH IY0'], and: ['AH0 N', 'AH0 N D'], but: 'B AH0 T',
      that: 'DH AH0 T', than: 'DH AH0 N',
      his: 'HH IH0 Z', her: 'HH ER0', your: 'Y ER0', him: 'HH IH0 M', them: 'DH AH0 M', us: 'AH0 S',
      at: 'AH0 T', for: 'F ER0', from: 'F R AH0 M', of: 'AH0 V', to: ['T AH0', 'T UW0'], as: 'AH0 Z',
      some: 'S AH0 M', there: 'DH ER0',
      can: 'K AH0 N', could: 'K AH0 D', have: 'HH AH0 V', has: 'HH AH0 Z', had: 'HH AH0 D',
      shall: 'SH AH0 L', should: 'SH AH0 D', must: ['M AH0 S', 'M AH0 S T'], do: ['D AH0', 'D UW0'], does: 'D AH0 Z',
      am: 'AH0 M', are: 'ER0', was: 'W AH0 Z', were: 'W ER0',
    },
    // Roach: "that" is weak as a conjunction or relative, never as a demonstrative; "there" only as existential
    // "there"; "some" as a quantity before a noun, not "some of" or "some (= certain)"; have/has/had and do/does
    // only as auxiliaries.
    when: {
      that: 'clause', there: 'existential', some: 'quantity',
      have: 'perfect', has: 'perfect', had: 'perfect', do: 'question', does: 'question',
    },
    // Strong forms used by FRONT_KNOBS.initStrong (Roach 2009 ch. 12: strong "a" is /eI/ or /V/; /V/ = AH1, as bdl).
    strong: { a: 'AH1' },
    nounAfter: 'a an the',
    coord: 'and or',
    conditions: {
      // "said that the", "so that he": a subject follows.
      clause: ({ i, next }) => i > 0 && wordSet('the a an he she it they we i you there his her my our their this these those some no').has(next),
      existential: ({ next }) => wordSet('is are was were will would can could may might must should has have had seems seem be').has(next),
      quantity: ({ i, next }) => i > 0 && !wordSet('of one more other others').has(next),
      // A past participle follows (or an adverb before it): "has been", "had gone", "have just".
      perfect: ({ next }) => /(ed|en|wn|ne)$/.test(next) || wordSet('been got made said come become run put had left lost found heard kept told sent brought bought thought taught caught sold built held won read cut set let hit not never just already always also ever').has(next),
      question: ({ next }) => wordSet('i you we they he she not').has(next),
    },
  },
}

// The weak forms of one phrase. words: [{text, phones, ...}]; marks a changed word w.weak = true.
function applyWeakForms(words, lang) {
  const T = WEAK_FORMS[lang]
  if (!T) return
  const lw = words.map((w) => w.text.toLowerCase())
  const nounAfter = wordSet(T.nounAfter || ''), coord = wordSet(T.coord || ''), off = wordSet(FRONT_KNOBS.weakOff || '')
  const init = wordSet(FRONT_KNOBS.initStrong || '')
  words.forEach((w, i) => {
    if (i === 0 && init.has(lw[i]) && T.strong?.[lw[i]]) return void (w.phones = parsePhones(T.strong[lw[i]]))
    const weak = T.forms[lw[i]]
    if (!weak || off.has(lw[i]) || i === words.length - 1) return // last word of the phrase: strong
    if (w.text.length > 1 && w.text === w.text.toUpperCase()) return // written in capitals: contrastive, strong
    if (nounAfter.has(lw[i - 1]) || coord.has(lw[i + 1])) return
    const cond = T.when && T.when[lw[i]]
    if (cond && !T.conditions[cond]({ i, prev: lw[i - 1] || '', next: lw[i + 1] })) return
    const form = Array.isArray(weak) ? weak[VOWEL_START(words[i + 1].phones[0]) ? 1 : 0] : weak
    w.phones = parsePhones(form)
    w.weak = true
  })
}

function applyContext(words, opts) {
  const lw = words.map((w) => w.text.toLowerCase())
  if (opts.homographs !== false) words.forEach((w, i) => {
    if (w.source !== 'lexicon') return
    const ph = chooseHomograph(lw[i], { prev: lw[i - 1] || '', next: lw[i + 1] || '', initial: i === 0 })
    if (ph && ph.length) (w.phones = ph), (w.source = 'lexicon:context')
  })
  const weak = opts.weakForms ?? FRONT_KNOBS.weakForms > 0
  if (weak) applyWeakForms(words, opts.lang || FRONT_KNOBS.lang)
  return words
}

// Text -> [{ words: [{ text, phones, func, weak, source }], end }]
// opts: { homographs: false } turns the homograph rules off; { weakForms: true|false } overrides FRONT_KNOBS.weakForms;
// { lang } picks the WEAK_FORMS table (default FRONT_KNOBS.lang).
export function textToPhrases(text, opts = {}) {
  const t = text.replace(/\d+/g, (d) => ' ' + numberWords(d) + ' ').replace(/[‘’]/g, "'")
  const phrases = []
  let words = []
  const tokens = t.match(/[A-Za-z']+|[.,;:!?]|\S/g) || []
  for (const tok of tokens) {
    if (/^[.,;:!?]$/.test(tok)) {
      if (words.length) phrases.push({ words: applyContext(words, opts), end: tok === ';' || tok === ':' ? ',' : tok })
      words = []
      continue
    }
    if (!/[A-Za-z]/.test(tok)) continue
    const clean = tok.replace(/^'+|'+$/g, '')
    if (!clean) continue
    const { phones, source } = wordPhones(clean)
    if (phones.length) words.push({ text: clean, phones, func: FUNCTION_WORDS.has(clean.toLowerCase()), source })
  }
  if (words.length) phrases.push({ words: applyContext(words, opts), end: '.' })
  return phrases
}
