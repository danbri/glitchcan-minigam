// The tissue volume (tissue.js) on its own thread. First message: { file, wasm, matrices }. After that: { dt, palette, work }.
import { createTissue } from './tissue.js'
import { readHeadSdf } from './skin-shell.js'
let tissue, begun = false, count = 0
onmessage = async ({ data }) => {
  if (data.file) { tissue = await createTissue({ ...data, file: await readHeadSdf(data.file) }); postMessage({ nodes: tissue.nodes }); return }
  const t = performance.now(), n = Math.min(3, Math.max(1, Math.round(data.dt * 60)))
  if (!begun) { tissue.start(data.palette); begun = true }
  else for (let i = 0; i < n; i++) tissue.step(data.dt / n, data.palette, data.work)
  const x = tissue.places(), b = tissue.plain(), shift = new Float32Array(x.length); let far = false; for (let i = 0; i < x.length; i++) { shift[i] = x[i] - b[i]; if (!(Math.abs(shift[i]) < 0.4)) far = true }
  if (far) begun = false // a jump of the person, for example a new start of the task
  postMessage({ shift: far ? null : shift, ms: performance.now() - t, steps: n, check: count++ % 30 ? undefined : tissue.check() }, far ? [] : [shift.buffer])
}
