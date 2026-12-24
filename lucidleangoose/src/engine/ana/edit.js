// Ana for the shared editors: the slots, the text and the node graph of live-session.js and node-editor.js. Record: docs/people-body/head-tree.md.
import { FIRST, pickToe } from './foot-doc.js'
import { HEAD, headData, headTree, useHead } from './head-doc.js'
import { pickHead } from './head-pick.js'
import { firstShapes, reshape } from './suit-body.js'

/** One line for the person who opens the editor. */
export const NOTE = 'Her head and her body come from distance functions. The hands are still a mesh. A change of the body shows on the skin and the underwear, not on the clothes.'

/** Loads the analytic head and makes world.character, the same interface as the dragon, the fox and the gull. saved: a document of an earlier visit. */
export async function makeEditable(world, ana, saved) {
  if (world.character) return world.character
  const head = await ana.functions(), base = { ...head.start, toes: FIRST, body: firstShapes() }; useHead(base); let toes = JSON.stringify(FIRST)
  // The feet follow on their own thread: the picture shows the newest list as soon as its bricks are there.
  const feet = (list) => { const now = JSON.stringify(list); if (now === toes) return; toes = now; ana.toes(() => world.revision++).then((f) => f.set(list)).catch((e) => console.error(e)) }
  const { doc, places } = headTree(base)
  // The same document until a change: the editors compare it to see that another program changed the head.
  let anatomy = { lucidDocument: doc, name: doc.title }
  const character = {
    editKey: HEAD, note: NOTE, toesNote: 'A change makes only the near blocks of both feet again. Tap a toe to choose it.',
    get anatomy() { return anatomy },
    getGraph: () => structuredClone(anatomy.lucidDocument),
    /** Throws, and leaves the picture as it was, when the document cannot be drawn. */
    setGraph(next) { const data = headData(next, base); head.setData(data); reshape(data.body); feet(data.toes); anatomy = { lucidDocument: next, name: doc.title }; world.revision++ },
    /** Marks the shapes of a node of the document in the picture; null: nothing. Returns whether the node has a place on the head. */
    select(id) { const what = places.get(id); head.mark(what?.toe == null && !what?.body ? what : null); world.revision++; return !!what },
    /** The node under a ray in the world (three.js vectors), or null. */
    pick(from, to) {
      const lines = ana.feetRays?.(from.toArray(), to.toArray()), toe = lines ? pickToe(headData(anatomy.lucidDocument, base).toes, lines) : -1; if (toe >= 0) return '/defs/toes/children/' + toe + '/child'
      const r = head.ray(from.toArray(), to.toArray()), hit = pickHead(head.parts, r.from, r.way, head.data.eyes); if (!hit) return null
      for (const [id, mark] of places) { if (!id.includes('/children/') || !id.startsWith('/defs/')) continue; if (hit.lids ? mark.lids : mark.shapes?.includes(hit.shape)) { const child = id + '/child'; return places.has(child) ? child : id } }
      return null
    },
  }
  // A document of a visit before the toes or the body were in it.
  const more = saved?.defs ? Object.keys(doc.defs).filter((k) => !saved.defs[k]) : []
  if (more.length) saved = { ...saved, title: doc.title, notes: doc.notes, defs: Object.fromEntries(Object.keys(doc.defs).map((k) => [k, saved.defs[k] ?? doc.defs[k]])), root: { ...saved.root, children: doc.root.children } }
  if (saved) try { character.setGraph(saved) } catch (e) { console.warn('The saved head does not fit: ' + e.message) }
  return (world.character = character)
}

/** For the layer list: the shared editor on her head from distance functions, on her body, or on her toes. */
export async function openAnaSdf(world, part = 'head') { await world.openSdfEditor(part) }
