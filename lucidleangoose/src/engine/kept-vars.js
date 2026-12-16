// Kept story variables when Lucid Goose is opened on its own (app/ directly, not in foafos): the achievements and
// gates (GOOSE_KEEPS: earth1_righted, parkie_gate, saw_breach ...) are written to this browser's localStorage and
// set again at the next visit. The document is the foafos kept-state format (packages/foafos/src/kept-state.mjs:
// JSON-LD with an inline @vocab, versioned), so a copy can move to a pod as it is.
// Inside foafos (a world beside a story) the page keeps NOTHING itself: the shell keeps the same list in the
// person's pod (FoafKeep), and the page has no storage of its own there (an opaque origin).
// No DOM: the indicator is kept-ui.js. Design: docs/pod-achievements-20261216.md.

import { readKeptState, writeKeptState } from '../../../packages/foafos/src/kept-state.mjs'
import { GOOSE_KEEPS } from './story-world.js'

export const KEPT_KEY = 'lucidgoose.kept-state'
export const KEPT_APP = 'goose'

/**
 * Where this page keeps its variables: 'browser' (top-level, localStorage works), 'shell' (in a foafos world frame:
 * the shell keeps them) or 'memory' (anything else: framed outside foafos, or storage blocked).
 */
export function keptMode({ top, world, storage }) {
  if (world) return 'shell'
  if (!top || !storage) return 'memory'
  try {
    const probe = KEPT_KEY + '.probe'
    storage.setItem(probe, '1')
    storage.removeItem(probe)
    return 'browser'
  } catch {
    return 'memory'
  }
}

/**
 * Keep `names` of the store `vars` (engine/story-vars.js) in `storage` (localStorage). Reads the kept copy and sets
 * it in the store at once, then writes after each change (debounced). Returns status(), document(), clear(), flush().
 * mode 'memory' or 'shell': reads and writes nothing, and status() says so.
 */
export function keepStoryVars({ vars, storage = null, mode = 'browser', names = GOOSE_KEEPS, now = () => Date.now(), delayMs = 300 }) {
  const state = { mode, loaded: false, saved: null, error: null, cleared: false, refused: null }
  let timer = null
  const values = () => {
    const out = {}
    for (const n of names) if (vars.has(n)) out[n] = vars.get(n)
    return out
  }
  function write() {
    timer = null
    if (state.mode !== 'browser' || state.refused) return
    try {
      storage.setItem(KEPT_KEY, writeKeptState({ app: KEPT_APP, names, values: values(), now: now() }))
      state.saved = new Date(now()).toISOString()
      state.error = null
    } catch (e) {
      // full or blocked: say so, and keep going in memory
      state.error = String(e?.message || e)
      state.mode = 'memory'
    }
  }
  if (state.mode === 'browser') {
    let text = null
    try {
      text = storage.getItem(KEPT_KEY)
    } catch {
      state.mode = 'memory'
    }
    if (text) {
      const r = readKeptState(text, { app: KEPT_APP, names })
      if (r.ok) {
        for (const [n, v] of Object.entries(r.values)) vars.set(n, v)
        state.loaded = true
        state.saved = r.saved
      } else if (r.reason === 'newer-format') state.refused = 'newer-format' // never overwrite a later version's copy
      else state.error = 'the kept copy was not readable (' + r.reason + '); it is replaced at the next change'
    }
  }
  const off = vars.on((name) => {
    if (!names.includes(name) || state.mode !== 'browser') return
    state.cleared = false
    clearTimeout(timer)
    timer = setTimeout(write, delayMs)
  })
  return {
    names,
    status: () => ({ ...state, count: Object.keys(values()).length, values: values() }),
    /** The document as it would be written now (Show). */
    document: () => writeKeptState({ app: KEPT_APP, names, values: values(), now: now() }),
    /** Write now (tests; before the page goes). */
    flush() {
      if (timer) {
        clearTimeout(timer)
        write()
      }
      return state.saved
    },
    /**
     * Forget the achievements: delete the kept copy and remove the kept variables from this visit too, so the world
     * goes back as at a first visit (the mirror, the glitch, the gate). A later change is kept again.
     */
    clear() {
      clearTimeout(timer)
      timer = null
      for (const n of names) vars.remove(n)
      clearTimeout(timer)
      timer = null
      if (state.mode === 'browser') {
        try {
          storage.removeItem(KEPT_KEY)
        } catch {}
      }
      state.saved = null
      state.loaded = false
      state.cleared = true
      return true
    },
    dispose: off,
  }
}
