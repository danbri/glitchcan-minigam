// Lucid Goose host. Keep all mutable Drift state local to one world.
const controlsBar = document.createElement('div')
controlsBar.className = 'gooseBar'
controlsBar.innerHTML =
  '<span id="fps">WebGPU</span><button id="tier"></button><button id="vr">VR</button><button id="leave">Scenes</button>'
document.body.appendChild(controlsBar)
const elGoose = (id) => document.getElementById(id)
const qualityButton = elGoose('tier')
qualityButton.textContent = bridge.compact ? 'Compact' : bridge.lite ? 'Lite' : 'Full'
qualityButton.title = 'Switch graphics. Changing renderer restarts Drift City.'
const tierMenu = document.createElement('div')
tierMenu.className = 'tiers'
tierMenu.hidden = true
tierMenu.innerHTML =
  '<b>WebGPU detail</b><p>Changing detail restarts the flight. Your story is saved.</p>'
for (const [id, name] of [
  ['full', 'Full · all city effects'],
  ['lite', 'Lite · reduced effects'],
  ['compact', 'Compact · lighter city geometry'],
]) {
  const button = document.createElement('button')
  button.textContent = name
  button.addEventListener('click', () => {
    tierMenu.hidden = true
    qualityButton.setAttribute('aria-expanded', 'false')
    if (id !== bridge.api.renderer) bridge.quality(id)
  })
  tierMenu.append(button)
}
controlsBar.append(tierMenu)
qualityButton.setAttribute('aria-expanded', 'false')
qualityButton.onclick = () => {
  tierMenu.hidden = !tierMenu.hidden
  qualityButton.setAttribute('aria-expanded', String(!tierMenu.hidden))
  for (const b of tierMenu.querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(b.textContent.startsWith(qualityButton.textContent)))
}
document.body.addEventListener('pointerdown', (e) => {
  if (!controlsBar.contains(e.target)) {
    tierMenu.hidden = true
    qualityButton.setAttribute('aria-expanded', 'false')
  }
})
elGoose('leave').onclick = bridge.scenes
elGoose('vr').hidden = !bridge.vr
elGoose('vr').onclick = bridge.vr
const depart = () => {
  if (NAV.gate) {
    NAV.gate = false
    elGoose('gate').hidden = true
    document.body.classList.remove('gateOn')
  }
  INTRO.started = true
  introSkip(false)
}
const jump = (id) => {
  const d = destById(id)
  if (!d && !placeById(id)) throw new RangeError('Unknown place on Titan')
  depart()
  if (d) hop(d)
  else hopPlace(id)
  return { ...worldWhere(), id }
}
bridge.api = {
  tools: WORLD_TOOLS.map(({ run, ...spec }) => spec),
  call(name, args) {
    return worldToolCall(name, args)
  },
  places: () => PLACES.map(({ id, name, blurb }) => ({ id, name, blurb })),
  jump,
  tour: TOUR.slice(),
  get renderer() {
    return bridge.compact ? 'compact' : bridge.gpu?.lite ? 'lite' : 'full'
  },
  get frames() {
    return bridge.frames
  },
  get status() {
    return bridge.error ? 'error' : bridge.draw ? 'running' : 'preparing'
  },
}
bridge.pause = hostPause
bridge.resume = hostResume
bridge.enterVR = () => {
  if (NAV.gate || INTRO.on) {
    depart()
    goTo('tour')
  }
}
bridge.steer = (sources) => {
  PAD.lx = PAD.ly = PAD.rx = PAD.ry = 0
  for (const source of sources) {
    const a = source.gamepad?.axes
    if (!a?.length) continue
    const axis = (v) => (Math.abs(v) > 0.14 ? v : 0)
    const x = axis(a[2] ?? a[0]),
      y = -axis(a[3] ?? a[1])
    if (source.handedness === 'left') {
      PAD.lx = x
      PAD.ly = y
    }
    if (source.handedness === 'right') {
      PAD.rx = x
      PAD.ry = y
    }
    if (x || y) lastInput = clock
  }
}
bridge.next = (back = false) => {
  const tour = NAV.tour
  if (tour) bridge.stop = tour.i + 1
  if (back) bridge.stop = (bridge.stop + TOUR.length - 2) % TOUR.length
  jump(TOUR[bridge.stop++ % TOUR.length])
}
bridge.teardown = () => {
  hostPause()
  disposeTitanMedia()
}
function startFallback(message, reason) {
  if (bridge.closed) return
  bridge.error = reason || message
  if (!bridge.compact) {
    bridge.retry()
    return
  }
  fail(message, reason)
}
elGoose('exploreCity').onclick = () => {
  audioSetOn(false)
  jump('home')
  showControlsHint()
}
const dest = location.searchParams.get('place')
if (dest && (destById(dest) || placeById(dest))) jump(dest)
else if (bridge.immersive) {
  jump('orbit')
  bridge.stop = 1
} else if (location.searchParams.has('tour')) {
  const route = location.searchParams.get('tour')
  bridge.api.call('start_tour', { route: route === 'short' || route === 'full' ? route : 'grand' })
} else {
  INTRO.started = true
  gateShow()
}
init().catch((e) => startFallback('WebGPU failed to start', String(e?.message || e)))
