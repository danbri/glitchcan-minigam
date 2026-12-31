// Our engine with exchanged parts of the text side.
//   node arms.mjs <page> <woman|man> <own.json> <parts.json of parts.py> <teacher in.json (inputs.py, stops.py) or -> <out> <noises 1,2,3,4> <arm,arm,...> [ids] [KEEP48=1: also <id>.48.wav]
// An arm: <picture>-<lengths><melody><levels>[b][s]. picture: N the network T, T the true picture (Kokoro with these parts), S as T, with the closings and the stops of the teacher's sound, C only her closings, Q only her stops.
// Sources: t, o, x, r, h as in parts.py. b: the voice goes on and off by our rule although the melody is not ours; v: it goes on and off as the teacher does it although the melody is ours.
// Writes <out>/<arm>/<noise>/<id>.wav, 16 kHz, moved by the delay of the engine.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { load, PERSONS, byRule, levelsOf, setParts, ownParts, timeOf, third, wav } from './lib.mjs'
const [page, who, ownFile, partsFile, teacherFile, out, noiseList, arms, ids = ''] = process.argv.slice(2)
const read = (f) => (f === '-' ? {} : JSON.parse(readFileSync(f)))
const [OWN, PARTS, TEACHER] = [ownFile, partsFile, teacherFile].map(read)
const e = await load(page)
const { person, late } = PERSONS[who]
const noises = noiseList.split(',').map(Number)
let set = null
for (const arm of arms.split(',')) {
  const [, picture, l, m, v, more] = /^([NTSCQ])-(.)(.)(.)(.*)$/.exec(arm)
  let [n, ms, sound] = [0, 0, 0]
  for (const [id, own] of Object.entries(OWN)) {
    if (ids && !ids.split(',').includes(id)) continue
    if (existsSync(`${out}/${arm}/${noises.at(-1)}/${id}.wav`)) continue
    const [d, K] = [TEACHER[id], PARTS[id]]
    if (!d && 'SCQ'.includes(picture)) continue
    set ||= setParts(e, person, own.text)
    const mine = (k) => own[k === l ? k : `${k}@${l}`]
    const ofRule = (k) => 'ohw'.includes(k)
    // Numbers of Kokoro for these lengths: any key with the same lengths, and the same melody or levels.
    const with_ = (test) => { const k = Object.keys(K).find((k) => k.length === 3 && k[0] === l && test(k)); if (!k) throw new Error(`${arm}: no parts`); return K[k] }
    const base = ofRule(l) ? mine(l) : with_(() => true)
    const { phones, duration } = base
    const byHer = ofRule(m) ? null : byRule(with_((k) => k[1] === m).hz, duration)
    const closings = byHer ? byHer.closings : mine(m).closings
    let voiced = byHer ? byHer.voiced : mine(m).voiced
    if (more.includes('b')) voiced = mine('o').voiced
    if (more.includes('v')) voiced = byRule(with_((k) => k[1] === 't').hz, duration).voiced
    const levels = ofRule(v) ? mine(v).levels : levelsOf(e.VOWELS, phones, with_((k) => k[2] === v).en)
    const parts = { phones, duration, closings, voiced, levels, picture: picture === 'N' ? null : K[l + m + v].picture }
    if ('SC'.includes(picture)) parts.closings = d.gci
    if ('SQ'.includes(picture)) parts.stops = d.stops
    const began = performance.now()
    set(parts)
    const all = e.sayAll(own.text, { person }, noises)
    set(null)
    ms += performance.now() - began
    all.forEach((x, k) => {
      const y = third(x)
      const z = new Float32Array(Math.min(y.length - late, Math.floor(duration * 16000)))
      z.set(y.subarray(late, late + z.length))
      mkdirSync(`${out}/${arm}/${noises[k]}`, { recursive: true })
      writeFileSync(`${out}/${arm}/${noises[k]}/${id}.wav`, wav(z, 16000))
      sound += x.length / 48
    })
    n++
  }
  console.log(who, arm, n, 'texts', (ms / sound || 0).toFixed(3), 'of real time')
}
