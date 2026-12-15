// Front-end audit: Geckopeach's text-to-phone output (src/g2p.js) against eSpeak NG's, and front-end swap renders.
//   node geckopeach/tools/frontend-audit.mjs <outdir>            # audit only: <outdir>/audit.json, summary on stdout
//   node geckopeach/tools/frontend-audit.mjs <outdir> --render   # also writes the four swap conditions as WAVs
//   ... --render --only gecko-own                                  # only the named conditions (comma list)
//   ... --off weakForms,homographs                                 # turn g2p.js context rules off (A/B)
//   python3 -I geckopeach/tools/frontend-score.py <outdir>       # Whisper WER per condition
// Conditions: gecko-own (our phones, our tract), gecko-espeak (eSpeak's phones, our planner and tract),
// espeak-own (eSpeak native), espeak-gecko (our phones spoken by eSpeak through [[...]] phoneme input).
// Sentences: TRAIN and HELDOUT of tools/tune.py; words: LISTS of tools/intelligibility.mjs.
// Needs espeak-ng and python3. Results and method: docs/geckopeach-control-model-20261215.md.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadLexicon, textToPhrases, wordPhones } from '../src/g2p.js'
import { plan } from '../src/planner.js'
import { renderScore } from '../src/engine.js'
import { VOICES, vowelsFor } from '../src/voices.js'
import { writeWav } from './analysis.mjs'

const offI = process.argv.indexOf('--off')
const G2P = offI < 0 ? {} : Object.fromEntries(process.argv[offI + 1].split(',').map((k) => [k, false]))
const here = (p) => fileURLToPath(new URL(p, import.meta.url))
loadLexicon(readFileSync(here('../data/cmudict.txt'), 'utf8'))
const vowelTable = JSON.parse(readFileSync(here('../data/vowels.json'), 'utf8'))

// eSpeak NG en-us phoneme names (as printed by -x) to ARPAbet. A vowel gets its stress from the ' or , mark.
const E2A = {
  0: 'AA', 3: 'ER', '3:': 'ER', '@': 'AH', '@2': 'AH', 'A@': 'AA R', 'A:': 'AA', D: 'DH', E: 'EH', I: 'IH', 'I#': 'IH', I2: 'IH',
  N: 'NG', O2: 'AA', 'O:': 'AO', O: 'AO', 'O@': 'AO R', OI: 'OY', S: 'SH', T: 'TH', U: 'UH', V: 'AH', Z: 'ZH', a: 'AE', 'a#': 'AH',
  aI: 'AY', aI3: 'AY ER', 'aI@': 'AY ER', aU: 'AW', aa: 'AE', b: 'B', d: 'D', dZ: 'JH', 'e@': 'EH R', eI: 'EY', f: 'F', g: 'G', h: 'HH',
  i: 'IY', 'i:': 'IY', 'i@': 'IH R', 'i@3': 'IH R', 'U@': 'UH R', j: 'Y', k: 'K', l: 'L', m: 'M', n: 'N', 'n-': 'AH N', 'l-': 'AH L',
  'o@': 'AO R', oU: 'OW', p: 'P', r: 'R', 'r-': 'R', s: 'S', t: 'T', 't#': 'T', tS: 'CH', 'u:': 'UW', v: 'V', w: 'W', z: 'Z',
}
const VOW = /^(AA|AE|AH|AO|AW|AY|EH|ER|EY|IH|IY|OW|OY|UH|UW)$/
const A2E = {
  AA: 'A:', AE: 'a', AO: 'O:', IY: 'i:', AW: 'aU', AY: 'aI', EH: 'E', EY: 'eI', IH: 'I', OW: 'oU', OY: 'OI', UH: 'U', UW: 'u:',
  B: 'b', CH: 'tS', D: 'd', DH: 'D', F: 'f', G: 'g', HH: 'h', JH: 'dZ', K: 'k', L: 'l', M: 'm', N: 'n', NG: 'N', P: 'p', R: 'r',
  S: 's', SH: 'S', T: 't', TH: 'T', V: 'v', W: 'w', Y: 'j', Z: 'z', ZH: 'Z',
}

