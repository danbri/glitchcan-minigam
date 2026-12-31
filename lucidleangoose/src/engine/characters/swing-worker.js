// Tables for the swing of the soft body (swing.js), made beside the page; the swing itself runs in a compute shader (swing-gpu.js). First message: { file, skin, calm, material }. After that: { deeper }: metres of tissue more at each point of the skin.
import { SWING, swingTables } from './swing.js'
import { readHeadSdf } from './skin-shell.js'
let tables, skin, near
/** From the points of the skin to all nodes: each node takes the change of depth of the nearest one. */
function allNodes(more) {
  const { place: P, deep, nodes } = tables
  if (!near) { near = new Uint16Array(nodes); for (let i = 0; i < nodes; i++) { let least = 1e9; for (let j = 0; j < skin.length; j++) { const o = 3 * skin[j], d = (P[3 * i] - P[o]) ** 2 + (P[3 * i + 1] - P[o + 1]) ** 2 + (P[3 * i + 2] - P[o + 2]) ** 2; if (d < least) { least = d; near[i] = j } } } }
  return Float32Array.from(near, (j) => { const d = Math.max(0.012, deep[skin[j]]); return Math.min(2.5, Math.max(0.5, (d + more[j]) / d)) })
}
onmessage = async ({ data }) => {
  if (data.file) { skin = data.skin; tables = swingTables(await readHeadSdf(data.file), data.calm ? { ...SWING, a: 60 } : SWING, data.material) } else tables.deeper(allNodes(data.deeper))
  const { deeper, ...plain } = tables; postMessage(plain)
}
