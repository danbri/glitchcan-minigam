// With every switch of src/physics.js off, are the samples those of another checkout (master)?  Also a stress test and the cost of each switch.
//   node same.mjs <other geckopeach folder>         ten sentences x man 3 (rate 1.3, pitch 0.8), woman 2, man 2: no option, and `physics` with all values at off
//   node same.mjs --stress [seeds]                  each switch at its lowest and top value, all lowest, all top, random: finite, peak, seconds of CPU for each second of sound (sound thread only)
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const here = new URL('../..', import.meta.url).pathname.replace(/\/$/, '')
const TEN = Object.values(JSON.parse(readFileSync(new URL('ten.json', import.meta.url))))
async function load(dir) {
  const m = (f) => import(pathToFileURL(`${dir}/src/${f}`))
  const rd = (f) => readFileSync(`${dir}/data/${f}`)
  const [G, S, V, N, P, T, C, W, K, H, A] = await Promise.all(['g2p.js', 'spoken.js', 'voices.js', 'net-voice.js', 'prosody.js', 'net-timing.js', 'control-voice.js', 'voice-values.js', 'tract-core.js', 'phonemes.js', 'articulators.js'].map(m))
  G.loadLexicon(rd('cmudict.txt').toString())
  const man = V.VOICES.man
  const table = V.vowelsFor(JSON.parse(rd('vowels.json')), man)
  const pros = new P.Prosody(JSON.parse(rd('prosody-man.json')))
  const tables = { CONS_KNOBS: H.CONS_KNOBS, VOICE_KNOBS: V.VOICE_KNOBS, SOURCE_KNOBS: K.SOURCE_KNOBS, ACOUSTIC: K.ACOUSTIC, LATERAL_KNOBS: K.LATERAL_KNOBS, TRACT_KNOBS: K.TRACT_KNOBS, OMEGA: A.OMEGA }
  const models = {}
  const model = (file, name) => (models[name] ||= ((b) => new N.NetModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), name))(rd(file)))
  return (file, name, text, opts) => {
    const M = model(file, name)
    const ph = G.textToPhrases(S.spoken(text, (w) => G.wordVariants(w).length > 0))
    const s = T.timedSentences(pros, ph, man, table, M.reading(opts))
    const net = new N.NetScore(M, s.sentences, s.total, s.gci, 48000, s.physics)
    const c = net.empty()
    let t0 = process.cpuUsage().user
    for (let k; (k = net.next(50)); ) N.fill(c, net.names, k)
    const page = (process.cpuUsage().user - t0) / 1e6
    let y
    t0 = process.cpuUsage().user
    W.withValues(man, tables, () => {
      const v = new C.ControlVoice(48000, c)
      y = new Float32Array(Math.floor(v.end * 48000))
      v.render(y)
    })
    return { y, page, cpu: (process.cpuUsage().user - t0) / 1e6 }
  }
}
const say = await load(here)
const MAN3 = ['data/net-voices.bin'.slice(5), 'man']
const own = { rate: 1.3, pitch: 0.8, seed: 0 }
const { PHYSICS } = await import('../../src/physics.js')
let bad = 0
if (process.argv[2] !== '--stress') {
  const old = await load(process.argv[2])
  const off = Object.fromEntries(Object.entries(PHYSICS).map(([k, q]) => [k, q.off]))
  for (const [v, o] of [[MAN3, own], [['net-voices.bin', 'woman'], {}], [['net-man2.bin', undefined], {}]]) {
    let n = 0
    for (const text of TEN) for (const physics of [undefined, off]) {
      const a = old(...v, text, o).y
      const b = say(...v, text, { ...o, physics }).y
      if (a.length === b.length && a.every((x, i) => Object.is(x, b[i]))) n++
      else bad++
    }
    console.log(v.join(' '), n, 'of', 2 * TEN.length, 'the same samples')
  }
} else {
  const N = Object.entries(PHYSICS)
  let r = 12345
  const rand = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648
  const sets = [['off', {}], ...N.flatMap(([k, q]) => [...new Set([q.min, 1, q.max])].filter((v) => v !== q.off).map((v) => [`${k} ${v}`, { [k]: v }])), ['all lowest', Object.fromEntries(N.map(([k, q]) => [k, q.min]))], ['all top', Object.fromEntries(N.map(([k, q]) => [k, q.max]))]]
  for (let i = 0; i < +(process.argv[3] || 0); i++) sets.push(['random ' + i, Object.fromEntries(N.map(([k, q]) => [k, q.min + (q.max - q.min) * rand()]))])
  for (const [name, physics] of sets) {
    let peak = 0, cpu = 0, page = 0, sec = 0, odd = 0
    TEN.forEach((text, i) => {
      const q = say(...MAN3, text, { ...own, seed: i, physics })
      for (const x of q.y) if (!Number.isFinite(x)) odd++; else peak = Math.max(peak, Math.abs(x))
      cpu += q.cpu; page += q.page; sec += q.y.length / 48000
    })
    if (odd || peak * 1.12 > 0.98) bad++
    console.log(name.padEnd(14), odd ? 'NOT FINITE ' + odd : 'finite', 'peak', peak.toFixed(3), ' sound thread', ((100 * cpu) / sec).toFixed(1), '%  network', ((100 * page) / sec).toFixed(1), '%')
  }
}
process.exit(bad ? 1 : 0)
