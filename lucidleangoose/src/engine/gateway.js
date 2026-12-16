// The gateway between Earth and Earth -1 is in the world: Parkie 17 at the cab rank by One Canada Square on Earth,
// and the same unit, deranged, at the mirrored rank on Earth -1. Its card (tap or long press) offers the crossing;
// the crossing is the dip of earth-mirror.js (a fade, never a flight) and a short Parkie line. On Earth -1 the
// unit's plate is mirrored: reading it rights the map (earth1_righted), the same variable the One Earth story sets.
// The glitch of Earth -1 runs for a minute after each crossing (earth-mirror.js glitchStrength).
// Owner, 2026-12-15: "There was an ageing robot gateway to twin earth ... glitchy (it should only glitch for a
// minute after transit to avoid annoyance). Also did you manage to make the east-is-west map flip? It is very
// confusing so we need narrative way to flip it back". Design: docs/multiverse-20261215.md, section 0h. Pure: no DOM.

/** The story variable that opens the gate while a story runs (the One Earth story sets it). */
export const GATE_VAR = 'parkie_gate'

/**
 * The app's entry point (the address with no route): Moglob at street level by the cab rank at One Canada Square,
 * looking at Parkie 17 from 15 m (story-world.js STORY_PLACES 'cab-rank' is the same view). Section 0h of the multiverse doc.
 */
export const ENTRY_ROUTE = '#moglob?view=aerial&lon=-0.019606&lat=51.504641&range=15&heading=345&pitch=10'

/** Whether a story drives the world now (fink-world.js sets it in a foafos world frame). */
export const gateState = { story: false }

/**
 * Is the gate open? With no story it is open. While a story runs it is shut until the story sets parkie_gate
 * (vars: a store with get(), a Map or a plain object).
 */
export function gateOpen({ story = gateState.story, vars = null } = {}) {
  if (!story) return true
  const v = typeof vars?.get === 'function' ? vars.get(GATE_VAR) : vars?.[GATE_VAR]
  return v === true
}

/** The other Earth. */
export const otherBody = (body) => (body === 'earth-1' ? 'earth' : 'earth-1')

/** A unit that is a gateway: one with an Earth -1 variant (moglob-traffic.js rankParkie, unit 17). */
export const isGatewayUnit = (u) => !!u?.bodies?.['earth-1']

/** The plate as seen: the unit's two digits, reversed on an unrighted Earth -1 (the mirror shows 17 as 71). */
export function plateText(number = 17, { body = 'earth', righted = false } = {}) {
  const s = String(Math.max(0, Math.min(99, number | 0))).padStart(2, '0')
  return body === 'earth-1' && !righted ? [...s].reverse().join('') : s
}

/** Lines Parkie says as it lets a person through (to: the body the person crosses to). */
export const GATE_LINES = Object.freeze({
  'earth-1': Object.freeze(['Mind the mirror. Queue on the right.', 'Through the cabs. Do not touch the glass.', 'Other side. Bring me some oil.']),
  earth: Object.freeze(['Out is in. In is out. Go.', 'Left is right. Go left. Go.', 'Back. Back. Back to the left side.']),
})

/** The line on the card when the gate is shut (a story runs and has not opened it). */
export const SHUT_LINE = 'Gate shut. Not yet, the story says.'

/** The one line shown when the plate rights the map. */
export const RIGHTED_LINE = 'The plate reads 17 the right way round: you were seeing Earth -1 in a mirror. East is east again.'

/**
 * The gateway card of a unit: { lines: [{ text, mirror? }], actions: [{ id, label, title }] }.
 * actions: 'cross' (to the other Earth, when the gate is open) and 'plate' (on an unrighted Earth -1).
 */
export function gatewayCard({ unit, body = 'earth', earth1 = {}, open = true } = {}) {
  if (!isGatewayUnit(unit)) return null
  const n = unit.number ?? 17
  const to = otherBody(body)
  const lines = []
  if (body === 'earth-1') {
    lines.push({ text: 'Deranged rank marshal. The way back to Earth 1.' })
    if (!earth1.righted) {
      lines.push({ text: 'Its unit plate, as the mirror shows it:' })
      lines.push({ text: plateText(n), plate: true, mirror: true, label: 'Unit plate ' + plateText(n) + ', mirrored' })
    }
  } else lines.push({ text: 'Rank marshal. The way through to Earth -1.' })
  const actions = []
  if (body === 'earth-1' && !earth1.righted) actions.push({ id: 'plate', label: 'Read the plate', title: 'Read the mirrored unit plate the right way round: east and west go back' })
  if (open) actions.push({ id: 'cross', label: to === 'earth-1' ? 'Cross to Earth -1' : 'Cross back to Earth 1', title: to === 'earth-1' ? 'Through the gate to the mirrored Earth (a fade to dark; no motion)' : 'Back to Earth (a fade to dark; no motion)', to })
  else lines.push({ text: SHUT_LINE })
  return { lines, actions }
}
