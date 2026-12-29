// Level (LUFS), peak, clicks, silence with the rules of our training's judge (judge.mjs on the branch wip/geckospeach-ci).
//   node measure.mjs <judge.mjs> <out.json> <name>=<folder of WAV files> ...
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const [judge, out, ...sets] = process.argv.slice(2)
const { clicks, loudness } = await import(pathToFileURL(judge))
const all = {}
for (const set of sets) {
  const [name, dir] = set.split('=')
  const clips = {}
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.wav'))) {
    const b = readFileSync(`${dir}/${f}`)
    const x = Float32Array.from(new Int16Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + b.length)), (v) => v / 32768)
    let peak = 0
    for (const v of x) peak = Math.max(peak, Math.abs(v))
    const full = x.filter((v) => Math.abs(v) > 0.999).length
    clips[f.slice(0, -4)] = { ...loudness(`${dir}/${f}`), clicks: clicks(x), full }
  }
  all[name] = clips
  const v = Object.values(clips)
  console.log(name, v.length, 'clips; mean LUFS', (v.reduce((s, c) => s + c.lufs, 0) / v.length).toFixed(1), 'highest peak dBFS', Math.max(...v.map((c) => c.peak)), 'clicks', v.reduce((s, c) => s + c.clicks, 0), 'in', v.filter((c) => c.clicks).length, 'clips; samples at the limit', v.reduce((s, c) => s + c.full, 0))
}
writeFileSync(out, JSON.stringify(all, null, 1))
