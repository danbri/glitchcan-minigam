// formantsCPU and the sound of lucidleangoose/docs/studies/tonguegym/synth.js (the bare VoiceCore) are the same as in another checkout.   node core-same.mjs <other repo root>
const [other] = process.argv.slice(2)
const here = new URL('../../../..', import.meta.url).pathname
const out = []
for (const r of [other, here]) {
  const { VoiceCore } = await import(`${r}/geckopeach/src/tract-core.js`)
  const { formantsCPU } = await import(`${r}/geckopeach/src/transfer.js`)
  const { Speech } = await import(`${r}/lucidleangoose/docs/studies/tonguegym/synth.js`)
  let seed = 1
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const F = []
  for (let i = 0; i < 40; i++) F.push(...formantsCPU(Float64Array.from({ length: 44 }, () => 0.1 + 5 * rnd()), 48000, 3))
  const y = new Speech(48000)
  const o = new Float32Array(48000)
  // One second of body views: a vowel with three closures and releases (fields: synth.js pick).
  for (let k = 0; k < 200; k++) {
    const u = Math.abs(Math.sin(k / 12))
    const v = Float32Array.from({ length: 13 + 44 }, (_, i) => (i < 13 ? 0 : i > 45 && i < 52 ? 3 * u * u : 2 + rnd()))
    ;[v[0], v[2], v[4], v[5], v[6], v[7], v[8], v[9], v[10], v[11], v[12]] = [16, 800, 0.01, 0, 1, 110, 1, u < 0.1 ? 5e4 : 0, 1, u, 2]
    y.push(v)
    y.render(o.subarray(k * 240, (k + 1) * 240))
  }
  let e = 0
  for (const x of o) e += x * x
  out.push(JSON.stringify([F, Array.from(o.slice(0, 48000))]), e)
}
console.log(out[0] === out[2] ? `same: 40 tubes, 1 s of sound (energy ${out[1].toFixed(3)})` : 'DIFFERENT')
process.exit(out[0] === out[2] && out[1] > 0 ? 0 : 1)
