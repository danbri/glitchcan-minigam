// The word map of research/loss-20261221/scripts/wordmap.mjs for any voice and start setting: which words of a sentence change when a
// knob moves one step.  node wordmap.mjs <job.json {voice, start, steps: {knob: [value, minus, plus]}, sentences: [text]}> <out.json>
// -> {map: {knob: ['0110..' or '*' for each sentence]}, phones: [[[phones of word 1], ...]], dead: [knobs whose sound does not change]}
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const { voice, start, steps, sentences } = JSON.parse(readFileSync(process.argv[2]))
const p = spawn('node', [fileURLToPath(new URL('../../loss-20261221/scripts/worker.mjs', import.meta.url))], { stdio: ['pipe', 'pipe', 'inherit'] })
const it = createInterface({ input: p.stdout })[Symbol.asyncIterator]()
const ask = async (o) => {
  p.stdin.write(JSON.stringify({ voice, ...o }) + '\n')
  const r = JSON.parse((await it.next()).value)
  if (r.error) throw new Error(r.error)
  return r
}
const flat = (e) => {
  const o = []
  for (const g of ['a', 's']) if (e[g]) for (const k in e[g]) o.push([g + k, e[g][k]])
  for (const k of ['f0', 'speed', 'speedC']) if (e[k] !== undefined) o.push([k, e[k]])
  return o
}
const eq = (k, u, w) => (typeof u === 'number' && typeof w === 'number' ? Math.abs(u - w) <= (k === 'f0' ? 0.003 * u : 1e-3 * Math.max(1, Math.abs(u))) : u === w)
const same = (x, y) => Math.abs(x.d - y.d) <= 1e-3 && x.ev.length === y.ev.length && x.ev.every((a, i) => {
  const b = y.ev[i]
  return Math.abs(a.t - b.t) <= 1e-3 && a.v.length === b.v.length && a.v.every(([k, u], j) => k === b.v[j][0] && eq(k, u, b.v[j][1]))
})
const words = (r) => {
  const w = []
  let k = 0
  for (const n of r.wordPhones) {
    const s = r.segments.slice(k, (k += n))
    w.push({ t0: s[0].t0, d: s[n - 1].t1 - s[0].t0, ev: [], ph: s.map((g) => g.p) })
  }
  for (const e of r.events) {
    let q = 0
    while (q + 1 < w.length && e.t >= w[q + 1].t0 - 1e-9) q++
    const v = flat(e)
    if (v.length) w[q].ev.push({ t: e.t - w[q].t0, v })
  }
  return w
}
const base = []
for (const text of sentences) {
  const r = await ask({ cmd: 'score', knobs: start, text })
  base.push({ r, w: words(r) })
}
const map = {}
const dead = []
for (const [k, [, a, b]] of Object.entries(steps)) {
  map[k] = []
  let star = false
  for (let q = 0; q < sentences.length; q++) {
    const B = base[q]
    const m = new Array(B.w.length).fill(0)
    let all = false
    for (const x of [a, b]) {
      if (x === null || all) continue
      const r = await ask({ cmd: 'score', knobs: { ...start, [k]: x }, text: sentences[q] })
      if (r.fp === B.r.fp) continue
      let any = 0
      words(r).forEach((w, i) => same(B.w[i], w) || ((m[i] = 1), any++))
      if (!any && r.rfp !== B.r.rfp) all = true // only a render-time constant changed
    }
    star ||= all
    map[k].push(all ? '*' : m.join(''))
  }
  if (star) {
    let live = false
    for (const text of sentences.slice(0, 6)) {
      const out = '/dev/shm/wm-' + process.pid
      await ask({ cmd: 'render', knobs: start, text, out: out + 'a' })
      await ask({ cmd: 'render', knobs: { ...start, [k]: b ?? a }, text, out: out + 'b' })
      if ((live = !readFileSync(out + 'a').equals(readFileSync(out + 'b')))) break
    }
    if (!live) dead.push(k)
  }
}
writeFileSync(process.argv[3], JSON.stringify({ map, phones: base.map((B) => B.w.map((w) => w.ph)), dead }))
p.stdin.end()
