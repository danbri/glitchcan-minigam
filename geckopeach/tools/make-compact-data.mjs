// Makes the three data files of geckospeach.js (the compact engine, man 3 only) from the files of src/:
//   data/man3.bin   the weights of the networks and the examples, one signed byte for each value
//   data/man3.json  everything else that is a number of this voice, as text
//   data/words.txt  the dictionary: "automobile AO1 T AH M OW B IY2 L +s" (a vowel without a number has no stress;
//                   +s: the word with this ending too; "/": a noun and a verb with different stress)
//
//   node geckopeach/tools/make-compact-data.mjs
//
// Nothing is trained or rounded here. Test after each run: node geckopeach/tools/compact-check.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { VOICES, vowelsFor } from '../src/voices.js'
import { VOWEL_MS, VOWEL_KNOBS } from '../src/planner.js'
import * as phonemes from '../src/phonemes.js'
import { withValues } from '../src/voice-values.js'
import { loadLexicon, wordVariants, parsePhones } from '../src/g2p.js'

const data = new URL('../data/', import.meta.url)
const read = (f) => readFileSync(new URL(f, data))

// ---- Weights: { from, rows, cols, scale: one for each row } in the JSON file, the bytes in the binary file.
// A row makes one output of a layer.
const bytes = []
function matrix(rows, cols, scale, value) {
  const from = bytes.length
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) bytes.push(value(r, c) & 255)
  return { from, rows, cols, scale }
}

// The network of the mouth
const file = read('net-voices.bin')
const headLength = file.readUInt32LE(0)
const head = JSON.parse(file.subarray(4, 4 + headLength))
const man = head.voices.man
const layer = (key) => {
  const a = head.arrays[key]
  const values = new Int8Array(file.buffer, file.byteOffset + 4 + headLength + a.at, a.inputs * a.outputs)
  return { ...matrix(a.outputs, a.inputs, a.scale, (r, c) => values[r * a.inputs + c]), bias: man.bias[key] }
}
const emb = head.arrays.emb
const embFrom = file.byteOffset + 4 + headLength + emb.at
const embFloat = new Float32Array(file.buffer.slice(embFrom), 0, emb.inputs * emb.outputs)
const mouth = {
  phones: Object.fromEntries(head.phones.map((p, i) =>
    [p, Array.from({ length: emb.outputs }, (_, e) => embFloat[e * emb.inputs + i])])),
  outputs: head.outputs.map((name) => ({ name, range: head.range[name] })),
  first: layer('a'),
  around: layer('c'),
  second: layer('b'),
  last: { ...layer('o'), scale: head.arrays.o.scale.map((x) => 3 * x) }, // its output counts three times
  planGain: man.gain,
  pitch: man.pitch,
  mid: man.mid,
}

// The networks of the timing and the pitch: stored by inputs in the old file, by outputs here.
const prosody = JSON.parse(read('prosody-man.json'))
const signed = (b64) => new Int8Array(Uint8Array.from(Buffer.from(b64, 'base64')).buffer)
const turned = (q, bias) => {
  const d = signed(q.d)
  return { ...matrix(q.m, q.n, q.s, (r, c) => d[c * q.m + r]), bias }
}
const nets = (list) => list.map((w) => ({
  first: turned(w.a, w.ab),
  second: turned(w.b, w.bb),
  last: turned(w.o, w.ob),
  direct: turned(w.l, w.ob.map(() => 0)),
}))
const { bank, melody, dips, irr } = prosody
const real = signed(bank.r)
const marks = signed(bank.g)
const syllables = bank.len.reduce((a, b) => a + b)
const width = bank.s.length
const timing = {
  pause: nets(prosody.pause),
  pauseLength: nets(prosody.plen),
  length: nets(prosody.dur),
  pitch: nets(prosody.f0),
  melody: nets(melody.net),
  melodyMiddle: melody.med,
  melodyGain: melody.gain,
  ends: melody.ends,
  endShares: melody.kinds,
  wander: irr,
  examples: {
    sentences: bank.len,
    pitch: matrix(syllables, 4, bank.s.slice(3, 7), (r, c) => real[r * width + 3 + c]), // here a scale for each column
    signature: matrix(syllables, 2, undefined, (r, c) => marks[2 * r + c]),
  },
  dips: {
    scale: dips.s,
    real: Object.fromEntries(Object.entries(dips.real).map(([p, q]) => {
      const d = signed(q.d)
      return [p, { contexts: q.c, values: matrix(q.c.length, 5, undefined, (r, c) => d[5 * r + c]) }]
    })),
  },
}

