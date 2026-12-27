// The entities of the open world: one list and one way in for every character that a person can point at (Squibb, the
// foxes, the gulls, Crumble, Bramble, Parkie, a loris, the nearest person of a crowd, Ana). The Anatomy panel, the
// long-press card and the WebMCP tools all ask this registry. It joins what the world already has: the characters
// that take steering (world.controls), the anatomy (world.anatomy, a placed scene's too), the tree of the editors
// (world.character), the parts of the fields (layer-tree.js) and entities with abilities of their own
// (world.entities, engine/ana/entity.js). No DOM. Table and tools: docs/people-body/entity-tools.md
import { Box3, Matrix4, Quaternion, Vector3 } from 'three'
import { layersOf, visibility } from './layer-tree.js'
import { fieldTargets } from './engine/field-pick.js'
import { partsOf } from './engine/characters/anatomy-view.js'

const low = (id) => String(id).toLowerCase()
// The id of a character is not always the id of its layer or of its anatomy.
const OBJECTS = { squibb: 'dragon', bramble: 'donkey' }
const ALIAS = { dragon: 'squibb' }
/** The model that lucid_open_model opens for a character without a tree in this world. */
const MODELS = { squibb: 'dragon', bramble: 'donkey', crumble: 'crumble', fox: 'fox', foxstreet: 'fox', gull: 'gull', gullstreet: 'gull', redfox: 'sparring', silverfox: 'sparringSilver', ana: 'ana' }
export const pointOf = (x) => x.belly ?? x.at ?? x.c ?? (x.a && x.b ? x.a.map((v, i) => (v + x.b[i]) / 2) : [0, 0, 0])

/** The character whose tree the editors have now (world.character), or null. */
export function treeOwner(w) {
  if (!w) return null
  const own = w.entities?.find((e) => e.tree)
  if (own) return own.id
  if (w.crumble) return w.crumble.camera?.companion && w.bramble ? 'bramble' : w.character ? 'crumble' : null
  const c = w.character
  if (!c) return null
  if (w.sparring) return c.id ?? null
  if (w.dragon === c) return 'squibb'
  if (w.wildlife) return w.wildlife.focus
  if (w.speaker) return 'bramble'
  const ids = w.controls?.list?.() ?? []
  if (c.editKey === 'parkie') return ids.find((id) => /^parkie/i.test(id)) ?? null
  return c.id ?? ids.find((id) => /^loris/.test(id)) ?? null
}

/**
 * world(): the open world; name(id): the display name; page: what the page does (main.js), all optional:
 * selected(entity), nodes(), values(), layers(), anatomy(id, options), close(), refresh(), follow(id).
 */
