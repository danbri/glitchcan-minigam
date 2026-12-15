// Runtime switches for interleaved A/B measurement (?bench=<id>&benchab=<name>,
// src/bench/runner.js; docs/bench-20261214.md, section 7). A part of the engine
// registers a switch it can flip between frames with no reload: A is off, B is on.
// Only measurement uses them; the page's own options stay in the URL.
const toggles = new Map()

/** name: short id; set(on) applies it from the next frame; get() the current state. */
export function registerToggle(name, { set, get, about = '' }) {
  toggles.set(name, { name, set, get, about })
  return () => toggles.get(name)?.set === set && toggles.delete(name)
}

export function abToggle(name) {
  return toggles.get(name) ?? null
}

export function listToggles() {
  return [...toggles.values()].map(({ name, about, get }) => ({ name, about, on: !!get() }))
}
