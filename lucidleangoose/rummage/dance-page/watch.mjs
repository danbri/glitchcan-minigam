// Measures the dance of the page and the app without a browser: steps, side bend of the trunk, falls, a stop of the music and a push.
//   node watch.mjs [songs, 12] [seconds, 60] [style of the music, -1] [surprises, 0.2]      FROM=<first song>, POLICY=<file> WASM=<file> for others than the published ones
//   SECOND=1 node watch.mjs 102 10 0 0.2   one song, a line for each second (the same moments as scripts/ana-dance-check.mjs reads in the app)
// The music is that of the app (src/engine/ana/tune.wasm). Record: docs/people-body/dance.md.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = new URL('../../', import.meta.url), FEET = [12, 15], CHEST = 1, HEAD = 16, RATE = 30, DEG = 180 / Math.PI

/** moments: [{ links: 17 x (place, three rows of the rotation), hits: [[x, y, z, force], ...], fell }], 30 a second. A step: a foot is without load for 0.08 s or more, and its ankle rises 3 cm or more. */
export function measure(moments) {
  const steps = [0, 0], air = [null, null], ground = [Infinity, Infinity], bend = [], back = [], knees = [], speed = []; let fell = false, old
  for (const { links: l, hits, fell: down } of moments) {
    fell ||= down
    const yaw = Math.atan2(-l[9], l[3]), c = 12 * CHEST + 3, up = [l[c + 1], l[c + 4], l[c + 7]]
    bend.push(Math.atan2(up[0] * Math.sin(yaw) + up[2] * Math.cos(yaw), up[1]) * DEG)
    back.push(-Math.atan2(up[0] * Math.cos(yaw) - up[2] * Math.sin(yaw), up[1]) * DEG)
    for (const t of [10, 13]) { const a = [1, 4, 7].map((k) => l[12 * t + 3 + k]), b = [1, 4, 7].map((k) => l[12 * t + 15 + k]); knees.push(Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) * DEG) }
    const load = [0, 0]; for (const [x, , z, F] of hits) { const d = FEET.map((f) => Math.hypot(x - l[12 * f], z - l[12 * f + 2])); load[+(d[1] < d[0])] += F }
    FEET.forEach((f, n) => {
      const y = l[12 * f + 1]
      if (load[n] > 60) { ground[n] = Math.min(ground[n], y); if (air[n] && air[n].time >= 0.08 && air[n].top - ground[n] >= 0.03) steps[n]++; air[n] = null } else if (load[n] < 15) { air[n] ??= { time: 0, top: 0 }; air[n].time += 1 / RATE; air[n].top = Math.max(air[n].top, y) }
    })
    if (old) { let v = 0; for (let b = 0; b < 17; b++) v += Math.hypot(...[0, 1, 2].map((k) => l[12 * b + k] - old[12 * b + k])); speed.push((100 * v * RATE) / 17) }
    old = l
  }
  const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length), w = Math.min(4 * RATE, bend.length); let worst = 0
  for (let i = 0; i + w <= bend.length; i += 6) worst = Math.max(worst, Math.abs(mean(bend.slice(i, i + w))))
  let run = 0, times = 0, longest = 0; const later = back.slice(2 * RATE); for (const b of later) { run = b > 10 ? run + 1 : 0; times += run === 1; longest = Math.max(longest, run / RATE) } // the chest against upright, to the back of the hips; without the first 2 s
  return { back: Math.max(0, ...later), backTimes: times, backLongest: longest, seconds: moments.length / RATE, fell, steps, sideBend: worst, over15: (100 * bend.filter((b) => Math.abs(b) > 15).length) / bend.length, knees: mean(knees), speed: mean(speed), lastSpeed: mean(speed.slice(-15)) }
}

