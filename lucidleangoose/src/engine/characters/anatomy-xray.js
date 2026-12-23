// The anatomy debug view on a character: a provider that a world registers for each character with anatomy
// (world.anatomy, a Map by character id), with the x-ray (the skin as a ghost or hidden, the inner field of
// bones, sinew, fat, muscles and joints drawn by the field renderer in the same scene, depth-correct) and a
// clock of its own (pause, one step, slow motion). Nothing is made and nothing is read while the look is the
// plain one and no panel watches: the cost when off is one comparison a frame.
// Design: docs/anatomy-panel-20261215.md. The page part (panel, overlay, tool): src/anatomy-panel.js.
import { implicit } from '../implicit.js'
import { ANATOMY_LAYERS, LAYER_DEF, innerChannels, innerFieldDoc } from './anatomy-view.js'

/** lower.w of a ghost region (field-shader.js ghostCut): 2 + the share of pixels kept face-on. */
export const GHOST_FADE = 2.06
export const PLAIN_LOOK = Object.freeze({ skin: 'solid', layers: Object.freeze([]) })
const sameLook = (a, b) => a.skin === b.skin && a.layers.length === b.layers.length && a.layers.every((l, i) => l === b.layers[i])

/**
 * A clock for one character: rate (1 normal, below 1 slow motion), paused (the person's, from the panel), one step
 * while paused, held (a function: true while the scene that drives the character is paused, such as the rooftop
 * stand's own pause) and time (the character's own seconds). Everything that moves the skin (the mind, the soft
 * layer, the wing model, sines of time) runs on tick(dt) and time, never on the world's time: paused, nothing moves.
 */
export function characterClock(time = 0) {
  let pending = 0
  const clock = {
    rate: 1,
    paused: false,
    held: null,
    time,
    /** One frame of 1/60 s on the next world step (while paused). */
    stepOnce() {
      pending++
    },
    /** The time step the character takes this frame. */
    scale(dt) {
      if (clock.held?.()) return 0
      if (pending > 0) {
        pending--
        return dt > 0 ? 1 / 60 : 0
      }
      if (clock.paused) return 0
      return dt * clock.rate
    },
    /** scale(dt), and the character's time moves on by it. */
    tick(dt) {
      const step = clock.scale(dt)
      clock.time += step
      return step
    },
  }
  return clock
}

/**
 * Register a character's anatomy. spec: { id, name, height (m), object (the Object3D of the actor frame),
 * read() (the state: anatomy-view.js readAnatomy, or anatomy-rig.js rigState), skins() (the skin's field
 * programs), hideSkin(on), soft (a soft-runner.js runner, or null), reach ({ part id: metres } of GPU-moved
 * parts), and optionally ghost(on) (in place of ghosting skins(): a skin that shares its program) and place()
 * (move object to the character, called only while the look or a panel needs it); clock: false for a
 * character on a shared clock (the panel's pause, step and rate are off for it) }.
 * Returns the provider; the world calls provider.frame() after each step of the character.
 */
export function registerAnatomy(world, spec) {
  world.anatomy ??= new Map()
  // a character that runs on a shared clock (a person of the crowd) has no clock of its own: fixed
  const clock = characterClock(world.time ?? 0)
  if (spec.clock === false) clock.fixed = true
  let look = PLAIN_LOOK,
    inner = null,
    state = null,
    watched = false,
    marked = new WeakSet()
  const channels = { softReach: 0 }
  function ghost(on) {
    // a character whose skin shares its program with others (a person in the crowd's slots) ghosts itself
    if (spec.ghost) return spec.ghost(on)
    for (const program of spec.skins()) {
      if (!program) continue
      for (const list of [program.groups, program.visibleGroups])
        for (const g of list ?? []) {
          const want = on ? GHOST_FADE : 0
          if ((g.fade ?? 0) === want) continue
          g.fade = want
          g.boundsVersion++
        }
      if (on) marked.add(program)
    }
  }
  function build() {
    spec.place?.()
    const first = spec.read()
    const doc = innerFieldDoc(first, { reach: spec.reach ?? {} })
    inner = implicit(doc)
    inner.name = spec.name + ' anatomy'
    spec.soft?.attach(inner.program)
    spec.object.add(inner)
    state = first
  }
  function showLayers(layers) {
    const entries = ANATOMY_LAYERS.filter((l) => inner.program.layerTree.some((n) => n.name === LAYER_DEF[l])).map((l) => ['/' + LAYER_DEF[l], layers.includes(l)])
    inner.program.setLayerVisibility(entries)
    inner.visible = layers.length > 0
  }
  const provider = {
    id: spec.id,
    name: spec.name,
    height: spec.height,
    object: spec.object,
    /** True: the panel shows only lines over the picture (a world with its own renderer, such as Ana's). */
    overlay: !!spec.overlay,
    clock,
    get look() {
      return look
    },
    /** The latest state (null while nothing watches). */
    get state() {
      return state
    },
    get inner() {
      return inner
    },
    /** A panel or tool watches this character: read its state every frame even with the plain look. */
    watch(on) {
      watched = !!on
      if (watched && !state) state = spec.read()
    },
    /** Read the state now (a tool's call). */
    read() {
      spec.place?.()
      state = spec.read()
      return state
    },
    /** Set the look: { skin: solid | ghost | off, layers: [...] }. */
    apply(next = PLAIN_LOOK) {
      if (sameLook(next, look)) return
      look = sameLook(next, PLAIN_LOOK) ? PLAIN_LOOK : { skin: next.skin, layers: [...next.layers] }
      ghost(look.skin === 'ghost')
      spec.hideSkin(look.skin === 'off')
      if (look.layers.length && !inner && !spec.overlay) build()
      if (inner) showLayers(look.layers)
      world.revision = (world.revision ?? 0) + 1
    },
    /** After each step of the character: the inner field follows the body; a new skin program is ghosted too. */
    frame() {
      if (look === PLAIN_LOOK && !watched) return
      if (look.skin === 'ghost') for (const p of spec.skins()) if (p && !marked.has(p)) ghost(true)
      if (!inner?.visible && !watched) return
      // a character drawn by matrix (a fleet unit, a crowd slot) moves its frame object here, only while shown
      spec.place?.()
      state = spec.read()
      if (inner?.visible) {
        channels.softReach = spec.soft?.mode === 'gpu' ? 1 : 0
        inner.setChannels(innerChannels(state, channels))
      }
    },
    dispose() {
      provider.apply(PLAIN_LOOK)
      inner?.removeFromParent()
      inner = null
      if (world.anatomy?.get(spec.id) === provider) world.anatomy.delete(spec.id)
    },
  }
  world.anatomy.set(spec.id, provider)
  return provider
}