const espeakX = (text) => execFileSync('espeak-ng', ['-q', '-x', '--sep=_', '-v', 'en-us', text], { encoding: 'utf8' }).trim()

// One eSpeak token ("p_'0_t") to [{p, stress}].
function espeakToken(tok) {
  const out = []
  for (let ph of tok.split('_')) {
    let stress = null
    if (ph.includes("'")) stress = 1
    else if (ph.includes(',')) stress = 2
    ph = ph.replace(/[',;:?]/g, (c) => (c === ':' ? ':' : ''))
    if (ph === '' || ph === ':') continue
    const a = E2A[ph]
    if (!a) throw new Error('unmapped eSpeak phoneme ' + ph + ' in ' + tok)
    for (const p of a.split(' ')) out.push({ p, stress: VOW.test(p) ? (stress ?? (p === 'ER' && ph === '3' ? 0 : 0)) : null })
  }
  return out
}
const espeakPhones = (text) => espeakX(text).split(/\s+/).filter(Boolean).map(espeakToken)
const str = (ph, stress = true) => ph.map((x) => x.p + (stress && x.stress !== null ? x.stress : '')).join(' ')

function editOps(a, b) {
  const n = a.length, m = b.length
  const d = Array.from({ length: n + 1 }, (_, i) => [i, ...Array(m).fill(0)])
  for (let j = 1; j <= m; j++) d[0][j] = j
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[n][m]
}
const primary = (ph) => ph.filter((x) => x.stress !== null).findIndex((x) => x.stress === 1)

function sentencesOf() {
  const py = "import importlib.util,json,sys\ns=importlib.util.spec_from_file_location('t',sys.argv[1]);m=importlib.util.module_from_spec(s)\nsys.dont_write_bytecode=True;s.loader.exec_module(m)\nprint(json.dumps({'train':m.TRAIN,'heldout':m.HELDOUT}))"
  return JSON.parse(execFileSync('python3', ['-I', '-B', '-c', py, here('./tune.py')], { encoding: 'utf8' }))
}

// Phrases (as textToPhrases makes them) with each phrase's phones replaced by eSpeak's for the same span of text.
function espeakPhrases(text) {
  const parts = text.match(/[^.,;:!?]+[.,;:!?]?/g) || [text]
  const phrases = []
  for (const part of parts) {
    if (!/[A-Za-z0-9]/.test(part)) continue
    const toks = espeakPhones(part)
    const words = toks.map((phones) => ({ text: '?', phones, func: !phones.some((x) => x.stress === 1), source: 'espeak' }))
    const end = /[.,;:!?]$/.test(part.trim()) ? part.trim().slice(-1) : '.'
    if (words.length) phrases.push({ words, end: end === ';' || end === ':' ? ',' : end })
  }
  return phrases
}

// Our phones as eSpeak phoneme input.
function geckoAsEspeak(text) {
  return textToPhrases(text)
    .map((ph) => '[[' + ph.words.map((w) => w.phones.map((x) => {
      if (x.stress === null) return A2E[x.p]
      const mark = x.stress === 1 ? "'" : x.stress === 2 ? ',' : ''
      const v = x.p === 'AH' ? (x.stress === 0 ? '@' : 'V') : x.p === 'ER' ? (x.stress === 0 ? '3' : '3:') : x.p === 'IY' && x.stress === 0 ? 'i' : A2E[x.p]
      return mark + v
    }).join('')).join(' ') + ']]' + (ph.end === '?' ? '?' : ph.end === ',' ? ',' : '.'))
    .join(' ')
}

const out = process.argv[2]
if (!out) throw new Error('usage: frontend-audit.mjs <outdir> [--render]')
mkdirSync(out, { recursive: true })
const S = sentencesOf()
const LISTS = (await import('./intelligibility.mjs')).LISTS

// Per-word audit (word in isolation for both front ends).
const words = new Map()
for (const [set, list] of [...Object.entries(S), ...Object.entries(LISTS).map(([k, v]) => ['words:' + k, v.map((w) => w + '.')])]) {
  for (const sent of list) {
    for (const ph of textToPhrases(sent)) for (const w of ph.words) {
      const key = w.text.toLowerCase()
      if (!words.has(key)) words.set(key, { word: key, sets: new Set(), source: w.source, func: w.func, ours: w.phones })
      words.get(key).sets.add(set)
    }
  }
}
for (const w of words.values()) {
  const e = espeakPhones(w.word).flat()
  w.espeak = e
  const a = w.ours.map((x) => x.p), b = e.map((x) => x.p)
  w.segEdits = editOps(a, b)
  w.stressDiff = !w.func && primary(w.ours) !== primary(e)
  w.sets = [...w.sets]
}
// Sentence-level phone error rate in context (eSpeak reduces function words in context, not in isolation).
const sent = []
let funcTokens = 0
let funcFull = 0
for (const [set, list] of Object.entries(S)) for (const s of list) {
  for (const w of textToPhrases(s, G2P).flatMap((p) => p.words)) if (w.func) (funcTokens++, w.phones.some((x) => x.stress > 0) && funcFull++)
  const ours = textToPhrases(s, G2P).flatMap((p) => p.words.flatMap((w) => w.phones))
  const esp = espeakPhrases(s).flatMap((p) => p.words.flatMap((w) => w.phones))
  const a = ours.map((x) => x.p), b = esp.map((x) => x.p)
  // Full vowels in function words where eSpeak has schwa (reduction missed).
  sent.push({ set, text: s, ours: str(ours), espeak: str(esp), per: editOps(a, b) / b.length, edits: editOps(a, b), n: b.length })
}
const all = [...words.values()]
const summary = {
  words: all.length,
  fromLexicon: all.filter((w) => w.source === 'lexicon').length,
  fromRules: all.filter((w) => w.source === 'rules').map((w) => w.word),
  segmentMismatch: all.filter((w) => w.segEdits > 0).map((w) => ({ word: w.word, ours: str(w.ours), espeak: str(w.espeak) })),
  contentStressMismatch: all.filter((w) => w.stressDiff).map((w) => w.word),
  functionWordsWithStressedVowel: `${funcFull} of ${funcTokens}`,
  sentencePER: sent.reduce((a, s) => a + s.edits, 0) / sent.reduce((a, s) => a + s.n, 0),
}
writeFileSync(join(out, 'audit.json'), JSON.stringify({ summary, words: all.map((w) => ({ ...w, ours: str(w.ours), espeak: str(w.espeak) })), sentences: sent }, null, 1))
console.log(JSON.stringify(summary, null, 1))

if (process.argv.includes('--render')) {
  const voice = VOICES.man
  const table = vowelsFor(vowelTable, voice)
  const oi = process.argv.indexOf('--only')
  const want = (c) => oi < 0 || process.argv[oi + 1].split(',').includes(c)
  const manifest = []
  for (const [set, list] of Object.entries(S)) list.forEach((s, i) => {
    const id = `${set}-${String(i).padStart(2, '0')}`
    for (const [cond, mk] of [['gecko-own', (t) => textToPhrases(t, G2P)], ['gecko-espeak', espeakPhrases]]) {
      if (!want(cond)) continue
      const phrases = mk(s)
      const audio = renderScore(plan(phrases, voice, table), voice, 48000)
      let pk = 1e-9
      for (const x of audio) pk = Math.max(pk, Math.abs(x))
      for (let k = 0; k < audio.length; k++) audio[k] *= 0.7 / pk
      const f = join(out, `${cond}-${id}.wav`)
      writeWav(f, audio, 48000)
      manifest.push({ cond, set, text: s, file: f })
    }
    if (want('espeak-own')) {
      const f1 = join(out, `espeak-own-${id}.wav`)
      execFileSync('espeak-ng', ['-v', 'en-us', '-w', f1, s])
      manifest.push({ cond: 'espeak-own', set, text: s, file: f1 })
    }
    if (want('espeak-gecko')) {
      const f2 = join(out, `espeak-gecko-${id}.wav`)
      execFileSync('espeak-ng', ['-v', 'en-us', '-w', f2, geckoAsEspeak(s)])
      manifest.push({ cond: 'espeak-gecko', set, text: s, file: f2, input: geckoAsEspeak(s) })
    }
  })
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 1))
  console.log(manifest.length, 'files')
}