/** Ana with the files of the page (or others) and the music of the app. */
export async function dancer({ policy = new URL('docs/studies/dance/dance-policy.bin', root), wasm = new URL('docs/studies/dance/dance.wasm', root), seed = 1 } = {}) {
  const load = async (f) => (await WebAssembly.instantiate(readFileSync(f), {})).instance.exports, w = await load(wasm), m = await load(new URL('src/engine/ana/tune.wasm', root)), net = readFileSync(policy)
  { const at = w.d_room(net.length); new Uint8Array(w.memory.buffer, at, net.length).set(net) }
  if (!w.d_learned()) throw Error('The network does not fit the body.')
  w.d_who(0); w.d_new(seed); w.d_new(seed) // as src/engine/ana/dance.js does
  const look = () => { const s = new Float32Array(w.memory.buffer, w.d_state(), 460).slice(); return { links: s.subarray(24, 228), hits: Array.from({ length: s[2] }, (_, i) => Array.from(s.subarray(290 + 4 * i, 294 + 4 * i))), fell: s[1] > 0, finite: s[3] > 0, hears: 60 * s[5], sure: s[6] } }
  const hear = (make) => { const n = 1600, y = make(n), q = w.d_in(n); new Float32Array(w.memory.buffer, q, n).set(y); w.d_hear(n); w.d_step(0); return look() }, many = (secs, f) => Array.from({ length: Math.round(secs * RATE) }, f)
  const play = (n) => { const p = m.t_play(n), x = new Float32Array(m.memory.buffer, p, 2 * n); return Float32Array.from({ length: n }, (_, i) => (x[i] + x[n + i]) / 2) }
  return {
    rest: Array.from({ length: 17 }, (_, b) => [0, 1, 2].map((k) => w.d_rest(b, k))),
    song(number, style = -1, wild = 0) { m.t_new(48000, style, number); m.t_set(2, wild) }, push(x, z) { w.d_push(x, z) }, tempo: () => m.t_truth(1), style: () => m.t_truth(5),
    dance: (secs) => many(secs, () => hear(play)), silence: (secs) => many(secs, () => hear((n) => new Float32Array(n))), stand: (secs) => many(secs, () => { w.d_step(0); return look() }), // silence: sound of level 0; stand: no sound comes
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [songs = 12, secs = 60, style = -1, wild = 0.2] = process.argv.slice(2).map(Number), files = { ...(process.env.POLICY && { policy: process.env.POLICY }), ...(process.env.WASM && { wasm: process.env.WASM }) }, sum = { steps: 0, bend: 0, falls: 0, stopFalls: 0, pushFalls: 0, still: 0, knees: 0 }
  if (process.env.SECOND) {
    const d = await dancer(files); d.stand(+(process.env.WAIT ?? 1)); d.song(songs, style, wild)
    const say = (t, ms) => { const { links: l, hits, fell, hears, sure } = ms.at(-1), h = [0, 1, 2].map((k) => l[12 * HEAD + k] - l[k]); console.log(`${t}: song ${d.tempo().toFixed(0)}, hears ${hears.toFixed(0)}, sure ${sure.toFixed(2)}, lean ${(Math.atan2(Math.hypot(h[0], h[2]), h[1]) * DEG).toFixed(1)} deg, hips ${[0, 1, 2].map((k) => l[k].toFixed(2))}, contacts ${hits.length}, load ${hits.reduce((s, x) => s + x[3], 0).toFixed(0)} N${fell ? ', FELL' : ''}`); return ms }
    const all = []; for (let t = 1; t <= secs; t++) all.push(...say(t + ' s', d.dance(1))); console.log(measure(all)); console.log(measure(say('5 s after the stop', d.silence(5)))); d.dance(3); d.push(14, 14 * 0.3); console.log(measure(say('4 s after a push', d.dance(4)))); process.exit()
  }
  const from = +(process.env.FROM ?? 1); for (let n = from; n < from + songs; n++) {
    const d = await dancer({ ...files, seed: n }); d.stand(1); d.song(n, style, wild); const [style0, bpm0] = [d.style(), d.tempo().toFixed(0)], moments = d.dance(secs), down = moments.findIndex((x) => x.fell), a = measure(moments), b = a.fell ? null : measure(d.stand(4)), c = await dancer({ ...files, seed: n }); c.song(n, style, wild); c.dance(9 + (n % 5) / 5); const w = 2.4 * n; c.push(14 * Math.cos(w), 14 * Math.sin(w)); const p = measure(c.dance(4))
    console.log(`song ${n}, style ${style0}, ${bpm0} bpm: ${a.fell ? 'FELL at ' + (down / RATE).toFixed(0) + ' s' : 'no fall'} | steps in 10 s, right ${((10 * a.steps[0]) / secs).toFixed(1)}, left ${((10 * a.steps[1]) / secs).toFixed(1)} | worst side bend over 4 s ${a.sideBend.toFixed(1)} deg, over 15 deg ${a.over15.toFixed(1)} % | back lean greatest ${a.back.toFixed(1)} deg, ${a.backTimes} times over ten, longest ${a.backLongest.toFixed(2)} s | knees ${a.knees.toFixed(0)} deg | speed ${a.speed.toFixed(0)} cm/s, 3.5 to 4 s after the stop ${b ? b.lastSpeed.toFixed(1) + (b.fell ? ' FELL' : '') : '-'} | push: ${p.fell ? 'FELL' : 'stands'}`)
    sum.steps += (10 * (a.steps[0] + a.steps[1])) / secs / songs; sum.bend = Math.max(sum.bend, a.sideBend); sum.falls += a.fell; sum.stopFalls += b?.fell ?? 0; sum.pushFalls += p.fell; sum.still += (b?.lastSpeed ?? 0) / songs; sum.knees += a.knees / songs
  }
  console.log(`all ${songs}: falls ${sum.falls}, in the stop ${sum.stopFalls}, after the push ${sum.pushFalls} | ${sum.steps.toFixed(1)} steps in 10 s | worst side bend ${sum.bend.toFixed(1)} deg | knees ${sum.knees.toFixed(0)} deg | speed after the stop ${sum.still.toFixed(1)} cm/s`)
}