export function entityRegistry({ world, name = (id) => id, page = {} }) {
  let chosen = null
  const box = new Box3(), one = new Box3(), size = new Vector3(), at = new Vector3()

  function providers() {
    const w = world()
    // a placed scene's characters while the person is in it (worlds/placed.js focus)
    const sub = w?.moglob?.placed?.focus?.()?.sub
    if (!sub?.anatomy?.size) return w?.anatomy ?? new Map()
    return new Map([...(w.anatomy ?? []), ...sub.anatomy])
  }
  // What the editors can do with it: now (its tree is open), select (after select_character), load (made at the first
  // use), or null.
  function treeOf(w, id, own) {
    if (own) return own.tree ? (w.character ? 'now' : 'load') : null
    const owner = treeOwner(w), q = low(id)
    if (owner && (low(owner) === q || low(owner) + 'street' === q)) return 'now'
    if (owner && w.character?.editKey === 'parkie' && q.startsWith('parkie')) return 'now'
    if (w.sparring?.actors?.some((a) => low(a.id) === q)) return 'select'
    if (w.crumble && w.bramble && (q === 'crumble' || q === 'bramble')) return 'select'
    return null
  }
  function list() {
    const w = world(), out = new Map()
    if (!w) return []
    const add = (id, more = {}) => {
      const key = low(ALIAS[id] ?? id)
      out.set(key, { id: ALIAS[id] ?? id, name: more.name ?? name(ALIAS[id] ?? id), own: null, provider: null, ...out.get(key), ...more })
    }
    for (const id of w.controls?.list?.() ?? []) add(id)
    for (const own of w.entities ?? []) add(own.id, { name: own.name, own })
    const owner = treeOwner(w)
    if (owner) add(owner)
    for (const p of providers().values()) {
      const known = out.get(low(ALIAS[p.id] ?? p.id))
      add(p.id, { provider: p, name: known?.name ?? p.name })
    }
    return [...out.values()].map((e) => ({ ...e, tree: treeOf(w, e.id, e.own) }))
  }
  function find(id) {
    const q = low(ALIAS[id] ?? id).trim(), all = list()
    return all.find((e) => low(e.id) === q) ?? all.find((e) => low(e.name) === q) ?? null
  }
  function need(id) {
    const e = find(id)
    if (!e) throw new Error('Unknown character ' + JSON.stringify(id) + '. Here: ' + (list().map((x) => x.id).join(', ') || 'none') + '.')
    return e
  }
  /** The chosen one; at the start the one that the page shows. */
  function selected() {
    const w = world(), q = chosen?.world === w ? chosen.id : treeOwner(w)
    const all = list()
    return all.find((e) => q && low(e.id) === low(q)) ?? all.find((e) => e.provider) ?? null
  }
  const objectOf = (e) => e.own?.object ?? world()?.objects?.get?.(OBJECTS[e.id] ?? e.id) ?? e.provider?.object ?? null

  /** Its tree becomes the one that the editors have. Returns whether it has one now. */
  function take(e) {
    const w = world()
    if (e.tree !== 'select') return !!e.tree
    if (w.sparring) w.sparring.select(w.sparring.actors.findIndex((a) => low(a.id) === low(e.id)))
    else w.crumble.camera.focusCompanion()
    page.refresh?.()
    return true
  }
  function choose(id) {
    const e = need(id)
    chosen = { world: world(), id: e.id }
    page.selected?.(e)
    return e
  }
  const OPEN = ['none', 'anatomy', 'layers', 'nodes', 'values', 'close']
  /** As a tap or the card does it. open: one of OPEN. follow: the view of the person goes to it and follows. */
  async function select(id, { open = 'none', follow = false } = {}) {
    const e = choose(id)
    if ((open === 'nodes' || open === 'values') && !e.tree) throw new Error(noTree(e))
    take(e)
    if (open === 'close') page.close?.()
    else if (open === 'nodes' || open === 'values') await page[open]?.()
    else if (open === 'layers' && e.own?.figure) page.layers?.()
    else if (open !== 'none') page.anatomy?.(e.id, { look: true })
    let note = null
    if (follow) try { await page.follow?.(e) } catch (err) { note = String(err?.message || err) }
    return { ...describe(need(id), { full: true }), ...(note ? { follow_note: note } : {}) }
  }
  const noTree = (e) => e.name + ' has no tree in this world.' + (MODELS[low(e.id)] ? ' lucid_open_model with id ' + MODELS[low(e.id)] + ' opens it.' : '')

  /** The parts of its field, as in the list of scene layers. */
  function rows(e) {
    const w = world(), id = OBJECTS[e.id] ?? e.id, o = objectOf(e)
    // A character of a placed scene has no layer in the world: its own object is the layer.
    const own = w?.layers?.has(id) || w?.layers?.has(e.id) ? w : o?.isObject3D && !e.own ? { layers: new Map([[id, new Set([o])]]), show: (_, on) => (o.visible = on) } : null
    if (!own) return { tree: null, rows: [] }
    const tree = layersOf(own), root = tree.roots.find((r) => r.id === id) ?? tree.roots.find((r) => r.id === e.id)
    return { own, tree, rows: tree.rows.filter((r) => r === root || r.root === root) }
  }
  const rowOut = (r) => ({ part: r.program ? r.id : 'all', name: r.name, on: r.visible(), ...(r.parent?.program ? { in: r.parent.id } : {}) })
  /** Shows or hides one part; returns { row, undo, redo }. */
  function setPart(e, part, on) {
    const { own, tree, rows: all } = rows(e), q = low(part)
    const row = all.find((r) => low(rowOut(r).part) === q) ?? all.find((r) => low(r.name) === q)
    if (!row) throw new Error(e.name + ' has no layer or part ' + JSON.stringify(part) + '. get_person_layers lists them.')
    const view = visibility(own, tree), before = all.map((r) => [r, r.visible()])
    const go = () => { view.toggle(row, on); page.refreshLayers?.() }
    go()
    const back = () => { for (const [r, was] of before) if (r.visible() !== was) r.program ? r.program.setLayerVisible(r.id, was) : own.show(r.id, was); page.refreshLayers?.() }
    return { row: rowOut(row), undo: back, redo: go }
  }

  /** One entity as data. full: with what it does now. */
  function describe(e, { full = false } = {}) {
    const figure = e.own?.figure ?? (e.provider && !e.provider.overlay ? 'character' : null), parts = full ? rows(e).rows.length : null
    return {
      id: e.id,
      name: e.name,
      selected: selected()?.id === e.id,
      has: { anatomy: !!e.provider, layers: figure ? 'person layers' : 'field parts', tree: e.tree, camera_parts: e.own?.parts ?? (e.provider ? 'part ids of get_anatomy' : null), own_actions: !!e.own?.steer },
      ...(full ? { field_parts: parts, ...(e.tree ? {} : { tree_note: noTree(e) }), ...(e.own?.state ? { state: e.own.state() } : {}) } : {}),
    }
  }

  // ---------- where it is, and a camera for it (world units)
  function bounds(e) {
    const o = objectOf(e)
    box.makeEmpty()
    if (!o?.isObject3D) return null
    for (const t of fieldTargets(o)) for (const g of t.program.visibleGroups ?? t.program.groups) if (g.min && g.max && Number.isFinite(g.min.x) && Number.isFinite(g.max.x)) box.union(one.set(g.min, g.max).applyMatrix4(t.matrix))
    if (box.isEmpty()) box.setFromObject(o)
    return box.isEmpty() ? null : box
  }
  function where(e) {
    if (e.own?.at) return e.own.at()
    const o = objectOf(e)
    return o?.isObject3D ? o.getWorldPosition(at).toArray() : null
  }
  /** { target, eye } for a picture of it or of one part. shape: width to height; fov: degrees; from: a direction to use when the front is not known; turn: degrees round it; zoom: 2 is twice as near. */
  function frame(e, { part = null, shape = 4 / 3, fov = 45, from = [0.5, 0.25, 0.85], turn = 0, zoom = 1 } = {}) {
    let target, eye
    if (e.own?.frame) ({ target, eye } = e.own.frame(part ?? 'whole', shape))
    else {
      const b = bounds(e), p = e.provider
      let radius
      if (part != null) {
        if (!p) throw new Error(e.name + ' has no parts with a place: nothing in it has bones or muscles.')
        const q = low(part), x = partsOf(p.read()).find((y) => low(y.id) === q || low(y.name) === q)
        if (!x) throw new Error(e.name + ' has no part ' + JSON.stringify(part) + '. get_anatomy gives the ids.')
        p.object.updateWorldMatrix(true, false)
        const scale = p.object.matrixWorld.getMaxScaleOnAxis()
        target = new Vector3(...pointOf(x)).applyMatrix4(p.object.matrixWorld).toArray()
        radius = Math.max((x.length ?? 0) * 0.6, 0.12 * (p.height ?? 1)) * scale
      } else if (b) {
        target = b.getCenter(at).toArray()
        radius = b.getSize(size).length() / 2
      } else {
        target = where(e)
        if (!target) throw new Error(e.name + ' has no position now.')
        radius = 1
      }
      const half = (fov * Math.PI) / 360, r = (radius * 1.08) / Math.sin(Math.min(half, Math.atan(Math.tan(half) * shape)))
      const way = new Vector3(...from)
      // Characters with anatomy look along +Z of their own frame.
      if (p?.object) way.set(0.55, 0.22, 0.85).applyQuaternion(p.object.getWorldQuaternion(new Quaternion()))
      way.y = Math.min(0.9, Math.max(0.12, way.y / (way.length() || 1)))
      eye = way.normalize().multiplyScalar(r).toArray().map((v, i) => v + target[i])
    }
    const d = new Vector3(...eye).sub(new Vector3(...target)).applyMatrix4(new Matrix4().makeRotationY((turn * Math.PI) / 180)).multiplyScalar(1 / zoom)
    return { target: [...target], eye: d.toArray().map((v, i) => v + target[i]) }
  }

  /** The entity under a hit of the long press: the hit object, or its owner, is a part of it. */
  function of(hit) {
    for (const e of list()) {
      const o = [e.own?.object, e.provider?.object, world()?.objects?.get?.(OBJECTS[e.id] ?? e.id)].filter(Boolean)
      for (const start of [hit?.object, hit?.owner]) for (let x = start; x; x = x.parent) if (o.includes(x)) return e
    }
    return null
  }
  /** Has the Anatomy panel something for it: anatomy, or a tree. */
  const opens = (e) => !!(e?.provider || e?.tree)

  return { list, find, need, providers, selected, choose, take, select, describe, rows: (e) => rows(e).rows.map(rowOut), setPart, where, frame, of, opens, page, OPEN }
}
