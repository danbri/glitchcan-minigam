// Ana for the shared editors: the slots, the text and the node graph of live-session.js and node-editor.js. Record: docs/people-body/head-tree.md.
import { HEAD, headData, headTree, useHead } from './head-doc.js'
import { pickHead } from './head-pick.js'

/** One line for the person who opens the editor. */
export const NOTE = 'Her head now comes from distance functions, not from the mesh.'

/** Loads the analytic head and makes world.character, the same interface as the dragon, the fox and the gull. saved: a document of an earlier visit. */
export async function makeEditable(world, ana, saved) {
  if (world.character) return world.character
  await ana.skinFrom('analytic')
  const head = ana.analytic, base = head.start; useHead(base)
  const { doc, places } = headTree(base)
  // The same document until a change: the editors compare it to see that another program changed the head.
  let anatomy = { lucidDocument: doc, name: doc.title }
  const character = {
    editKey: HEAD, note: NOTE,
    get anatomy() { return anatomy },
    getGraph: () => structuredClone(anatomy.lucidDocument),
    /** Throws, and leaves the picture as it was, when the document cannot be drawn. */
    setGraph(next) { head.setData(headData(next, base)); anatomy = { lucidDocument: next, name: doc.title }; world.revision++ },
    /** Marks the shapes of a node of the document in the picture; null: nothing. Returns whether the node has a place on the head. */
    select(id) { const what = places.get(id); head.mark(what); world.revision++; return !!what },
    /** The node under a ray in the world (three.js vectors), or null. */
    pick(from, to) {
      const r = head.ray(from.toArray(), to.toArray()), hit = pickHead(head.parts, r.from, r.way, head.data.eyes); if (!hit) return null
      for (const [id, mark] of places) { if (!id.includes('/children/') || !id.startsWith('/defs/')) continue; if (hit.lids ? mark.lids : mark.shapes?.includes(hit.shape)) { const child = id + '/child'; return places.has(child) ? child : id } }
      return null
    },
  }
  if (saved) try { character.setGraph(saved) } catch (e) { console.warn('The saved head does not fit: ' + e.message) }
  return (world.character = character)
}

/** For the layer list: the head from distance functions, and the shared editor on it. */
export async function openAnaSdf(world) { await world.openSdfEditor() }
