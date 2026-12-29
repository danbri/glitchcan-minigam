// The three other persons, 30 texts: sha256 of the samples.  node same.mjs <root with geckopeach/>
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const { renderer } = await import(process.argv[2] + '/geckopeach/tools/new-voice-render.mjs')
const T = Object.entries(JSON.parse(readFileSync('/home/user/wt-pulse/geckopeach/research/newlive-20261229/texts.json')))
const r = await renderer('new')
const old = { length: 0.8125, throat: 0.906, larynx: 1.3, reach: 0.85, pitch: 1.7, soft: 3, gain: -7.5 }
T.forEach(([id, [t]], i) => {
  for (const o of [{ folds: 'none' }, { folds: 'breath' }, { folds: 'full', person: 'lower' }, { folds: 'breath', person: 'higher' }, { folds: 'breath', person: old }, ...(i % 3 ? [] : [{ folds: 'soft', rate: 1.15, pitch: 0.85 }, { folds: 'soft', person: 'lower' }, { folds: 'none', person: 'higher' }])])
    console.log(id, JSON.stringify(o), createHash('sha256').update(new Uint8Array(r.say(t, o).sound.buffer)).digest('hex').slice(0, 16))
})
