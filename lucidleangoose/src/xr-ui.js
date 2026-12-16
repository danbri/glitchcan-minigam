import { enterWorldXR, unavailable } from './engine/world-xr.js'
import { vrButton, xrReason } from './engine/xr-control.js'
import { catalog } from './catalog.js'
import { worlds } from './worlds/index.js'

const extra = [
  ['london?view=pier&time=night', 'Greenland Pier', 'Docklands at night'],
  ['patrol', 'Squibb on patrol', 'Canary Wharf'],
  ['fox', 'Red fox', 'Docklands'],
  ['gull', 'Herring gull', 'Docklands'],
  ['crumble', 'Crumble', 'Docklands'],
  ['crumble?view=bramble', 'Bramble in the city', 'Docklands'],
  ['rookstorm?watch', 'Watch Rookstorm', 'Canary Wharf'],
]
// The scene VR opens when there is none behind the page (the multiverse map opened by its link): the app's default.
const FIRST = { id: 'dragon', name: 'Squibb', place: 'Guarding' }

/**
 * A copy of the VR button for a page that covers the toolbar (the multiverse map's header, the Lucid gallery's):
 * the same control (refresh keeps its state, a tap runs the same start), not a second VR path.
 */
export function addVRButton(before, className = '') {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = className
  b.dataset.vr = ''
  b.hidden = true
  b.append(document.createElement('span'))
  before?.before(b)
  return b
}

/**
 * The one VR control of the app: the toolbar's VR button (#world-xr), for every world and view. WebXR is detected
 * once. Shown wherever navigator.xr exists; disabled with the reason as its title when the browser reports no
 * immersive-vr or the view is still loading. Over the multiverse map, the Lucid gallery or the node studio it closes
 * the page and shows the scene behind it; with no scene loaded yet it opens FIRST inside the session, with the
 * headset's scene list open.
 * overlay: { open(), leave() } for the page over the scene. docs/xr-everywhere-20261215.md
 */
