// Test of which.html in headless Chromium, and of its code.js and count.mjs.   node geckopeach/which/test.mjs [folder for screenshots]
// The key and the rules here; the code, the order and the page in ../real/test-page.mjs.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { counter } from '../tools/lib-page.mjs'
import { testPage } from '../real/test-page.mjs'
import * as code from './code.js'
const { CLIPS, KINDS, lines, tally } = code
const HERE = fileURLToPath(new URL('.', import.meta.url))
const c = counter(), { ok } = c

const REC = HERE + '../research/natural-20261222/which/'
const made = JSON.parse(readFileSync(REC + 'clips.json')), pick = JSON.parse(readFileSync(REC + 'pick.json')), check = JSON.parse(readFileSync(REC + 'check.json')), K = ['R', 'HH', 'HO', 'HX', 'OH', 'OO', 'K', 'P']
ok(CLIPS.length === 16 && CLIPS.every((c) => made[c.file].id.slice(0, -1) === c.kind && pick[made[c.file].id].text === c.text), 'the key of the page is that of clips.json and pick.json, 16 clips')
ok(K.every((k) => CLIPS.filter((c) => c.kind === k).length === 2) && KINDS.map((k) => k.id).join() === K.join() && new Set(CLIPS.map((c) => c.text)).size === 16, 'eight kinds with two clips each, 16 different sentences')
const heardBefore = ['real', 'ladder'].map((n) => readFileSync(`${HERE}../${n}/key.js`, 'utf8')).join()
ok(CLIPS.every((c) => !heardBefore.includes(c.text)), 'no sentence of the two tests before')
const L = Object.values(made)
ok(Math.max(...L.map((c) => c.lufs)) - Math.min(...L.map((c) => c.lufs)) <= 0.2 && L.every((c) => Math.abs(c.lufs + 18.45) <= 0.1 && c.truePeakDb < -1.5), 'all clips have the loudness of real.html to 0.1 LU, no peak over -1.5 dB')
ok(L.every((c) => c.seconds >= 2.4 && c.seconds <= 4 && c.speech >= 1.75 && c.speech <= 3.2), "each clip has 1.8 to 3.2 s of speech (one 1.76 by this measurement)")
ok(Object.values(check).every((c) => c.top_kHz <= 7.5 && c.before <= -90 && c.after <= -90), 'one band for all clips (7.3 kHz), silence at both ends')
ok(CLIPS.every((c) => existsSync(HERE + 'clips/' + c.file) && !/^ID3|bdl-|arctic|librivox|hifi|psola/i.test(readFileSync(HERE + 'clips/' + c.file).toString('latin1'))), 'no tag in a file names the clip')
// the answers for R HH HO HX OH OO K P
const rule = (f) => lines(tally(CLIPS.map((c) => f[K.indexOf(c.kind)]))).map((x) => x.rule).join(' ')
for (const [f, want, what] of [
  [[5, 5, 5, 5, 1, 1, 1, 5], 'T4 W1 K2', 'our sound and the engine are robots, our rhythm is a person'],
  [[5, 5, 1, 5, 5, 1, 5, 5], 'T4 W2 K3', 'only our rhythm is a robot'],
  [[5, 5, 1, 5, 1, 1, 5, 5], 'T4 W3 K1', 'both are robots, the engine is a person'],
  [[5, 5, 5, 5, 4, 2, 5, 5], 'T4 W4 K3', 'each part passes, both together do not'],
  [[5, 5, 5, 5, 5, 5, 5, 5], 'T4 W5 K3', 'all are persons'],
  [[5, 5, 3, 3, 1, 1, 1, 5], 'T3 W7 K2', 'the change alone costs: our rhythm stays open'],
  [[5, 5, 1, 3, 1, 1, 3, 5], 'T3 W3 K2', 'our rhythm is worse than that of another person'],
  [[5, 5, 1, 5, 4, 1, 3, 5], 'T4 W2 K2', 'a sound with 8 points passes'],
  [[5, 5, 1, 5, 3, 1, 5, 5], 'T4 W3 K1', 'a sound with 6 points is clearly under the recording'],
  [[4, 4, 1, 5, 3, 1, 5, 5], 'T4 W8 K1', 'a sound with 6 points against a recording with 8 is not clear'],
  [[4, 4, 3, 4, 3, 3, 3, 5], 'T4 W6 K4', 'no pattern'],
  [[5, 2, 1, 2, 1, 1, 5, 5], 'T2 W7 K1', 'the tool costs the person: only the sound can be read'],
  [[2, 2, 1, 2, 1, 1, 1, 5], 'T1', 'the real person is a robot: no result'],
  [[5, 5, 5, 5, 1, 1, 1, 2], 'T4 W1 K2 P0', 'strict answers for the other people'],
  [[5, 5, 5, 5, 1, 5, 5, 5], 'T4 W9 K1', 'our voice alone passes but our sound with a human rhythm does not: no part is named'],
  [[5, 2, 1, 2, 1, 5, 5, 5], 'T2 W9 K1', 'the same when the tool costs the person'],
  [[5, 5, 5, 5, 0, 1, 1, 5], 'T4 - -', 'a missing answer gives no result for its parts'],
  [[0, 5, 5, 5, 5, 5, 5, 5], '-', 'no answer for the recording: no result'],
]) ok(rule(f) === want, `rule, ${what}: ${rule(f)}`)
const first = (f) => lines(tally(CLIPS.map((c) => f[K.indexOf(c.kind)])))[1].text
ok(/The sound loses more/.test(first([5, 5, 3, 5, 1, 1, 1, 5])) && /rhythm and melody lose more/.test(first([5, 5, 1, 5, 3, 1, 1, 5])) && /not clear/.test(first([5, 5, 1, 5, 1, 1, 1, 5])), 'both are robots: the larger fall is named first, equal falls are not ordered')
ok(/not clear/.test(first([5, 5, 1, 3, 1, 1, 1, 5])), 'the sound is not called the larger fall only because the changed person was low already')
// every answer that is possible gives a list with a text for each line
let bad = 0
for (let i = 0; i < 20000; i++) bad += lines(tally(CLIPS.map(() => 1 + Math.floor(Math.random() * 5)))).some((x) => !x.rule || !x.text)
ok(bad === 0, '20,000 sets of answers by chance: each line has a rule and a text')
await testPage({ code, page: 'which.html', key: 'geckospeach-which-1', folder: HERE, old: 'GL3-MVN6B-2PSDM-J0ADC', KNOWN: { R: 5, HH: 5, HO: 2, HX: 4, OH: 1, OO: 1, K: 3, P: 4 }, known: /T4: [^]*W3: [^]*K2: /, tells: /rhythm|melody|homepage|reader|recording|real person|engine/i, shots: process.argv[2], counter: c })
