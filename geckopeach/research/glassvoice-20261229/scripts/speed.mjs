// Processor time of Glassvoice in Node: its unchanged worker file, with false `fetch` and `postMessage`. Processor time and not clock time, because other programs run on the machine.
//   node speed.mjs <glassvoice>/web <texts.json> <hd|fast> [times=3] [speaker=thomas]
// Prints for each text the smallest value of the runs: networks, simulator, all, seconds of sound; and what a page that plays from the first block could reach.
import { readFileSync } from 'node:fs'
import { loadavg } from 'node:os'
import vm from 'node:vm'
const [web, textFile, quality, times = 3, speaker = 'thomas'] = process.argv.slice(2)
const cpu = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1e6 }
let done
let firstBlock = 0
let blocks = 0
let start = 0
const instantiate = async (bytes, imports) => {
  const r = await WebAssembly.instantiate(bytes, imports)
  const e = r.instance.exports
  if (!e.schema) return r
  const render = e.render
  return { instance: { exports: { ...e, render: (n) => { const p = render(n); if (++blocks === 43) firstBlock = cpu() - start; return p } } } } // 42 blocks are thrown away, the 43rd is heard
}
const box = { performance: { now: () => 1000 * cpu() }, postMessage: (m) => { if (m.type === 'result') done(m); if (m.type === 'error') { console.error(m.message); process.exit(1) } }, TextDecoder, console,
  WebAssembly: { instantiate },
  fetch: async (u) => { const b = readFileSync(web + '/' + u.split('?')[0]); return { ok: true, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b) } } }
box.self = box
vm.runInNewContext(readFileSync(web + '/playground-worker.js', 'utf8'), box)
const say = (text) => new Promise((r) => { done = r; blocks = 0; start = cpu(); box.self.onmessage({ data: { cmd: 'tts', id: 1, text, speaker, quality, style: 'default', rate: 1 } }) })
const c0 = cpu()
await say('Hello.')
console.log(quality, 'load, start and "Hello.":', (cpu() - c0).toFixed(2), 's of processor time')
const sum = { sound: 0, all: 0, net: 0, sim: 0 }
for (const [id, text] of Object.entries(JSON.parse(readFileSync(textFile)))) {
  let best = null
  for (let i = 0; i < times; i++) {
    const m = await say(text)
    const v = { sound: m.durationS, all: cpu() - start, net: m.nnMs / 1000, sim: m.renderS, first: firstBlock }
    if (!best || v.all < best.all) best = v
  }
  for (const k in sum) sum[k] += best[k]
  console.log(id, Object.entries(best).map(([k, v]) => k + ' ' + v.toFixed(2)).join('  '), ' all/sound', (best.all / best.sound).toFixed(2), ' load', loadavg()[0].toFixed(1))
}
console.log('SUM', JSON.stringify(sum), 'all/sound', (sum.all / sum.sound).toFixed(3), 'simulator/sound', (sum.sim / sum.sound).toFixed(3), 'networks/sound', (sum.net / sum.sound).toFixed(3))