export function worldXR(player, { rook, report, visit, route, update, mute, move, overlay }) {
  const items = [
    ...worlds.map(({ id, name, place }) => ({ id, name, place })),
    ...extra.map(([id, name, place]) => ({ id, name, place })),
    ...catalog.map((entry) => ({
      id: route(entry).slice(1),
      name: entry.title,
      place: 'Lucid · ' + entry.category,
    })),
  ]
  const button = document.querySelector('#world-xr')
  const setting = document.querySelector('#xr-mode')
  const setup = document.querySelector('#xr-setup')
  // The comfort setting (world-xr.js fixedOrigin): kept in this browser.
  const origin = document.querySelector('#xr-origin')
  const ORIGIN = 'lucidgoose.xrorigin'
  try {
    if (localStorage.getItem(ORIGIN) === 'fixed') origin.value = 'fixed'
  } catch {}
  origin.onchange = () => {
    try {
      localStorage.setItem(ORIGIN, origin.value)
    } catch {}
  }
  const requested = new URLSearchParams(location.search).get('screen')
  // 'none' | 'checking' | 'yes' | 'unsupported'
  let state = navigator.xr?.requestSession ? 'checking' : 'none'
  let busy = false,
    startMenu = false
  setting.value = requested === '0' ? 'stereo' : requested === '1' ? 'screen' : 'auto'
  function screen() {
    return (
      !!player.world?.expedition ||
      setting.value === 'screen' ||
      (setting.value === 'auto' && player.quality.headset && !player.world?.rooks?.duel)
    )
  }
  // Over the map or the gallery a tap opens VR too (start); elsewhere a world must be loaded.
  const ready = () => !!player.world || !!overlay?.open()
  function refresh() {
    const look = vrButton({ state, busy, immersive: player.immersive, ready: ready(), screen: screen() })
    button.hidden = look.hidden
    button.disabled = look.disabled
    setup.hidden = state === 'none'
    button.title = look.title
    button.setAttribute('aria-label', button.title)
    button.querySelector('span').textContent = look.label
    for (const copy of document.querySelectorAll('[data-vr]')) {
      copy.hidden = look.hidden
      copy.disabled = look.disabled
      copy.title = look.title
      copy.setAttribute('aria-label', look.title)
      copy.querySelector('span').textContent = look.label
    }
    rook.refreshXR(screen(), busy)
  }
  function action(world) {
    const control = (id, label) => ({ label, run: () => document.getElementById(id)?.click() })
    if (world?.expedition) return { label: 'Next stop', run: () => world.expedition.next?.() }
    // #titancity: the next stop of Drift's Grand tour (titan-city.js nextStop); a cut in stereo, a glide on a screen
    if (world?.titanCity?.nextStop) return { label: 'Next stop', run: () => world.titanCity.nextStop({ instant: !!player.xr && !player.xr.screenMode }) }
    if (world?.rooks?.duel) return { label: 'Cast' }
    if (world?.rooks) return control('rook-clash', 'Clash')
    if (world?.patrol) return control('patrol-lure', 'Lure')
    if (world?.dragon) return control('cast', 'Lure')
    if (world?.speaker) return control('portrait-play', 'Speak')
    if (world?.sparring) return control('spar-cue', 'Spar')
    if (world?.whaleRun) return control('whale-next', 'Next dive')
    if (world?.crumble || world?.wildlife?.subject) return control('wild-cue', 'Call')
    return control('play', player.paused ? 'Play' : 'Pause')
  }
  function error(e) {
    player.xrError = e.name + ' · ' + e.message
    if (player.world?.rooks?.duel) rook.warn(e)
    else report(e.name === 'NotSupportedError' ? Error(unavailable) : e)
  }
  const ui = {
    items,
    action,
    update,
    mute,
    report: error,
    refresh,
    fixedOrigin: () => origin.value === 'fixed',
    // world-xr.js: a scene to open inside the session when there is none (set per start), and the scene list
    // open at the start (from the map or the gallery)
    openWorld: null,
    startWithMenu() {
      const open = startMenu
      startMenu = false
      return open
    },
    // the left stick's move over the ground (navigation.js xrMove)
    move,
    duel: rook.duel,
    current() {
      const id = location.hash.slice(1)
      const plain = id.split('?')[0]
      if (player.view?.lucid && !player.world.studio) {
        const entry = catalog.find(
          (e) => plain === 'lucid/' + e.slug || plain === e.slug.replace('/', '.'),
        )
        return entry ? route(entry).slice(1) : null
      }
      if (player.world?.preset?.id === 'london' && player.world.preset.night) return extra[0][0]
      if (player.world?.rooks && !player.world.rooks.duel) return 'rookstorm?watch'
      if (!id && player.world?.dragon) return 'dragon'
      return items.some((row) => row.id === id) ? id : plain
    },
    visit,
  }
  async function start(flat = screen()) {
    if (busy) return
    if (player.xr) return player.xr.exit()
    if (!ready() || state === 'unsupported') return
    busy = true
    refresh()
    try {
      // The map or the gallery: close it (back to the scene behind, if any); the headset's list takes its place.
      // the map with nothing behind it: the headset's scene list opens at the start (the map in VR)
      const over = !!overlay?.open()
      startMenu = over && !player.world
      if (over) overlay.leave()
      ui.openWorld = player.world ? null : () => visit(FIRST)
      if (player.world?.rooks?.duel) rook.prepareVR()
      await enterWorldXR(player, ui, flat)
    } catch (e) {
      error(e)
    } finally {
      busy = false
      refresh()
    }
  }
  button.onclick = () => start()
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('[data-vr]')) start()
  })
  setting.onchange = refresh
  rook.onVR(
    () => start(),
    () => start(true),
  )
  refresh()
  if (state === 'checking') {
    Promise.resolve(navigator.xr.isSessionSupported?.('immersive-vr') ?? true)
      .then((yes) => {
        state = yes ? 'yes' : 'unsupported'
        refresh()
      })
      .catch(() => {
        state = 'yes'
        refresh()
      })
  }
  return { refresh, reason: () => xrReason(state) }
}
