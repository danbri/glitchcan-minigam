import { enterWorldXR, unavailable } from './engine/world-xr.js'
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
export function worldXR(player, { rook, report, visit, route, update, mute, move }) {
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
  let supported = !!navigator.xr?.requestSession
  let busy = false
  setting.value = requested === '0' ? 'stereo' : requested === '1' ? 'screen' : 'auto'
  function screen() {
    return (
      !!player.world?.expedition ||
      setting.value === 'screen' ||
      (setting.value === 'auto' && player.quality.headset && !player.world?.rooks?.duel)
    )
  }
  function refresh() {
    const duel = player.world?.rooks?.duel
    button.hidden = !supported || !!duel
    button.disabled = busy || !player.world
    setup.hidden = !supported
    button.title = player.immersive
      ? 'Exit VR'
      : screen()
        ? 'Enter VR on a stationary screen'
        : 'Enter stereo VR'
    button.setAttribute('aria-label', button.title)
    button.querySelector('span').textContent = player.immersive ? 'Exit' : 'VR'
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
    if (busy || !player.world) return
    if (player.xr) return player.xr.exit()
    busy = true
    refresh()
    try {
      if (player.world.rooks?.duel) rook.prepareVR()
      await enterWorldXR(player, ui, flat)
    } catch (e) {
      error(e)
    } finally {
      busy = false
      refresh()
    }
  }
  button.onclick = () => start()
  setting.onchange = refresh
  rook.onVR(
    () => start(),
    () => start(true),
  )
  refresh()
  if (supported && navigator.xr.isSessionSupported) {
    navigator.xr
      .isSessionSupported('immersive-vr')
      .then((yes) => {
        supported = !!yes
        refresh()
      })
      .catch(() => {})
  }
  return { refresh }
}
