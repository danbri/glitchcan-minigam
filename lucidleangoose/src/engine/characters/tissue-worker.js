// The tissue volume (tissue.js) on its own thread. First message: { file, wasm, matrices, skin, calm }. After that: { dt, palette, solve, work, deeper }. solve: also the shape of the volume, for muscles and organs; without it only the swing, which is much less work.
import { TISSUE, createTissue } from './tissue.js'
import { readHeadSdf } from './skin-shell.js'
let tissue, begun = false, following = false, count = 0, skin, depth, near, last = null
/** From the points of the skin to all nodes: each node takes the change of depth of the nearest one. */
function allNodes(more, node) {
  if (!near) { const n = node.length / 3; near = new Uint16Array(n); depth = tissue.deep(); for (let i = 0; i < n; i++) { let least = 1e9; for (let j = 0; j < skin.length; j++) { const o = 3 * skin[j], d = (node[3 * i] - node[o]) ** 2 + (node[3 * i + 1] - node[o + 1]) ** 2 + (node[3 * i + 2] - node[o + 2]) ** 2; if (d < least) { least = d; near[i] = j } } } }
  return Float32Array.from(near, (j) => { const d = Math.max(0.012, depth[skin[j]]); return Math.min(2.5, Math.max(0.5, (d + more[j]) / d)) })
}
let places
onmessage = async ({ data }) => {
  if (data.file) { const file = await readHeadSdf(data.file); places = file.a.node; skin = data.skin; tissue = await createTissue({ ...data, file, tissue: data.calm ? { ...TISSUE, swing: { ...TISSUE.swing, a: 60 } } : TISSUE }); postMessage({ nodes: tissue.nodes }); return }
  const t = performance.now(), n = Math.min(3, Math.max(1, Math.round(data.dt * 60))), M = data.palette; let far = false, shift = null
  if (data.deeper) tissue.deeper(allNodes(data.deeper, places))
  // A jump of the person, for example a new start of the task, is not a movement.
  const jump = !last || [0, 1].some((b) => Math.hypot(M[12 * b + 3] - last[12 * b + 3], M[12 * b + 7] - last[12 * b + 7], M[12 * b + 11] - last[12 * b + 11]) > 0.03 + 8 * data.dt); last = M
  if (data.solve) {
    if (!begun) { tissue.start(M); begun = true } else for (let i = 0; i < n; i++) tissue.step(data.dt / n, M, data.work)
    const x = tissue.places(), b = tissue.plain(); shift = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { shift[i] = x[i] - b[i]; if (!(Math.abs(shift[i]) < 0.4)) far = true }
    if (far) begun = false; following = !far
  } else { tissue.follow(data.dt, M, jump || !following); following = true; begun = false }
  const w = tissue.way(), way = new Float32Array(3 * skin.length); skin.forEach((i, j) => { for (let c = 0; c < 3; c++) way[3 * j + c] = w[3 * i + c] || 0 })
  if (far) shift = null
  postMessage({ solved: data.solve, shift, way, ms: performance.now() - t, steps: n, check: data.solve && !(count++ % 30) ? tissue.check() : undefined }, shift ? [shift.buffer, way.buffer] : [way.buffer])
}
