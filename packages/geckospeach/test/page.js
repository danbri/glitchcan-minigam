// Runs in the test pages: speaks after a real press and records the samples before the limiter.
const REC = `registerProcessor('rec', class extends AudioWorkletProcessor {
  constructor() { super(); this.a = []; this.port.onmessage = () => { const n = this.a.length * 128, y = new Float32Array(n); this.a.forEach((b, i) => y.set(b, i * 128)); this.port.postMessage(y, [y.buffer]) } }
  process([i]) { this.a.push(i[0] ? i[0].slice() : new Float32Array(128)); return true } })`
export async function record(ctx, node, speak) {
  await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([REC], { type: 'text/javascript' })))
  const r = new AudioWorkletNode(ctx, 'rec', { numberOfOutputs: 0 })
  node.connect(r)
  await speak()
  const y = await new Promise((ok) => {
    r.port.onmessage = (e) => ok(e.data)
    r.port.postMessage(0)
  })
  node.disconnect(r)
  return y
}
// The recorded sound against the samples of synthesize(): largest difference between the two fades, in the best position.
export function compare(y, x, gain) {
  let peak = 0
  for (const v of x) peak = Math.max(peak, Math.abs(v))
  const from = 512 // after the fade-in of 10 ms
  let best = { diff: Infinity }
  // The sound starts at the start of a block of 128 samples.
  for (let at = 0; at + x.length - 1024 < y.length; at += 128) {
    let d = 0
    for (let i = from; i < x.length - 1024 && d < best.diff; i++) d = Math.max(d, Math.abs(y[at + i] - gain * x[i]))
    if (d < best.diff) best = { diff: d, at }
  }
  return { ...best, peak, seconds: x.length / 48000 }
}
