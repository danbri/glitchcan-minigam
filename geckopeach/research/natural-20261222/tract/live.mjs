// Control files (controls.py) through src/control-voice.js: the whole voice sample by sample, as an AudioWorklet does it (blocks of 128 samples).
//   node live.mjs <control dir> <out dir> [seed] [sample rate, 48000] ; writes wav and prints the CPU load
import { readFileSync, readdirSync, mkdirSync } from 'node:fs'
import { ControlVoice } from '../../../src/control-voice.js'
import { writeWav } from '../../../tools/analysis.mjs'
import { withVoice } from './values.mjs'
const [dir, out, seed = '7', rate = '48000'] = process.argv.slice(2); mkdirSync(out, { recursive: true }); let ms = 0, sec = 0
for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) withVoice(() => {
  const fs = +rate, c = JSON.parse(readFileSync(`${dir}/${f}`)), v = new ControlVoice(fs, c, +seed), y = new Float32Array(Math.round(c.dur * fs)), t = process.cpuUsage()
  for (let i = 0; i < y.length; i += 128) v.render(y, i, Math.min(128, y.length - i))
  const u = process.cpuUsage(t); ms += (u.user + u.system) / 1000; sec += c.dur
  if (!y.every(Number.isFinite)) throw new Error('not finite: ' + f)
  let p = 0; for (const x of y) p = Math.max(p, Math.abs(x)); if (p > 1) console.log(f, 'peak', p)
  writeWav(`${out}/${f.replace('.json', '.wav')}`, y, fs)
})
console.log(`${sec.toFixed(1)} s of sound, ${(sec * 1000 / ms).toFixed(1)} x real time, one core`)
