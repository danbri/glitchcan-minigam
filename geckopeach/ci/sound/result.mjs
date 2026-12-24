// result.json and the clips of one leg (contract: ../README.md).   node result.mjs <out>
// The clips: 48 kHz wav of the page's engine -> mp3, one loudness for all (EBU R128, two steps: measure, then one constant gain, at most 1.5 dB under full scale).
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
const out = process.argv[2], json = (f) => (existsSync(`${out}/${f}`) ? JSON.parse(readFileSync(`${out}/${f}`)) : null)
const t = json('train.json'), m = json('measure.json') ?? {}, notes = []
const last = [...t.hist].reverse().find((h) => h.V), mean = (names, k) => +(names.reduce((s, n) => s + last.V[n][k], 0) / names.length).toFixed(4)
const four = ['bdl', 'rms', 'slt', 'clb'], measures = {}
if (last) Object.assign(measures, { heldout_spectral: mean(four, 0), heldout_hubert: mean(four, 1), heldout_spectral_ten: mean(Object.keys(last.V), 0) })
Object.assign(measures, m)
const right = [...t.hist].reverse().find((h) => h.right)?.right
if (right) measures.discriminators_right = +(right.reduce((a, b) => a + b, 0) / right.length).toFixed(3)
measures.steps_per_hour = Math.round((t.steps_leg / Math.max(1, t.seconds_leg)) * 3600)
let clips = 0
if (existsSync(out + '/wav')) {
  for (const f of readdirSync(out + '/wav').filter((f) => f.endsWith('.wav'))) {
    try {
      const wav = `${out}/wav/${f}`, r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', wav, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr
      const s = r.slice(r.lastIndexOf('Summary:')), I = +/I:\s+(-?[\d.]+) LUFS/.exec(s)[1], P = +/Peak:\s+(-?[\d.]+) dBFS/.exec(s)[1], gain = Math.min(-20 - I, -1.5 - P)
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-af', `volume=${gain.toFixed(2)}dB`, '-ac', '1', '-b:a', '96k', `${out}/clips/${f.replace('.wav', '.mp3')}`]); clips++
    } catch (e) { notes.push(`clip ${f}: ${String(e.message).slice(0, 80)}`) }
  }
  rmSync(out + '/wav', { recursive: true })
}
if (!clips) notes.push('no clips in this leg')
if (t.slow) notes.push('the rate of the discriminators was lowered one time')
if (t.back) notes.push('the training went back one time because the loss was not finite')
writeFileSync(out + '/result.json', JSON.stringify({ kind: 'sound', arm: t.arm, seed: t.seed, leg: t.leg, step: t.step, hours: t.hours, measures, stopped: t.stopped, notes: notes.join('; ') }, null, 1))
console.log(readFileSync(out + '/result.json', 'utf8'))
