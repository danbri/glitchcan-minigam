// Test of glass.html in headless Chromium, and of its code.js and count.mjs.   node geckopeach/glass/test.mjs [folder for screenshots]
// The key and the rules here; the code, the order and the page in ../real/test-page.mjs.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { counter } from '../tools/lib-page.mjs'
import { testPage } from '../real/test-page.mjs'
import * as code from './code.js'
const { CLIPS, KINDS, lines, tally } = code
const HERE = fileURLToPath(new URL('.', import.meta.url))
const c = counter(), { ok } = c

const REC = HERE + '../research/glassvoice-20261229/blind/'
const [made, pick, check] = ['clips', 'pick', 'check'].map((n) => JSON.parse(readFileSync(`${REC}${n}.json`))), K = ['H', 'K', 'P', 'F', 'O', 'S', 'B']
ok(CLIPS.length === 14 && CLIPS.every((c) => made[c.file].id.slice(0, -1) === c.kind && pick[made[c.file].id].text === c.text), 'the key of the page is that of clips.json and pick.json, 14 clips')
ok(K.every((k) => CLIPS.filter((c) => c.kind === k).length === 2) && KINDS.map((k) => k.id).join() === K.join() && new Set(CLIPS.map((c) => c.text)).size === 14, 'seven kinds with two clips each, 14 different sentences')
const heardBefore = ['real', 'which', 'ladder'].map((n) => readFileSync(`${HERE}../${n}/key.js`, 'utf8')).join()
ok(CLIPS.every((c) => !heardBefore.includes(c.text)), 'no sentence of the three tests before')
ok(new Set(['H1', 'H2'].map((i) => pick[i].source)).size === 2, 'the two real readers are two persons')
const L = Object.values(made)
ok(Math.max(...L.map((c) => c.lufs)) - Math.min(...L.map((c) => c.lufs)) <= 0.2 && L.every((c) => Math.abs(c.lufs + 18.45) <= 0.1 && c.truePeakDb < -1.5), 'all clips have the loudness of real.html to 0.1 LU, no peak over -1.5 dB')
ok(L.every((c) => c.seconds >= 2 && c.seconds <= 5 && c.speech >= 1.3 && c.speech <= 4.2), 'each clip has 1.3 to 4.2 s of speech')
ok(CLIPS.every((c) => { const x = check[made[c.file].id]; return x.over_11500_dB <= -45 && x.before <= -90 && x.after <= -90 }), 'one band for all clips (11 kHz), silence at both ends')
ok(CLIPS.every((c) => existsSync(HERE + 'clips/' + c.file) && /^[a-z]{6}\.mp3$/.test(c.file) && !/^ID3|librivox|hifi|kokoro|glass|chimera|thomas|gecko|man3/i.test(readFileSync(HERE + 'clips/' + c.file).toString('latin1'))), 'no name and no tag of a file tells what the clip is')
// the answers for H K P F O S B
const rule = (f) => lines(tally(CLIPS.map((c) => f[K.indexOf(c.kind)]))).map((x) => x.rule).join(' ')
for (const [f, want, what] of [
  [[5, 5, 5, 5, 1, 1, 1], 'T2 G1 V4 L2', 'Glassvoice is a person, ours is a robot'],
  [[5, 5, 3, 3, 1, 1, 1], 'T2 G2 V4 L2', 'Glassvoice is in between, ours is a robot'],
  [[5, 5, 1, 1, 1, 1, 1], 'T2 G3 V4 L2', 'all physical voices are robots'],
  [[5, 5, 1, 1, 3, 3, 3], 'T2 G4 V4 L3', 'ours is nearer'],
  [[5, 5, 5, 1, 1, 1, 1], 'T2 G2 V4 L2', 'only one version of Glassvoice is a person'],
  [[5, 5, 1, 1, 1, 3, 3], 'T2 G4 V1 L3', 'the new sound helps with both rhythms'],
  [[5, 5, 2, 2, 1, 1, 3], 'T2 G3 V2 L3', 'the new sound helps only with the new rhythm'],
  [[5, 5, 2, 2, 1, 3, 1], 'T2 G3 V3 L3', 'only the new sound helps'],
  [[5, 5, 2, 2, 3, 1, 1], 'T2 G3 V5 L3', 'the training made it worse'],
  [[5, 5, 2, 2, 3, 1, 5], 'T2 G4 V6 L3', 'the answers about the training do not agree'],
  [[5, 5, 5, 5, 5, 5, 5], 'T2 G3 V4 L1', 'all are persons'],
  [[4, 3, 5, 5, 1, 1, 1], 'T2 G1 V4 L2', 'a mean of 3.5 is sufficient'],
  [[3, 3, 5, 5, 1, 1, 1], 'T1', 'the people and Kokoro are not heard as people: no result'],
  [[5, 5, 0, 5, 1, 1, 1], 'T2 - V4 L2', 'a missing answer gives no result for its part'],
  [[0, 5, 5, 5, 1, 1, 1], '-', 'no answer for a reader: no result'],
]) ok(rule(f) === want, `rule, ${what}: ${rule(f)}`)
{ // one low answer for a real reader does not stop the test (the fault of which.html)
  const low = lines(tally(CLIPS.map((c, i) => (i === 0 ? 1 : 'HK'.includes(c.kind) ? 5 : 1))))
  ok(low[0].rule === 'T2', 'one "Robot" for a real reader does not stop the test')
}
ok(/large one/.test(lines(tally(CLIPS.map((c) => ({ H: 5, K: 5, P: 4, F: 1 })[c.kind] || 1)))[1].text) && /small one/.test(lines(tally(CLIPS.map((c) => ({ H: 5, K: 5, P: 1, F: 4 })[c.kind] || 1)))[1].text), 'the nearer version of Glassvoice is named')
// every set of points that is possible: exactly one line for each question
let bad = 0, sets = 0
const points = [2, 3, 4, 5, 6, 7, 8, 9, 10], kind = (id, p) => ({ id, points: p, answers: [p >> 1, p - (p >> 1)], heard: 'middle' })
for (const P of points) for (const F of points) for (const O of points) for (const S of points) for (const B of points) for (const H of [2, 7, 10]) {
  const x = lines({ H: kind('H', H), K: kind('K', H), P: kind('P', P), F: kind('F', F), O: kind('O', O), S: kind('S', S), B: kind('B', B) }).map((y) => y.rule[0]).join('')
  bad += x !== (H === 2 ? 'T' : 'TGVL')
  sets++
}
ok(bad === 0, `${sets} sets of points: one line for each question`)
await testPage({ code, page: 'glass.html', key: 'geckospeach-glass-1', folder: HERE, old: 'GL4-XZ4N8-3NZZ9-FT06K', KNOWN: { H: 5, K: 5, P: 3, F: 2, O: 1, S: 1, B: 2 }, known: /T2: [^]*G2: [^]*V4: [^]*L2: /, tells: /glass|kokoro|rhythm|training|homepage|reader|our voice|throat/i, shots: process.argv[2], counter: c })
