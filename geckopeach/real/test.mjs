// Test of real.html in headless Chromium, and of code.js and count.mjs.   NODE_PATH=<folder with playwright> node geckopeach/real/test.mjs [folder for screenshots]
// The key and the rules here; the code, the order and the page in test-page.mjs.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { counter } from '../tools/lib-page.mjs'
import { testPage } from './test-page.mjs'
import * as code from './code.js'
const { CLIPS, KINDS, lines, tally } = code
const HERE = fileURLToPath(new URL('.', import.meta.url))
const shots = process.argv[2]
const c = counter(), { ok } = c

const REC = HERE + '../research/natural-20261222/real/'
const made = JSON.parse(readFileSync(REC + 'clips.json')), pick = JSON.parse(readFileSync(REC + 'pick.json')), K = 'ABCDEF'.split('')
ok(CLIPS.length === 12 && CLIPS.every((c) => made[c.file].id[0] === c.kind && pick[made[c.file].id].text === c.text), 'the key of the page is that of clips.json and pick.json, 12 clips')
ok(K.every((k) => CLIPS.filter((c) => c.kind === k).length === 2) && KINDS.map((k) => k.id).join('') === 'ABCDEF' && new Set(CLIPS.map((c) => c.text)).size === 12, 'six kinds with two clips each, 12 different sentences')
const L = Object.values(made)
ok(Math.max(...L.map((c) => c.lufs)) - Math.min(...L.map((c) => c.lufs)) <= 0.2 && L.every((c) => c.lufs > -19 && c.truePeakDb < -1.5), 'all clips have the same loudness to 0.2 LU, no peak over -1.5 dB')
ok(L.every((c) => c.seconds >= 2 && c.seconds <= 5 && c.speech >= 1.8), 'each clip has 2 to 5 s')
ok(CLIPS.every((c) => !/ID3|bdl|arctic|librivox|edacc|kokoro/i.test(readFileSync(HERE + 'clips/' + c.file).toString('latin1'))), 'no tag in a file names the clip')
const rule = (f) => lines(tally(CLIPS.map((c) => f[K.indexOf(c.kind)]))).map((x) => x.rule).join(' ')
for (const [f, want, what] of [
  [[1, 5, 5, 5, 3, 1], 'R2 E2 F3', 'only the teacher is a robot'],
  [[1, 1, 5, 5, 5, 1], 'R3 E1 F3', 'the narrow band is a robot'],
  [[1, 1, 1, 1, 1, 1], 'R1 E3 F3', 'all are robots'],
  [[2, 2, 2, 5, 2, 2], 'R4 E3 F3', 'only the conversation is a person'],
  [[5, 5, 5, 5, 4, 2], 'R5 E1 F2', 'the teacher is a person, our voice is not'],
  [[3, 4, 5, 4, 5, 5], 'R6 E1 F1', 'no pattern'],
  [[5, 5, 5, 5, 5, 5], 'R5 E1 F1', 'all are persons'],
  [[0, 5, 5, 5, 5, 5], '- E1 -', 'a missing answer gives no result for its part'],
]) ok(rule(f) === want, `rule, ${what}: ${rule(f)}`)
await testPage({ code, page: 'real.html', key: 'geckospeach-real-2', folder: HERE, old: 'GL2-NZHSA-NASCN-B4VPM', KNOWN: { A: 1, B: 4, C: 5, D: 5, E: 3, F: 2 }, known: /R2: /, tells: /kokoro|neural|homepage|reader|conversation|real person/i, shots, counter: c })
