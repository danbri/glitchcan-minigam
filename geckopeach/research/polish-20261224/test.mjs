// The checks of src/polish.js. Run: node geckopeach/tools/polish-render.mjs --test <out dir>, then python3 -I measure.py <out dir>
import { writeFileSync } from 'node:fs'

const TEXTS = {
  a: 'Good morning. The kettle is on, if you would like some tea.',
  b: 'It rained on the way home, so I hung my coat by the radiator.',
  c: 'She sells fresh fish by the harbour. What time does the last train leave tonight?',
}
const SETS = {
  none: null,
  zero: {},
  'room .25': { room: 0.25 }, 'room .5': { room: 0.5 }, 'room 1': { room: 1 }, 'room .5 size 0': { room: 0.5, size: 0 }, 'room .5 size 1': { room: 0.5, size: 1 },
  'near -6': { near: -6 }, 'near 6': { near: 6 }, 'near 12': { near: 12 },
  'presence -12': { presence: -12 }, 'presence -6': { presence: -6 }, 'presence 9': { presence: 9 },
  'top -18': { top: -18 }, 'top -9': { top: -9 }, 'top 6': { top: 6 },
  'soft .05': { soft: 0.05 }, 'soft .25': { soft: 0.25 }, 'soft .5': { soft: 0.5 }, 'soft .75': { soft: 0.75 }, 'soft 1': { soft: 1 },
  'tone .5': { tone: 0.5 }, 'tone 1': { tone: 1 },
  'all, middle': { room: 0.35, size: 0.3, near: 4, presence: -3, top: -9, soft: 0.4, tone: 0.4 },
  'all, highest': { room: 1, size: 1, near: 12, presence: 9, top: 6, soft: 1, tone: 1 },
}

