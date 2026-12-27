// Grows the trees of the orchard away from the page: orchardTreesAway in orchard-trees.js.
import { orchardTrees } from './orchard-trees.js'
onmessage = ({ data: { list, options } }) => {
  const { still, near, limbs, fruit, stats } = orchardTrees(list, options), own = ({ vertices, indices, count, triangles, first }) => ({ vertices: vertices.slice(), indices: indices.slice(), count, triangles, first }), a = own(still), b = own(near)
  postMessage({ still: a, near: b, limbs, fruit, stats }, [a, b].flatMap((m) => [m.vertices.buffer, m.indices.buffer]))
}
