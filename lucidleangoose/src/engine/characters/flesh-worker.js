// The soft tissue (flesh.js) on its own thread, so that the page stays smooth. First message: { mesh, wasm, matrices, points }. After that: { dt, palette, work }.
import { bindPoints, createFlesh } from './flesh.js'
let flesh, count = 0
onmessage = async ({ data }) => {
  if (data.mesh) {
    flesh = await createFlesh(data)
    postMessage({ nodes: flesh.nodes, bind: Object.fromEntries(Object.entries(data.points).map(([k, p]) => [k, bindPoints(flesh.mesh, p)])) })
    return
  }
  const t = performance.now(), n = Math.max(1, Math.round(data.dt * 60)); let shift
  for (let i = 0; i < n; i++) shift = flesh.step(data.dt / n, data.palette, data.work)
  const out = shift.slice(); postMessage({ shift: out, ms: performance.now() - t, dt: data.dt, check: count++ % 30 ? undefined : flesh.check() }, [out.buffer])
}
