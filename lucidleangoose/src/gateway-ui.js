// The gateway in the page (rules: engine/gateway.js): the card on Parkie 17 (a tap or a long press) with "Cross to
// Earth -1" / "Cross back to Earth 1", the mirrored plate on Earth -1 that rights the map, and the "mirrored"
// indicator (compass letters with E and W swapped) while Earth -1 is not righted. The crossing itself is the
// world's (moglob.js world.cross: the dip and a Parkie line). Design: docs/multiverse-20261215.md, section 0h.

import { storyVars } from './engine/story-vars.js'
import { RIGHTED_LINE, gateOpen, gatewayCard, isGatewayUnit } from './engine/gateway.js'
import './gateway.css'

/** The gateway unit a pick hit, or null (a hit on any level of the unit, or its anatomy frame). */
function unitOf(world, hit) {
  const units = world?.parkies?.units ?? []
  for (const o of [hit?.owner, hit?.object]) {
    for (let x = o; x; x = x.parent) {
      const u = units.find((u) => isGatewayUnit(u) && (x === u.frame || x === u.nearObject || x === u.midObject || x === u.far))
      if (u) return u
    }
  }
  return null
}

/**
 * Install once. player: the page's Player; nav(): the navigation (navigation.js, for showCard). Returns the
 * navigation options to merge (cardLines, cardActions) and test hooks.
 */
export function installGateway({ player, nav, vars = storyVars }) {
  const world = () => (player.world?.cross ? player.world : null)

  // ---- the indicator: a small compass with E and W swapped, while the view is mirrored
  const badge = document.createElement('button')
  badge.type = 'button'
  badge.className = 'gate-mirrored'
  badge.hidden = true
  badge.setAttribute('aria-label', 'Mirrored map: on Earth -1 the land is swapped east for west. Tap for how to set it right.')
  badge.title = 'Earth -1: east and west are swapped'
  badge.innerHTML = '<span class="gate-rose" aria-hidden="true"><b class="n">N</b><b class="w">E</b><b class="e">W</b><b class="s">S</b></span><span class="gate-word">Mirrored</span>'
  const note = document.createElement('p')
  note.className = 'gate-note'
  note.setAttribute('role', 'status')
  note.hidden = true
  document.body.append(badge, note)
  function say(text, ms = 6000) {
    note.textContent = text
    note.hidden = false
    clearTimeout(note.timer)
    note.timer = setTimeout(() => (note.hidden = true), ms)
  }
  badge.onclick = () => say('Earth -1 is Earth\'s map in a mirror: the compass is true, but the land is swapped east for west (Ireland lies east of Britain). Tap Parkie at the cab rank by One Canada Square and read its plate to set it right.')

  function mirrored() {
    const w = world()
    return !!w && w.body === 'earth-1' && !w.earth1?.righted
  }
  function tick() {
    const on = mirrored()
    if (badge.hidden === on) badge.hidden = !on
    const w = world()
    // a tap on the gateway unit opens its card (parkie.js onTap)
    if (w?.parkies && w.parkies.onTap !== onTap) w.parkies.onTap = onTap
  }
  const timer = setInterval(tick, 250)

  // ---- the card
  function card(u) {
    const w = world()
    if (!w || !u) return null
    return gatewayCard({ unit: u, body: w.body, earth1: w.earth1 ?? {}, open: gateOpen({ vars }) })
  }
  function act(a, u) {
    const w = world()
    if (!w) return
    if (a.id === 'cross') return w.cross(a.to, { by: 'card' }).catch((e) => say(String(e?.message || e)))
    if (a.id === 'plate') return readPlate(u)
  }
  /** Read the plate the right way round: earth1_righted (the world dips and unmirrors), one line of why. */
  function readPlate(u) {
    const w = world()
    if (!w || w.body !== 'earth-1') return false
    vars.set('earth1_righted', true)
    if (u) w.parkies?.say(u, 'Seventeen. Seventeen is me.')
    say(RIGHTED_LINE, 12000)
    return true
  }
  function actionsFor(u) {
    return (card(u)?.actions ?? []).map((a) => ({ label: a.label, title: a.title, run: () => act(a, u) }))
  }
  function onTap(u, clientX, clientY) {
    const c = card(u)
    const n = nav()
    if (!c || !n?.showCard) return false
    const r = player.canvas?.getBoundingClientRect?.() ?? { left: 0, top: 0 }
    n.showCard(clientX - r.left, clientY - r.top, [u.doc?.title ?? 'Parkie', ...c.lines], actionsFor(u))
    return true
  }

  return {
    /** For navigation.js: the gateway lines and actions on a long press on the unit. */
    cardLines: (hit) => card(unitOf(world(), hit))?.lines ?? [],
    cardActions: (hit) => {
      const u = unitOf(world(), hit)
      return u ? actionsFor(u) : []
    },
    readPlate: () => readPlate(world()?.parkies?.units.find(isGatewayUnit)),
    state: () => ({ mirrored: mirrored(), badge: !badge.hidden, note: note.hidden ? null : note.textContent, open: gateOpen({ vars }), body: world()?.body ?? null }),
    dispose() {
      clearInterval(timer)
      badge.remove()
      note.remove()
    },
  }
}
