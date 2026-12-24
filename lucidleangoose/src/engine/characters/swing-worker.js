// The swing of the soft body (swing.js) on its own thread. First message: { file, skin, calm }. After that: { dt, palette, deeper }.
import { SWING, createSwing } from './swing.js'
import { readHeadSdf } from './skin-shell.js'
let swing, skin, near, places, last = null, slow = 0
/** From the points of the skin to all nodes: each node takes the change of depth of the nearest one. */
function allNodes(more) {
  const P = places, depth = swing.deep
  if (!near) { near = new Uint16Array(swing.nodes); for (let i = 0; i < near.length; i++) { let least = 1e9; for (let j = 0; j < skin.length; j++) { const o = 3 * skin[j], d = (P[3 * i] - P[o]) ** 2 + (P[3 * i + 1] - P[o + 1]) ** 2 + (P[3 * i + 2] - P[o + 2]) ** 2; if (d < least) { least = d; near[i] = j } } } }
  return Float32Array.from(near, (j) => { const d = Math.max(0.012, depth[skin[j]]); return Math.min(2.5, Math.max(0.5, (d + more[j]) / d)) })
}
onmessage = async ({ data }) => {
  if (data.file) { const file = await readHeadSdf(data.file); places = file.a.node; skin = data.skin; swing = createSwing(file, data.calm ? { ...SWING, a: 60 } : SWING); postMessage({ nodes: swing.nodes }); return }
  const t = performance.now(), M = data.palette; if (data.deeper) swing.deeper(allNodes(data.deeper))
  // A jump of the person, for example a new start of the task, is not a movement.
  const jump = !last || [0, 1].some((b) => Math.hypot(M[12 * b + 3] - last[12 * b + 3], M[12 * b + 7] - last[12 * b + 7], M[12 * b + 11] - last[12 * b + 11]) > 0.03 + 8 * data.dt); last = M
  // How much of the time goes into the solve: a device that cannot follow takes longer steps.
  swing.follow(data.dt, M, jump, slow > 0.7 ? 30 : slow > 0.45 ? 60 : 120); const way = new Float32Array(3 * skin.length); skin.forEach((i, j) => { for (let c = 0; c < 3; c++) way[3 * j + c] = swing.way[3 * i + c] || 0 })
  const ms = performance.now() - t; slow += 0.1 * (ms / (1000 * data.dt) - slow); postMessage({ way, ms }, [way.buffer])
}