export async function test({ page, say, out }) {
  let bad = 0
  const ok = (name, good, note = '') => {
    if (!good) bad++
    console.log(good ? 'PASS' : 'FAIL', name, note)
  }
  if (out) for (const [t, text] of Object.entries(TEXTS)) for (const [k, v] of Object.entries(SETS)) await say(`${out}/${t}~${k}.wav`, text, v)

  // samples
  const same = await page.evaluate(async ([text]) => {
    const x = await lab.say(text)
    const a = await lab.run(x, null)
    const b = await lab.run(x, {})
    const c = await lab.run(x, { room: 0, near: 0, soft: 0, tone: 0 })
    let d = 0
    for (let q = 0; q < 2; q++) for (let i = 0; i < a[q].length; i++) d += (a[q][i] !== b[q][i]) + (a[q][i] !== c[q][i])
    return { n: a[0].length, d }
  }, [TEXTS.a])
  ok('all at 0: the same samples as with no chain', same.d === 0, `${same.n} samples, ${same.d} different`)

  // level
  const high = await page.evaluate(async ([text, sets]) => {
    const x = await lab.say(text)
    const y = x.map((v) => v * 12) // far too loud
    const r = {}
    for (const [k, v] of Object.entries(sets)) {
      const o = await lab.run(x, v)
      const p = await lab.run(y, v)
      const top = (a) => a.reduce((m, c) => c.reduce((n, q) => Math.max(n, Number.isFinite(q) ? Math.abs(q) : 9), m), 0)
      r[k] = [top(o), top(p)]
    }
    return r
  }, [TEXTS.c, SETS])
  ok('no peak over 0.985', Object.entries(high).every(([k, v]) => k === 'none' || k === 'zero' || Math.max(...v) < 0.985), 'peaks: ' + Object.entries(high).map(([k, v]) => `${k} ${v[0].toFixed(2)}`).join(', '))

  const late = await page.evaluate(async (sets) => {
    const x = new Float32Array(4800)
    x[1000] = 0.01
    const r = {}
    for (const [k, v] of Object.entries(sets)) {
      if (!v || v.tone) continue
      const [y] = await lab.run(x, v, { player: false })
      let m = 0
      y.forEach((q, i) => Math.abs(q) > Math.abs(y[m]) && (m = i))
      r[k] = (m - 1000) / 48
    }
    return r
  }, SETS)
  ok('delay of the direct sound under 12 ms', Object.values(late).every((v) => v < 12), JSON.stringify(late))

  const cost = await page.evaluate(async (sets) => {
    const x = new Float32Array(48000 * 60)
    for (let i = 0; i < x.length; i++) x[i] = 0.2 * (Math.random() - 0.5)
    const r = {}
    const time = async (v) => {
      const t = []
      for (let i = 0; i < 3; i++) await lab.run(x, v), t.push(lab.ms)
      return Math.min(...t)
    }
    const base = await time(null)
    for (const k of ['room 1', 'room .5 size 1', 'near 6', 'soft 1', 'tone 1', 'all, highest']) r[k] = +(((await time(sets[k])) - base) / 600).toFixed(2)
    const p = polishTime()
    function polishTime() {
      const t = performance.now()
      const c = new OfflineAudioContext(2, 48000, 48000)
      lab.polish(c).set('room', 0.5)
      return performance.now() - t
    }
    return { r, p }
  }, SETS)
  console.log('CPU, % of one core of this machine:', JSON.stringify(cost.r), ' first use of the room, ms:', cost.p.toFixed(0))

  const rooms = await page.evaluate(async () => {
    const { roomResponse } = await import('/src/polish.js')
    return [0, 0.4, 1].map((size) => {
      const [l, r] = roomResponse(48000, size)
      const decay = (y, lo) => { // Schroeder, -5 to -25 dB, times 3
        const e = new Float64Array(y.length + 1)
        for (let i = y.length - 1; i >= 0; i--) e[i] = e[i + 1] + y[i] ** 2
        const at = (d) => e.findIndex((v) => v < e[0] * 10 ** (-d / 10)) / 48000
        return +(3 * (at(25) - at(5))).toFixed(2)
      }
      const split = (y, f, high) => {
        const a = 1 - Math.exp((-2 * Math.PI * f) / 48000)
        let s = 0
        let q = 0
        return y.map((v) => ((s += a * (v - s)), (q += a * (s - q)), high ? v - s : q))
      }
      const first = l.findIndex((v) => Math.abs(v) > 1e-6) / 48
      const early = l.subarray(0, 960).reduce((s, v) => s + v * v, 0)
      let lr = 0
      l.forEach((v, i) => (lr += v * r[i]))
      return { size, 'decay s': decay(l), 'under 500 Hz': decay(split(l, 500)), 'over 4 kHz': decay(split(l, 4000, true)), 'first echo ms': +first.toFixed(1), 'share in 20 ms': +early.toFixed(2), 'largest echo': +Math.max(...l.map(Math.abs)).toFixed(2), 'ears alike': +lr.toFixed(2) }
    })
  })
  console.table(rooms)

  const tone = await page.evaluate(async (text) => {
    const x = await lab.say(text)
    const z = new Float32Array(x.length + 5 * 48000) // zeros that still play, as the audio thread gives after a text: a source that has ended makes the nodes quiet by itself
    z.set(x)
    const [y] = await lab.run(z, { tone: 0.5 }, { tail: 0 })
    const level = (s) => { const a = y.subarray(x.length + s * 48000 - 4800, x.length + s * 48000 + 4800); return +(10 * Math.log10(a.reduce((q, v) => q + v * v, 0) / a.length + 1e-12)).toFixed(0) }
    return { 'after 0.3 s': level(0.3), '1 s': level(1), '2 s': level(2), '3 s': level(3), '4.5 s': level(4.5) }
  }, TEXTS.b)
  ok('room tone 0.5 stays one second after the voice and then closes, dBFS', tone['after 0.3 s'] > -64 && tone['4.5 s'] < -90, JSON.stringify(tone))

  // Live: sliders move while a tone and a voice sound
  const live = await page.evaluate(async (text) => {
    const { NetVoice, polish } = lab
    const ctx = new AudioContext({ sampleRate: 48000 })
    await ctx.resume()
    const code = `registerProcessor('tape', class extends AudioWorkletProcessor { process([i]) { if (i[0]) this.port.postMessage(i.map((c) => c.slice())); return true } })`
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
    const tape = new AudioWorkletNode(ctx, 'tape')
    let rec = []
    tape.port.onmessage = ({ data }) => rec.push(data)
    const p = polish(ctx)
    p.output.connect(tape).connect(ctx.destination)
    const o = ctx.createOscillator()
    o.frequency.value = 100
    const g = ctx.createGain()
    g.gain.value = 0.3
    o.connect(g).connect(p.input)
    o.start()
    const rest = (ms) => new Promise((r) => setTimeout(r, ms))
    await rest(300)
    const jump = () => {
      const y = rec.flatMap((q) => Array.from(q[0]))
      let m = 0
      for (let i = 2; i < y.length; i++) m = Math.max(m, Math.abs(y[i] - 2 * y[i - 1] + y[i - 2]))
      rec = []
      return +m.toFixed(5)
    }
    const r = { still: jump() }
    for (const [k, v] of [['room', 0.5], ['room', 0.2], ['size', 0.8], ['near', 6], ['near', -3], ['presence', -6], ['top', -9], ['tone', 0.3], ['room', 0], ['near', 0], ['presence', 0], ['top', 0], ['tone', 0], ['soft', 0.5], ['soft', 0]]) {
      p.set(k, v)
      await rest(400)
      r[k + ' ' + v] = jump()
    }
    o.stop()
    const v = await NetVoice.create({ context: ctx, voice: 'man3', destination: p.input })
    await v.lexiconReady
    rec = []
    const said = v.speak(text, { rate: 1.3, pitch: 0.8 })
    for (let i = 0; i <= 10; i++) p.set('room', i / 20), p.set('near', i), p.set('soft', i / 10), await rest(100)
    await said
    await rest(100)
    const peak = Math.max(...rec.map((q) => Math.max(...q.map((c) => c.reduce((m, x) => Math.max(m, Math.abs(x)), 0)))))
    return { r, gaps: v.gaps, peak, seconds: (rec.length * 128) / 48000, ears: rec.at(-1).length }
  }, TEXTS.a)
  const { still, ...moves } = live.r
  ok('no click when a slider moves (largest second difference of a 100 Hz tone; a click of 0.05 gives 0.05)', Object.values(moves).every((v) => v < 0.01), `still ${still}, ` + JSON.stringify(moves))
  ok('NetVoice speaks through the chain while three sliders move', live.gaps === 0 && live.peak > 0.05 && live.peak < 0.985, JSON.stringify({ gaps: live.gaps, peak: +live.peak.toFixed(2), seconds: +live.seconds.toFixed(1), ears: live.ears }))
  if (out) writeFileSync(out + '/sets.json', JSON.stringify(Object.keys(SETS)))
  console.log(bad ? `${bad} FAILED` : 'all passed')
  if (bad) process.exitCode = 1
}
