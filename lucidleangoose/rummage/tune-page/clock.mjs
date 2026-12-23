// Ears, sound clock and display on one time line, without a browser: the real sound.js with an audio clock made here. node clock.mjs [seed] [surprises 0..1] [style, -1 = all]
// Five pages: 1 s for a picture; fast; loudspeaker 0.2 s late; slow (0.12 s a picture); stalls of 0.5 to 1 s. In each: 30 s, pause and go on, another style, stop, second start.
// ring: her beat now against the beat that leaves the loudspeaker now, and the same with a tempo that the ear has right. dots: the true beat of the strip against the same sound. ms, + = late.
import { readFileSync } from 'node:fs'
const root = process.env.APP_ROOT || new URL('../..', import.meta.url).pathname, at = (f) => readFileSync(root + '/' + f), [seed = 3, wild = 0, style = -1] = process.argv.slice(2).map(Number)
const src = at('src/engine/ana/sound.js').toString().replace(/^import \w+ from .*tap.*$/m, "const tapURL = ''"), { dancerSound } = await import('data:text/javascript,' + encodeURIComponent(src)), med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1]
const FS = 48000; let T, page; const random = Math.random
Object.defineProperty(globalThis, 'performance', { value: { now: () => T * 1000 }, configurable: true })
class Ctx {
  constructor() { page = this; this.sampleRate = FS; this.state = 'suspended'; this.done = 0; this.live = []; this.destination = {}; this.audioWorklet = { addModule: async () => {} }; this.room = []; this.msgs = []; this.zero = 0; this.base = T }
  get outputLatency() { return this.L } get baseLatency() { return 0.01 } get L() { return Ctx.late }
  get currentTime() { return this.done / FS }
  getOutputTimestamp() { return { contextTime: Math.max(0, this.currentTime - this.L), performanceTime: T * 1000 } }
  async resume() { this.state = 'running' } async suspend() { this.state = 'suspended' } close() {}
  createGain() { return { gain: { setTargetAtTime() {} }, connect: (x) => x } }
  createBuffer(c, n) { const d = Array.from({ length: c }, () => new Float32Array(n)); return { d, n, copyToChannel: (x, k) => d[k].set(x) } }
  createBufferSource() { const s = { connect() {}, disconnect: () => { s.off = true }, start: (t) => { s.at = Math.round(t * FS); s.truth = s.buffer.truth = made.shift(); this.live.push(s) }, stop: () => { s.off = true } }; return s }
  /** The sound card runs for dt seconds. */
  run(dt) { if (this.state !== 'running') return; const to = this.done + Math.round(dt * FS / 128) * 128; for (; this.done < to; this.done += 128) { const x = new Float32Array(128); for (const s of this.live) { const o = this.done - s.at; if (s.off || o <= -128 || o >= s.buffer.n) continue; for (let i = Math.max(0, -o); i < 128 && o + i < s.buffer.n; i++) for (const c of s.buffer.d) x[i] += c[o + i] / s.buffer.d.length; if (!s.off) this.log.push([this.done, s.truth, o]) } if (!this.room.length) this.from = this.done / FS; this.room.push(x); if (this.room.length === 4) { const y = new Float32Array(512); this.room.forEach((r, k) => y.set(r, 128 * k)); this.msgs.push({ at: this.from, sound: y }); this.room = [] } } this.live = this.live.filter((s) => !s.off && s.at + s.buffer.n > this.done); if (this.log.length > 6000) this.log.splice(0, 3000) }
  /** The beat in the sound that leaves the loudspeaker now. */
  heard() { const t = Math.round((this.currentTime - this.L) * FS), e = this.log.findLast((l) => l[0] <= t && t < l[0] + 128); return e && e[1].on ? { beat: e[1].beat + (e[1].bps * (e[2] + t - e[0])) / FS, bps: e[1].bps } : null }
}
let tapNode; Ctx.prototype.log = []; globalThis.window = { AudioContext: Ctx }; globalThis.AudioWorkletNode = class { constructor() { this.port = {}; tapNode = this } connect(x) { return x } }
let made = []; const load = async (f) => (await WebAssembly.instantiate(at(f), {})).instance.exports, near = (d) => d - Math.round(d)
let wait = 0; for (const [name, late, frame, hold = 0] of [['slow, 1 s a picture', 0.02, () => 0.8 + 0.4 * random()], ['fast', 0.02, () => 1 / 60], ['loudspeaker 0.2 s late', 0.2, () => 1 / 60], ['slow', 0.02, () => 0.12], ['ears get blocks late', 0.02, () => 1 / 30, 0.3], ['ears 0.6 s late', 0.02, () => 1 / 30, 0.6], ['stalls', 0.02, () => (random() < 0.02 ? 0.5 + 0.5 * random() : 1 / 40)]]) {
  T = 1; made = []; Ctx.late = late; Ctx.prototype.log = []; Math.random = () => seed / 1e6 + 1e-9
  const w = await load('docs/studies/dance/dance.wasm'), m0 = await load('src/engine/ana/tune.wasm'), m = { ...m0, t_play: (n) => { made.push({ beat: m0.t_truth(0), bps: m0.t_truth(1) / 60, on: m0.t_truth(3) }); return m0.t_play(n) } }
  w.d_new(1); const state = () => new Float32Array(w.memory.buffer, w.d_state(), 460).slice(), s = dancerSound(w, state, m); s.style = style; s.wild = wild; await s.toggle()
  const run = async (what, secs) => { const ring = [], dots = [], tail = []; let hush = 0; const end = T + secs, from = T; while (T < end) { const dt = frame(); T += dt; page.run(dt); await 0; if (hold && random() < 0.03) wait = hold * random(); while (page.msgs.length && page.msgs[0].at + 512 / FS + wait <= page.currentTime) { const d = page.msgs.shift(); tapNode.port.onmessage({ data: d }) } s.longest = Math.max((s.longest ?? 0) * 0.98, dt); s.listen(); const a = state(), h = page.heard(); if (!(a[6] > 0.35) && !(a[7] > 0.12) && T > from + 2) hush += dt; if (!h || T < from + Math.min(8, secs / 2)) continue
    const t = s.truth.findLast((x) => x.at <= s.now); if (t) dots.push(near(h.beat - t.beat - (s.now - t.at) * t.bps) / h.bps * 1000); ring.push(near(h.beat - (a[4] - Math.floor(a[4])) / a[5] * h.bps) / h.bps * 1000); tail.push([Math.round(a[5] * 60), Math.round(h.bps * 60)]) }
    const q = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? `${b[b.length * 0.05 | 0].toFixed(0)} / ${med(b).toFixed(0)} / ${b[b.length * 0.95 | 0].toFixed(0)}` : '-' }
    console.log(`${name.padEnd(23)} ${what.padEnd(13)} style ${m0.t_truth(5)} tempo ${tail.at(-1)?.join('/')} delay ${(1000 * s.delay).toFixed(0)} | ring ${q(ring)} | dots ${q(dots)} | silence ${hush.toFixed(1)} s`) }
  await run('start', 30); s.awake(false); T += 3; s.awake(true); await run('after a pause', 12); s.style = 0; await run('other style', 20); s.stop(); T += 2; await s.toggle(); await run('second start', 20)
}