// The vowels of the plan: shape [q0, q1, q2, q3, lipAp, lipLen], the shape near the end of the vowel, and the length (s)
// for [content word, function word] x [no stress, stress, second stress].
const table = vowelsFor(JSON.parse(read('vowels.json')), VOICES.man)
const { DUR } = phonemes
function seconds(p, func, stress) {
  let d = table[p]?.durMs ? (table[p].durMs * 0.69) / 1000 : DUR[p] / 1000
  if (stress === 0) d *= p === 'AH' || p === 'IH' ? 0.65 : 0.77
  if (stress === 2) d *= 0.85
  if (func) d *= 0.65
  const row = VOWEL_MS[p]
  const ms = row[func ? 2 : stress === 0 ? 1 : 0] ?? row[0] * 0.45
  const K = VOWEL_KNOBS
  const measured = Math.max(K.durFloor, ms / 1000) * K.durScale * (func ? K.durFunc : stress === 0 ? K.durUnstr : 1)
  return Math.exp((1 - K.durTable) * Math.log(d) + K.durTable * Math.log(measured))
}
const VOWEL_NAMES = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split(' ')
const vowels = withValues(VOICES.man, { VOWEL_MS, VOWEL_KNOBS, DUR }, () => Object.fromEntries(VOWEL_NAMES.map((p) => [p, {
  shape: table[p]?.p,
  late: table[p]?.p80,
  seconds: [0, 1].map((func) => [0, 1, 2].map((stress) => seconds(p, func, stress))),
}])))

const { sections, length, returnPhase, bar, floor, eq, breath, hiss, floorShape, pulse, burst } = man.voice
const colours = { microphone: eq, breath, hiss, room: floorShape }
const voice = {
  slices: sections * length, places: sections, returnPhase, humLevel: bar, roomLevel: floor, burst, pulse, colours,
}

const about = 'Made by geckopeach/tools/make-compact-data.mjs. A part with "from" is a matrix: its values are in man3.bin.'
const parts = { about, voice, mouth, vowels, timing, releases: man.release }
// One line for each entry of a part, so that a person can read it.
function lines(o, depth) {
  if (!depth || !o || typeof o !== 'object' || Array.isArray(o)) return JSON.stringify(o)
  const entries = Object.entries(o).filter(([, v]) => v !== undefined)
  return '{\n' + entries.map(([k, v]) => `${JSON.stringify(k)}: ${lines(v, depth - 1)}`).join(',\n') + '\n}'
}
writeFileSync(new URL('man3.json', data), lines(parts, 2) + '\n')
writeFileSync(new URL('man3.bin', data), Uint8Array.from(bytes))

// ---- The dictionary

// Nouns and verbs with the same letters and another stress (g2p.js, STRESS_SHIFT)
const SHIFT = new Set(('perfect record present object content produce permit project subject conduct contract increase decrease desert refuse ' +
  'progress conflict export import insult rebel suspect address convert defect extract torment transport upset survey contest combat ' +
  'compound contrast digest escort impact insert invite perfume protest recall refund reject relay segment transfer').split(' '))
const VOWEL = /^(AA|AE|AH|AO|AW|AY|EH|ER|EY|IH|IY|OW|OY|UH|UW)$/
loadLexicon(read('cmudict.txt').toString())
const short = (phones) => phones.map((q) => q.p + (q.stress || '')).join(' ')
const words = new Map()
for (const line of read('cmudict.txt').toString().split('\n')) {
  const word = line.split(' ')[0]
  if (!word || word.includes('(')) continue
  const all = wordVariants(word).map(parsePhones)
  let said = short(all[0])
  if (SHIFT.has(word) && all.length > 1) {
    const starts = (ph) => ph.filter((q) => VOWEL.test(q.p)).findIndex((q) => q.stress === 1)
    const noun = all.find((ph) => starts(ph) === 0) || all[0]
    const verb = all.find((ph) => starts(ph) > 0) || all[0]
    said = short(noun) + ' / ' + short(verb)
  }
  words.set(word, said)
}
// Regular endings: only where the result is the entry of the dictionary, phone by phone.
const { ENDINGS, addEnding } = await import('../geckospeach.js')
const endings = new Map()
const left = new Set(words.keys())
for (const [word, said] of words) {
  for (const e of ENDINGS) {
    const base = word.slice(0, -e.length)
    if (!word.endsWith(e) || base.length < 2 || !words.has(base) || words.get(base).includes('/')) continue
    if (addEnding(words.get(base), e) !== said) continue
    endings.set(base, [...(endings.get(base) || []), e])
    left.delete(word)
    break
  }
}
for (const base of endings.keys()) left.add(base) // a word that has endings keeps its own line
const entry = (w) => [w, words.get(w), ...(endings.get(w) || []).map((e) => '+' + e)].join(' ') + '\n'
const text = [...left].sort((a, b) => (a < b ? -1 : 1)).map(entry).join('')
writeFileSync(new URL('words.txt', data), text)

const size = (f) => {
  const b = read(f)
  return [f, b.length, gzipSync(b, { level: 9 }).length]
}
const show = (title, files) => {
  const rows = files.map(size)
  console.log(title)
  for (const [f, raw, gz] of [...rows, ['total', ...[1, 2].map((i) => rows.reduce((a, r) => a + r[i], 0))]]) {
    console.log(`  ${f.padEnd(20)} ${String(raw).padStart(8)} bytes, gzip ${String(gz).padStart(7)}`)
  }
}
show('Before', ['net-voices.bin', 'prosody-man.json', 'vowels.json', 'cmudict.txt'])
show('After', ['man3.bin', 'man3.json', 'words.txt'])
