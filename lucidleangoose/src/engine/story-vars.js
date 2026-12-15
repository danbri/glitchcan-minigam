// Story variables of the page: the state a FINK story shares with the world
// (gates such as ready_for_wizards, results such as saw_breach). One store a
// page, kept across scene changes; worlds read it (placed-scenes.js gates and
// event triggers), tools and links write it. No DOM.
// Writers: the set_story_var tool (webmcp-world.js), the vars= key of a deep
// link (time-place.js SHARE_KEYS), and a FINK story's variable-changed
// messages through the world's guest adapter (fink-world.js, story-world.js).
// Design: docs/multiverse-20261215.md, sections 0a and "FINK ties them together".

/** Ink variable names: a letter or _, then letters, digits or _ (at most 64). */
export const VAR_NAME = /^[A-Za-z_]\w{0,63}$/

/** A value a story variable can hold: a boolean, a finite number or a short string (ink's types less lists). */
export function storyValue(v) {
  if (typeof v === 'boolean') return v
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.length <= 200) return v
  throw new TypeError('A story variable holds a boolean, a finite number or a string of 200 characters or fewer')
}

/** Read a tool's text value: "true" and "false" are booleans, a number is a number, anything else is text. */
export function parseStoryValue(text) {
  const t = String(text)
  if (t === 'true' || t === 'false') return t === 'true'
  if (t.trim() !== '' && Number.isFinite(Number(t))) return Number(t)
  return storyValue(t)
}

/** A store of story variables: get, set, remove, all, on (change listener), clear. */
export function createStoryVars() {
  const map = new Map()
  const listeners = new Set()
  const tell = (name, value) => {
    for (const f of listeners) f(name, value)
  }
  return {
    /** The Map itself (read only by convention): gateOpen and eventDue take a Map. */
    map,
    get: (name) => map.get(name),
    has: (name) => map.has(name),
    set(name, value) {
      if (!VAR_NAME.test(String(name))) throw new TypeError('Not a story variable name: ' + JSON.stringify(name))
      const v = storyValue(value)
      if (map.get(name) === v) return v
      map.set(name, v)
      tell(name, v)
      return v
    },
    remove(name) {
      if (!map.delete(name)) return false
      tell(name, undefined)
      return true
    },
    all: () => Object.fromEntries(map),
    on(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    clear() {
      for (const name of [...map.keys()]) this.remove(name)
    },
  }
}

/** The page's store. */
export const storyVars = createStoryVars()
