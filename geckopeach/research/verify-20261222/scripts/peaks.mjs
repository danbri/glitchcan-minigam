import { readFileSync } from 'node:fs'
const [,, dir, voices, n] = process.argv
const { renderText } = await import(dir + '/geckopeach/tools/render.mjs')
const S = JSON.parse(readFileSync('/home/user/glitchcan-minigam/geckopeach/research/freshset-20261221/sentences.json', 'utf8'))
const T = (Array.isArray(S) ? S : S.sentences || Object.values(S)[0]).map((x) => x.text || x).slice(0, +n)
const TH = 10 ** (-3 / 20), q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(p * (a.length - 1))]
for (const v of voices.split(',')) {
  const pk = [], rms = [], act = [], dep = [], lim = []
  for (const t of T) {
    const a = renderText(t, v, 48000).audio
    let p = 0, e = 0; for (const x of a) { p = Math.max(p, Math.abs(x)); e += x * x }
    // simple model of the limiter: peak envelope (2 ms attack, 100 ms release), ratio 20 over -3 dBFS
    let env = 0, on = 0, deep = 0; const aA = Math.exp(-1 / (0.002 * 48000)), aR = Math.exp(-1 / (0.1 * 48000))
    for (const x of a) { const y = Math.abs(x) * 1.2; env = y > env ? aA * env + (1 - aA) * y : aR * env + (1 - aR) * y; if (env > TH) { on++; deep = Math.max(deep, 20 * Math.log10(env / TH) * 0.95) } }
    pk.push(p); rms.push(Math.sqrt(e / a.length)); act.push(on / a.length); dep.push(deep); lim.push(p * 1.2 > TH ? 1 : 0)
  }
  console.log(v.padEnd(7), 'raw peak median', q(pk, .5).toFixed(2), 'p95', q(pk, .95).toFixed(2), 'max', q(pk, 1).toFixed(2), '| rms', q(rms, .5).toFixed(3), '| sentences over the limit', (100 * lim.reduce((s, x) => s + x) / lim.length).toFixed(0) + '%', '| limiter time', (100 * act.reduce((s, x) => s + x) / act.length).toFixed(2) + '%', 'max depth dB', q(dep, 1).toFixed(1), 'median', q(dep, .5).toFixed(1))
}
