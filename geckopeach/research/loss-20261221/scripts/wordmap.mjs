// For each knob and screen sentence: the words whose part of the score changes when the knob moves one step (either side).
//   node wordmap.mjs <steps.json> <sentences.json [{i, text, words}]> <out.json>   -> {knob: {i: '0110..'}} ('*': every word,
// a render-time constant or a change of the whole score). Plans only, no sound. The word's own events are compared with
// times from the word's start: 1 ms, F0 0.3 %, other targets 0.001 count as equal.
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const [steps, sents, out] = [JSON.parse(readFileSync(process.argv[2])), JSON.parse(readFileSync(process.argv[3])), process.argv[4]]
const p = spawn('node', [fileURLToPath(new URL('./worker.mjs', import.meta.url))], { stdio: ['pipe', 'pipe', 'inherit'] })
const it = createInterface({ input: p.stdout })[Symbol.asyncIterator]()
const ask = async (o) => (p.stdin.write(JSON.stringify(o) + '\n'), JSON.parse((await it.next()).value))
const flat = (e) => {
  const o = []
  for (const g of ['a', 's']) if (e[g]) for (const k in e[g]) o.push([g + k, e[g][k]])
  if (e.f0 !== undefined) o.push(['f0', e.f0])
  if (e.speed !== undefined) o.push(['speed', e.speed])
  if (e.speedC !== undefined) o.push(['speedC', e.speedC])
  return o
}
const same = (x, y) => {
  if (Math.abs(x.d - y.d) > 1e-3 || x.ev.length !== y.ev.length) return false
  for (let i = 0; i < x.ev.length; i++) {
    const [a, b] = [x.ev[i], y.ev[i]]
    if (Math.abs(a.t - b.t) > 1e-3 || a.v.length !== b.v.length) return false
    for (let j = 0; j < a.v.length; j++) {
      const [k, u] = a.v[j]
      const [l, w] = b.v[j]
      if (k !== l) return false
      if (typeof u === 'number' && typeof w === 'number' ? Math.abs(u - w) > (k === 'f0' ? 0.003 * u : 1e-3 * Math.max(1, Math.abs(u))) : u !== w) return false
    }
  }
  return true
}
const words = (r) => {
  const w = []
  let k = 0
  for (const n of r.wordPhones) {
    const s = r.segments.slice(k, k + n)
    k += n
    w.push({ t0: s[0].t0, d: s[n - 1].t1 - s[0].t0, ev: [] })
  }
  for (const e of r.events) {
    let q = 0
    while (q + 1 < w.length && e.t >= w[q + 1].t0 - 1e-9) q++
    const v = flat(e)
    if (v.length) w[q].ev.push({ t: e.t - w[q].t0, v })
  }
  return w
}
const base = {}
for (const s of sents) base[s.i] = await ask({ cmd: 'score', knobs: {}, text: s.text })
const res = {}
for (const [k, [, a, b]] of Object.entries(steps)) {
  res[k] = {}
  for (const s of sents) {
    const B = base[s.i]
    const m = new Array(B.wordPhones.length).fill(0)
    let all = m.length !== s.words
    for (const x of [a, b]) {
      if (x === null || all) continue
      const r = await ask({ cmd: 'score', knobs: { [k]: x }, text: s.text })
      if (r.fp === B.fp) continue
      const [u, v] = [words(B), words(r)]
      let any = 0
      u.forEach((w, i) => same(w, v[i]) || ((m[i] = 1), any++))
      if (!any && r.rfp !== B.rfp) all = true // only a render-time constant changed
    }
    res[k][s.i] = all ? '*' : m.join('')
  }
}
writeFileSync(out, JSON.stringify(res))
p.stdin.end()
