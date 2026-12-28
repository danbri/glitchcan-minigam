import { addVRButton, worldXR } from './xr-ui.js'
import { rookPanel } from './rook-panel.js'
import { liveSession, currentCharacter } from './live-session.js'
import { anaStage } from './ana-stage.js'
import { sparPanel } from './spar-panel.js'
import { whalePlayer } from './whale-player.js'
import { PlaybackWatch } from './playback-watch.js'
import { acts } from './worlds/sky-route.js'
import { renderLayers } from './scene-layers.js'
import { attachAgentControls, bindXMPP, registerActors } from './engine/agent-control.js'
import { eyeLabels, retiredRoute } from './engine/placed-scenes.js'
import { GEO_WORLDS, installTitanTools, installWorldTools } from './engine/webmcp-world.js'
import { markerOption } from './engine/cameras.js'
import { keepStoryVars, keptMode } from './engine/kept-vars.js'
import { storyVars } from './engine/story-vars.js'
import { installKeptUI } from './kept-ui.js'
import { cameraView } from './camera-view.js'
import { compositorView } from './compositor-view.js'
import { compositorPanel } from './compositor-panel.js'
import { compositorTools } from './compositor-tools.js'
import { entityRegistry } from './entities.js'
import { anatomyPanel } from './anatomy-panel.js'
import { installNavigation } from './navigation.js'
import { installGateway } from './gateway-ui.js'
import { installPictureHouseEntry } from './picture-house-entry.js'
import { ENTRY_ROUTE } from './engine/gateway.js'
import { peekGovernor } from './engine/governor.js'
import { benchApi } from './bench/api.js'
import { portrait } from './portrait.js'
import './touch.js'
import './scalar-scrub.css'
import './sexpr-view.css'
import {
  createElement,
  Glasses,
  Shield,
  Feather,
  Wind,
  Footprints,
  SkipForward,
  PawPrint,
  AudioLines,
  Flame,
  Workflow,
  Gem,
  ScanEye,
  Moon,
  Sun,
  EyeOff,
  VolumeX,
  Volume2,
  Layers,
  LayoutGrid,
  SlidersHorizontal,
  Maximize,
  Minimize,
  FolderOpen,
  X,
  Pause,
  Play,
  ChevronUp,
  RotateCcw,
  MapPin,
  GalleryHorizontalEnd,
  Mountain,
  Box,
  Waves,
  Orbit,
  Building2,
  Plane,
  Atom,
  Download,
  Waypoints,
  FileBox,
  Cloud,
  Spline,
} from 'lucide'
import { Vector3 } from 'three'
import { Player } from './engine/player.js'
import { openFile } from './engine/import.js'
import { createGallery } from './gallery.js'
import { adjustment, fitted } from './gallery-variants.js'
import { catalog, byHash } from './catalog.js'
import { createLucid, openLucid } from './engine/lucid.js'
import { encounter } from './encounter.js'
import { sexprToScene } from './engine/lucid-sexpr.js'
import { installDriftPanel } from './drift-panel.js'
import { setup, worlds } from './worlds/index.js'
import { sceneSound } from './scene-sound.js'
import { setupClaudio } from './claudio-controls.js'
import { setupAtlas } from './atlas-controls.js'
import { sourcesPanel } from './sources-panel.js'
import { timePlacePanel } from './time-place-panel.js'
import { flyLink } from './time-place.js'
import { toolsPanel } from './tools-panel.js'
import { multiverseMap } from './multiverse-map.js'
import { BODIES, MAP_ROUTE, SITES, multiversePlaces } from './multiverse.js'
import './scene-shell.css'

const $ = (s) => document.querySelector(s)
// ?debug (or ?fps) shows the frame counter and motion-phase labels over the view;
// the default view keeps them off (docs/sources-and-credits-20261214.md).
const debugView = /(^|[?&])(debug|fps)(=|&|$)/.test(location.search.slice(1))
$('#meter').hidden = !debugView
$('#counter').checked = debugView
// The "i" and the Sources panel (engine/sources.js registry).
const sources = sourcesPanel({
  getWorld: () => window.player?.world,
  getCanvas: () => window.player?.outputCanvas,
  viewport: $('#viewport'),
  note: () => {
    const r = window.player?.renderer?.state
    if (!r || r.active === 'webgpu') return null
    return r.active === 'webgl2'
      ? 'WebGL2, a lossy fallback (' + r.reason + '). Not drawn: ' + r.missing.join('; ') + '.'
      : 'No renderer: ' + r.reason
  },
  // why the VR button is hidden or disabled (xr-ui.js xrReason)
  vr: () => xrReason(),
})
let xrReason = () => null
const icon = (node) => createElement(node, { 'aria-hidden': true })
const icons = {
  Glasses,
  Shield,
  Building2,
  Moon,
  Sun,
  EyeOff,
  Volume2,
  Flame,
  Feather,
  Wind,
  Footprints,
  SkipForward,
  PawPrint,
  AudioLines,
  Workflow,
  Gem,
  ScanEye,
  VolumeX,
  Layers,
  LayoutGrid,
  SlidersHorizontal,
  Maximize,
  FolderOpen,
  X,
  Pause,
  ChevronUp,
  RotateCcw,
  MapPin,
  GalleryHorizontalEnd,
}
for (const el of document.querySelectorAll('[data-icon]')) el.replaceWith(icon(icons[el.dataset.icon]))
const asset = (path) => window.meridianResource?.(path) ?? path
const tags = {
  atlas: [[Orbit, 'Terrain splats']],
  thames: [[Building2, 'Geodata'], [Feather, 'Wildlife']],
  orchard: [[Spline, 'Muscles'], [Feather, 'Contact']],
  ana: [[Spline, 'Muscles'], [Footprints, 'Balance']],
  orchid: [[Orbit, 'SDF'], [Spline, 'Animation']],
  dragon: [
    [Orbit, 'SDF'],
    [Spline, 'Animation'],
  ],
  donkey: [
    [Orbit, 'SDF'],
    [AudioLines, 'Voice'],
  ],
  rookstorm: [
    [Building2, 'Geodata'],
    [Feather, 'Flocks'],
  ],
  drift: [
    [Building2, 'Drift cells'],
    [Orbit, 'WGSL fields'],
  ],
  frontier: [
    [Mountain, 'Streaming terrain'],
    [Orbit, 'LOD'],
  ],
  splats: [[Cloud, 'Splat studio']],
  titan: [
    [Mountain, 'Procedural'],
    [Orbit, 'SDF'],
    [Box, 'glTF'],
  ],
  titancity: [
    [Building2, 'Procedural city'],
    [Mountain, 'Terrain pyramid'],
    [Orbit, 'SDF'],
  ],
  london: [
    [Building2, 'Geodata'],
    [Waves, 'Water'],
    [Plane, 'Traffic'],
  ],
  rig: [
    [Orbit, 'SDF'],
    [Waypoints, 'Constraints'],
    [Spline, 'Animation'],
  ],
}
const names = {
  frost: 'Frost · your wizard',
  ember: 'Rival wizard',
  claimed: 'Claimed rooftops',
  frostFlock: 'Frost’s ravens',
  emberFlock: 'Rival ravens',
  confluence: 'Clash light',
  redFox: 'Red fox',
  silverFox: 'Silver fox',
  guardHairs: 'Fur · Gaussian splats',
  glade: 'Woodland clearing',
  crumble: 'Crumble',
  lorises: 'Slow lorises',
  branches: 'Branches',
  fox: 'Red fox',
  gull: 'Herring gull',
  foxStreet: 'Street fox',
  gullStreet: 'Kerbside gull',
  wharfBirds: 'Gull flock',
  meadow: 'Meadow',
  swifts: 'River swifts',
  caldera: 'Basalt caldera',
  dragon: 'Squibb',
  embers: 'Flame and embers',
  beacon: 'Lucid lure',
  terrain: 'Mountain terrain',
  city: 'City & transit',
  gates: 'SDF gates',
  spacecraft: 'Voyager spacecraft',
  water: 'Reflective water',
  land: 'Streets & parks',
  buildings: 'Buildings',
  traffic: 'Boats & aircraft',
  wharfDetail: 'Street & roof details',
  donkey: 'Bramble',
  bramble: 'Bramble',
  whale: 'Humpback whale',
  spray: 'Spray & foam',
  buoy: 'Physics buoy',
  probe: 'SDF probe',
  platform: 'Landing pad',
  dust: 'Splat dust',
  model: 'glTF model',
  splats: 'Gaussian splats',
  sdf: 'SDF model',
}
const element = (tag, text) => {
  const el = document.createElement(tag)
  el.textContent = text
  return el
}
let index = 0,
  pins = [],
  frames = 0,
  work = 0,
  waitAtStart = 0,
  timing = null,
  startFrame = 0,
  idleCounter,
  player,
  timer
function report(error) {
  $('#error').hidden = false
  $('#loading').hidden = true
  // The offline file does not hold Ana: her body, hair and clothes are about 17 MB (scripts/offline.mjs).
  const absent = window.meridianResource && /^#ana\b/.test(location.hash)
  $('#error').textContent = absent ? 'Ana is not in this offline copy. Open her at danbri.github.io/glitchcan-minigam/lucidleangoose/app/#ana' : error.message
  clearTimeout(timer)
  if (player?.world) timer = setTimeout(() => ($('#error').hidden = true), 5500)
  try {
    mapUI.arrived()
  } catch {}
}
try {
  player = window.player = new Player($('#viewport'))
  if (new URLSearchParams(location.search).get('quality') === 'lite') {
    $('#resolution').value = 'lite'
    player.quality.setLite(true)
    player.resize()
  }
} catch (e) {
  report(Error('Unable to initialize graphics. Check browser acceleration.'))
  throw e
}

// Keep the scene suspended only while this dialog owns the view. A paused
// scene should stay paused after browsing, including a duel mid-flight.
const library = $('#scene-library')
const picker = $('#scene-picker')
let wasSuspended
function closeScenes() {
  if (!library.open) return
  library.close()
  player.world?.expedition?.resume?.()
  picker.setAttribute('aria-expanded', 'false')
  player.last = null
  player.suspended = wasSuspended
  resetWatch()
}
picker.onclick = () => {
  closePanels()
  wasSuspended = player.suspended
  player.suspended = true
  encounterUI.mute()
  portraitUI.mute()
  sparUI.mute()
  rookUI.mute()
  picker.setAttribute('aria-expanded', 'true')
  player.world?.expedition?.pause?.()
  library.showModal()
  const current = library.querySelector('[aria-current="true"]')
  if (current) {
    current.focus({ preventScroll: true })
    current.scrollIntoView({ block: 'nearest' })
  } else $('#worlds').scrollTop = 0
}
$('#close-scenes').onclick = closeScenes
library.oncancel = (event) => {
  event.preventDefault()
  closeScenes()
}
library.onkeydown = (event) => {
  event.stopPropagation()
  const current = event.target.closest('#worlds button')
  if (!current || !event.key.startsWith('Arrow')) return
  const grid = $('#worlds')
  const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length
  const cards = Array.from(grid.children)
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }
  event.preventDefault()
  cards[cards.indexOf(current) + step[event.key]]?.focus()
}
library.onclick = (event) => {
  if (event.target !== library) return
  const rect = library.getBoundingClientRect()
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
    closeScenes()
}
for (const [i, w] of worlds.entries()) {
  const button = element('button', '')
  const caption = w.id === 'splats' ? 'Splat studio' : w.name
  button.setAttribute('aria-label', caption)
  const img = new Image()
  img.loading = 'lazy' // the menu is closed at the start: its pictures load when it opens
  img.src = asset('./views/' + w.id + '.webp')
  img.alt = ''
  button.append(img, element('span', caption))
  button.onclick = () => {
    closeScenes()
    choose(i)
  }
  $('#worlds').append(button)
}
player.onError = report
// After a WebGPU device loss, Drift City (its own passes on the old device) opens again on the new stage.
player.onStageReplaced = () => navigate()
const claudioControls = setupClaudio(player)
const atlasControls = setupAtlas(player, (hash) => { sceneHash = hash })
window.lucidGoose = {
  atlas: atlasControls,
  get titan() {
    return player.world?.expedition?.api
  },
  get world() {
    return player.world
  },
  /** The renderer's frame timing (engine/gpu-timing.js: lines(), channel('page')), for measuring scripts. */
  get timing() {
    return player.stage?.timing
  },
  bindXMPP: (client, options) => bindXMPP(client, player.world.controls, options),
}
// Every character of the open world, for the Anatomy sheet, the long-press card and the tools: docs/people-body/entity-tools.md
const entities = (window.lucidGoose.entities = entityRegistry({
  world: () => player.world,
  name: (id) => avatarName(id),
  page: {
    selected: ({ id }) => {
      if (!player.world?.controls?.list().includes(id)) return
      agentId = $('#agent-id').value = id
      agentUpdate()
    },
    panel: (id) => anatomyUI.choose(id),
    anatomy: (id, options) => {
      closePanels()
      anatomyUI.open(id, options)
    },
    layers: () => {
      closePanels()
      compositorUI.layers.open()
    },
    nodes: () => editNodes(false, true),
    values: () => editLive(),
    close: () => {
      closePanels()
      anatomyUI.close()
      compositorUI.layers.close()
      live.panel.close()
      if ($('#node-editor')?.open) $('#node-editor').close()
    },
    refresh: () => live.api.refresh(),
    refreshLayers: () => {
      refreshLayers()
      player.world.revision++
      player.stillFrame = null
    },
    follow: ({ id }) => window.lucidGoose.tools.call('go_to', { follow: id }),
  },
}))
// World tools for agents (WebMCP where the browser has it): docs/webmcp-20261214.md
window.lucidGoose.tools = installWorldTools({
  entities,
  player,
  worlds: worlds.map(({ id, name, place }) => ({ id, name, place })),
  // Every scene as a place (the multiverse: docs/multiverse-20261215.md); list_places and the map read it.
  places: () => multiversePlaces(worlds, catalog, sceneRoute),
  current: () => (player.world ? { id: worlds[index]?.id ?? 'lucid' } : null),
  navigate: (route) => {
    location.hash = route
  },
  ready: () => !!window.ready,
  renderer: () => player.renderer.snapshot(),
  name: (id) => avatarName(id),
  onCameras: () => {
    player.stillFrame = null
  },
  onChange: () => {
    try {
      if (player.world?.patrol || player.trackingCamera || player.view?.viewpoints) updateViewButton()
    } catch {}
  },
})
// The world beside a FINK story in foafos (?world=1 in the shell's stage frame): fink-world.js. Before the first
// navigate(): it puts the story's place in the address.
// the host's sticks (foafos input service) drive the shared navigation, installed below
// Its code loads only in that frame.
const besideStory = window.parent !== window && new URLSearchParams(location.search).get('world') === '1'
window.lucidGoose.finkWorld = !besideStory ? null : (await import('./fink-world.js')).attachFinkWorld({ tools: window.lucidGoose.tools, player, sticks: (l, r) => window.lucidGoose.navigation?.setSticks(l, r) })
// Achievements kept between visits (docs/pod-achievements-20261216.md): opened on its own, in this browser's
// localStorage; in a foafos world frame, by the shell (pod or its own store), so the page keeps nothing itself.
{
  let storage = null
  try {
    storage = window.localStorage
  } catch {}
  const mode = keptMode({ top: window.parent === window, world: !!window.lucidGoose.finkWorld, storage })
  window.lucidGoose.kept = keepStoryVars({ vars: storyVars, storage, mode })
  window.lucidGoose.keptUI = installKeptUI(window.lucidGoose.kept)
  addEventListener('pagehide', () => window.lucidGoose.kept.flush())
}
// Cameras of agents, stories and installations: markers (?cammarkers=1) and one inset. docs/cameras-20261214.md
const cameras = window.lucidGoose.tools.cameras
Object.assign(cameras.markers, markerOption(location.search, location.hash))
// ?agentview=1: the person lets the browser agent (WebMCP) move their view, with the glide and stop rules.
if (new URLSearchParams(location.search).get('agentview') === '1') cameras.grant('browser-agent', 'move_view')
const camView = cameraView(player, cameras, {
  unitsPerMetre: () => GEO_WORLDS[worlds[index]?.id]?.scale ?? player.world?.unitsPerMetre ?? 1,
})
// The compositor: cameras to outputs (looks, layers, drones, panels), comp= in the deep link. docs/compositor-20261215.md
const compositor = compositorView(player, {
  cameras,
  unitsPerMetre: () => GEO_WORLDS[worlds[index]?.id]?.scale ?? player.world?.unitsPerMetre ?? 1,
  worldId: () => worlds[index]?.id ?? null,
  base: import.meta.env.BASE_URL,
})
player.drawCamera = () => {
  claudioControls.frame()
  return compositor.drawCamera()
}
const compositorUI = compositorPanel(compositor, { openScene: () => openPanel('#layers', '#layerPanel') })
window.lucidGoose.compositor = { ...compositor, tools: compositorTools({ compositor, cameras, entities }), open: compositorUI.open }
// The Anatomy panel: bones, sinew, fat and muscles beneath the skin (panel=anatomy in the link). docs/anatomy-panel-20261215.md
const anatomyUI = anatomyPanel(player, { compositor, entities, tools: () => window.lucidGoose.tools })
window.lucidGoose.anatomy = anatomyUI
const anatomyOpener = $('#anatomy-open')
anatomyOpener.onclick = () => {
  closePanels()
  anatomyUI.open(null, { look: true })
}
window.lucidGoose.cameras = {
  list: () => window.lucidGoose.tools.call('list_cameras'),
  grant: (caller, right = 'move_view') => cameras.grant(caller, right),
  revoke: (caller, right) => cameras.revoke(caller, right),
  grants: () => cameras.grants(),
  markers: (on = true, inXR = false) => window.lucidGoose.tools.call('set_camera_markers', { on, in_xr: inXR }),
  status: () => camView.status(),
  registry: cameras,
}
// Which renderer draws the page (webgpu, webgl2 or none) and why: docs/webgl2-fallback-20261215.md
window.lucidGoose.renderer = { status: () => player.renderer.snapshot() }
// "Fly here" on the long-press card: fly_to the pressed point on the shared flight system (a cut with reduced
// motion or in a headset), framed at half the distance. Not on a character or a car (it moves on), and not in
// Drift City (its go_to takes places and lon, lat). docs/flight-20261215.md, section 10
function flyHere(hit) {
  if (!hit?.point || hit.kind === 'field' || player.world?.titanCity) return []
  const s = GEO_WORLDS[worlds[index]?.id]?.scale ?? 1
  const point = hit.point.toArray().map((v) => v / s)
  const range_m = Math.max(40, Math.min(3000, (hit.distance / s) * 0.5))
  return [
    {
      label: 'Fly here',
      title: 'Fly to this point',
      run: () =>
        window.lucidGoose.tools.call('fly_to', { point, range_m, crs: 'local' }).catch((e) => console.warn('Fly here:', e?.message ?? e)),
    },
  ]
}
// The gateway between Earth and Earth -1 (Parkie 17's card, the mirrored plate, the indicator):
// docs/multiverse-20261215.md section 0h
const gateway = installGateway({ player, nav: () => nav })
window.lucidGoose.gateway = gateway
const pictureHouseEntry = installPictureHouseEntry({
  player,
  container: $('.scene-heading'),
  rememberRoute: (hash) => { sceneHash = hash },
})
// Touch, mouse, trackpad and keys for the person's camera: docs/navigation-20261215.md
const nav = installNavigation(player, {
  unitsPerMetre: () => GEO_WORLDS[worlds[index]?.id]?.scale ?? 1,
  worldId: () => worlds[index]?.id ?? null,
  geo: (id) => !!GEO_WORLDS[id],
  tools: () => window.lucidGoose.tools,
  cardActions: (hit) => {
    const f = followableOf(hit)
    const follow = f ? [{ label: 'Follow', title: 'The camera follows ' + f.name, run: f.follow }] : []
    return [...pictureHouseEntry.cardActions(hit), ...follow, ...gateway.cardActions(hit), ...flyHere(hit), ...(anatomyUI.cardActions(hit) ?? [])]
  },
  cardName: (hit) => anatomyUI.cardName(hit),
  cardLines: (hit) => gateway.cardLines(hit),
  // A tap enters the Picture House or follows a character in the fox encounter.
  tapFollow: (hit) => {
    if (player.world?.onTap?.(hit)) return true
    if (pictureHouseEntry.tap(hit)) return true
    const f = followableOf(hit)
    if (f) f.follow()
    return !!f
  },
  // a stick or a held key took the camera: an agent's go_to glide stops, as on a touch or a key press
  interrupt: () => {
    const t = window.lucidGoose.tools
    if (t?.motion?.status === 'moving') Promise.resolve(t.call('stop_flight', {})).catch(() => {})
  },
})
window.lucidGoose.navigation = nav
// Drift's camera assist on every world (player.js assistView): metres for its distances
player.assistScale = () => GEO_WORLDS[worlds[index]?.id]?.scale ?? 1
// Measurement harness, ?bench=<scenario>: docs/bench-20261214.md
window.lucidGoose.bench = benchApi(player)
// Time and place sheet (clock button) and the Tools panel (long press on it, or ?dev): docs/controls-20261215.md
const toolsUI = toolsPanel({
  tools: () => window.lucidGoose.tools,
  titanTools: () => player.world?.expedition?.api?.tools ?? player.world?.titanCity?.api?.tools,
})
const timePlace = timePlacePanel({
  tools: () => window.lucidGoose.tools,
  worldId: () => (player.world ? (worlds[index]?.id ?? 'lucid') : null),
  geoOf: (id) => GEO_WORLDS[id],
  saveView: () => $('#sources-save').click(),
  openTools: (from) => toolsUI.open(from),
  dev: /(^|[?&])dev(=|&|$)/.test(location.search.slice(1) + '&' + (location.hash.split('?')[1] ?? '')),
})

const rookUI = rookPanel(
  player,
  (on) =>
    setIcon(
      '#rook-sound',
      on ? Volume2 : VolumeX,
      on ? 'Mute flock and spell sounds' : 'Enable flock and spell sounds',
    ),
  report,
)
// The map and the gallery are made further down: the VR control reads them through this once they exist.
let pagesOver = null
const xrUI = worldXR(player, {
  // The page over the scene (the multiverse map, the Lucid gallery, the node studio): VR closes it, back to the scene
  // behind if any.
  overlay: {
    open: () => !!pagesOver && (pagesOver.map.isOpen() || pagesOver.gallery.isOpen() || !!$('#node-editor')?.open),
    leave() {
      if (!pagesOver) return
      // the node studio: its edits stay applied; VR shows the scene behind it
      if ($('#node-editor')?.open) $('#node-editor').close()
      if (mapUI.isOpen()) {
        if (player.world && sceneHash) history.replaceState(null, '', sceneHash)
        mapUI.close()
      }
      if (gallery.isOpen()) {
        gallery.hide()
        dismissGallery()
      }
      player.suspended = false
      player.last = null
    },
  },
  rook: rookUI,
  report,
  route: sceneRoute,
  // the headset's left stick: the shared navigation's move over the ground (navigation.js xrMove)
  move: (want, dt, o) => nav.xrMove(want, dt, o),
  async visit(item) {
    const previous = location.hash
    history.replaceState(null, '', '#' + item.id)
    try {
      if (!(await navigate(true))) throw Error('Could not load ' + item.name)
    } catch (e) {
      history.replaceState(null, '', previous || location.pathname + location.search)
      throw e
    }
  },
  update(world) {
    camView.frame()
    if (world.dragon) encounterUI.update()
    if (world.patrol && !world.simulationEye)
      (world.patrol.actor ?? world.objects.get('dragon')).worldToLocal(world.dragon.mind.viewer.copy(player.camera.position))
    if (world.speaker) portraitUI.update()
    if (world.whaleRun) whaleUI.frame()
    if (world.sparring) sparUI.frame()
    if (world.rooks) rookUI.frame()
  },
  mute() {
    portraitUI.mute()
    encounterUI.mute()
    sparUI.mute()
    rookUI.mute()
  },
})
xrReason = xrUI.reason
const bindDrift = installDriftPanel(player)
let studioUI = null // the controls of the splat studio come with its world (load)
let agentId
const agentPanel = $('#agent-panel'),
  agentButton = $('#agent-demo')
const avatarName = (id) =>
  ({
    squibb: 'Squibb',
    bramble: 'Bramble',
    'swift-0': 'Lead swift',
    redFox: 'Red fox',
    silverFox: 'Silver fox',
    thirdFox: 'Fox 3',
    kenwoodCrumble: 'Crumble (Ken Wood)',
    crumble: 'Crumble',
    loris1: 'Slow loris',
    loris2: 'Slow loris',
    loris3: 'Slow loris',
    fox: 'Red fox',
    foxStreet: 'Street fox',
    gull: 'Herring gull',
    gullStreet: 'Kerbside gull',
  })[id] ?? (/^fox\d+$/.test(id) ? 'Fox ' + id.slice(3) : id)
$('#agent-id').onchange = (e) => {
  agentId = e.target.value
  agentUpdate()
}
$('#agent-senses').ontoggle = () => agentUpdate()
const degrees = (rad) => Math.round((rad * 180) / Math.PI) + '°'
function formatSignal(key, v) {
  if (v == null) return '—'
  if (key === 'nearby')
    return (
      v
        .map((o) => avatarName(o.agent) + ' · ' + o.distance.toFixed(1) + ' m · ' + degrees(o.bearing))
        .join('\n') || 'None within 40 m'
    )
  if (key === 'lure') return v.age.toFixed(1) + ' s · ' + v.bounces + ' bounces'
  if (key === 'yaw') return degrees(v)
  if (Array.isArray(v))
    return (
      v.map((n) => n.toFixed(key === 'tissue' ? 3 : 1)).join(', ') +
      ({ position: ' m', tissue: ' m', velocity: ' m/s', groundForce: ' N', contactForce: ' N' }[key] ??
        '')
    )
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  if (typeof v === 'number')
    return (
      v.toFixed(2) +
      ({ distance: ' m', speed: ' m/s', mass: ' kg', weight: ' N', contact: ' N', impulse: ' N·s' }[
        key
      ] ?? '')
    )
  return String(v)
}
function updateSenses() {
  const snapshot = player.world.controls.sense(agentId)
  $('#agent-inputs').textContent =
    'Accepts ' + snapshot.intents.map((i) => (i === 'cue' ? snapshot.cue : i)).join(' · ')
  const rows = $('#agent-readings')
  let i = 0
  for (const [key, value] of Object.entries(snapshot.signals)) {
    for (const text of [key[0].toUpperCase() + key.slice(1), formatSignal(key, value)]) {
      const node = rows.children[i] ?? element(i % 2 ? 'dd' : 'dt', text)
      if (!node.parentNode) rows.append(node)
      if (node.textContent !== text) node.textContent = text
      i++
    }
  }
  while (rows.children.length > i) rows.lastElementChild.remove()
}
function agentUpdate() {
  const status = agentId && player.world?.controls?.status(agentId)
  agentPanel.hidden = !status
  if (!status) return
  if ($('#agent-senses').open) updateSenses()
  const remote = status.mode === 'remote'
  $('#agent-state').textContent =
    agentId +
    ' · ' +
    (remote ? 'Directed ' + (Math.ceil(status.remainingMs / 100) / 10).toFixed(1) + ' s' : 'Autonomous')
  agentButton.textContent = remote ? 'Release control' : 'Test a three-second cue'
}
agentButton.onclick = () => {
  const control = player.world.controls
  const { mode, seq } = control.status(agentId)
  if (mode === 'remote') control.release(agentId)
  else {
    const action = control.sense(agentId).cue
    const cue = action
      ? { cue: action }
      : agentId === 'bramble'
        ? { look: [0.85, 0.45], gesture: 'ears', say: '[curious] Was that you? [nod] Hello!' }
        : agentId === 'squibb'
          ? { look: [-0.8, 0.5] }
          : { move: [0.8, 0], look: [0.3, 0.72] }
    control.receive({ agent: agentId, seq: seq + 1, sentAt: Date.now(), ttlMs: 3000, ...cue })
    if (player.paused) $('#play').click()
  }
  agentUpdate()
}
setInterval(() => {
  if (!$('#settingsPanel').hidden) agentUpdate()
}, 200)
const whaleUI = whalePlayer(player, report)
const portraitUI = portrait(player, report)
const soundUI = sceneSound()
const encounterUI = encounter(
  player,
  (id, state) =>
    setIcon(id, state === 'on' ? Volume2 : VolumeX, state === 'on' ? 'Mute dragon' : 'Enable sound'),
  () => $('#play').click(),
  report,
)
const starter = {
  title: 'Ring world',
  version: '1.0',
  camera: { distance: 5.3, phi: 1.25, theta: 0.32 },
  params: {
    radius: { type: 'scalar', value: 0.84, min: 0.1, max: 1.45 },
    ocean: { type: 'color3', value: [0.044, 0.48, 0.53] },
  },
  root: {
    type: 'union',
    children: [
      { type: 'sphere', params: { r: { var: 'radius' }, color: { var: 'ocean' } } },
      {
        type: 'torus',
        params: { major: 1.42, minor: 0.094, color: [1, 0.53, 0.21] },
        transform: { rotate: [12, 0, 22] },
      },
    ],
  },
}
let currentEntry
const edits = new Map()
function refreshLayers() {
  const world = player.world
  renderLayers($('#layerList'), world, names, () => {
    if (player.paused && (world.patrol || world.wildlife || world.sparring)) world.step(0)
    world.revision++
    player.stillFrame = null
  })
}
// A world whose character is made only for an editor. world.shapeParts: what can be edited, as data (engine/ana/shape-parts.js).
const shapePart = (id) => { const w = player.world, k = id ?? w?.firstPart; return w?.shapeParts?.find((p) => p.id === k) }
async function readyToEdit(id) {
  const world = player.world
  if (!world?.makeEditable) return
  await world.makeEditable(edits.get(world.figure))
  if (player.world !== world) return
  const must = shapePart(id)?.edit?.needs
  if (must) compositor.setPart(world.figure, must.layer, must.op, must.set)
  live.api.refresh()
}
let openNodeEditor = null // loads when a person opens the editor for the first time
async function editNodes(startOnInstinct, startOnMap, part) {
  try {
    await readyToEdit(part)
    await openNodes(startOnInstinct, startOnMap, part)
  } catch (e) {
    report(e)
  }
}
async function editLive(asCode) {
  try {
    await readyToEdit()
    player.world?.frameHead?.(player.camera.aspect)
    live.panel.open(asCode)
  } catch (e) {
    report(e)
  }
}
async function openNodes(startOnInstinct = false, startOnMap, part) {
  if (!openNodeEditor) {
    const world = player.world
    openNodeEditor = (await import('./node-editor.js')).openNodeEditor
    if (player.world !== world) return
  }
  const prior = $('#node-editor')
  if (!window.ready || prior?.open) return
  if (prior) {
    // The dialog's close event is queued. Release its preview before
    // opening another route, even on a fast same-document navigation.
    const world = player.world
    prior.addEventListener(
      'close',
      () => {
        if (player.world === world) openNodes(startOnInstinct, startOnMap, part)
      },
      { once: true },
    )
    return
  }
  closePanels()
  const character = currentCharacter(player.world)
  const doc = character?.getGraph() ?? player.world?.objects.get('sdf')?.toLucid?.() ?? starter
  player.suspended = true
  encounterUI.mute()
  portraitUI.mute()
  sparUI.mute()
  rookUI.mute()
  const route = location.hash
  const own = character && player.world.makeEditable // the live picture is the preview
  let applied = false
  function done() {
    if (own && !applied) character.setGraph(doc)
    if (own) {
      const [name, text] = location.hash.split('?'), q = new URLSearchParams(text)
      q.delete('nodes')
      history.replaceState(null, '', name + '?' + q)
      sceneHash = location.hash
    }
    live.api.refresh()
    player.suspended = gallery.isOpen()
    player.last = null
    if (location.hash === route && (route === '#nodes' || route.includes('?nodes')))
      history.replaceState(
        null,
        '',
        route === '#nodes' ? location.pathname + location.search : route.split('?')[0],
      )
  }
  try {
    openNodeEditor(doc, {
      startOnInstinct,
      startOnMap: (startOnMap ?? doc.fieldVersion === 1) && !startOnInstinct,
      economy: player.economy,
      ...(own ? { stage: anaStage(player, character, shapePart(part)), note: shapePart(part)?.edit?.note } : {}),
      async apply(next) {
        if (character) {
          next.meridianWorld = doc.meridianWorld
          character.setGraph(next)
          applied = true
          refreshLayers()
          edits.set(character.editKey ?? next.meridianWorld, next)
          if (player.paused) player.world.step(0)
          return
        }
        await load({ name: next.title || 'Edited scene', place: 'Edited' }, null, null, next)
      },
      onClose: done,
    })
    // the studio covers the toolbar: a copy of the VR button in its header (xr-ui.js addVRButton)
    addVRButton(document.querySelector('#node-editor .ne-header > :last-child'), 'ne-vr')
    xrUI.refresh()
  } catch (e) {
    done()
    report(e)
  }
}
$('#nodes').onclick = () => editNodes()

function sceneRoute(entry) {
  return '#lucid/' + entry.slug + (adjustment(entry) ? '?fit' : '')
}
const variant = $('#lucid-variant')
variant.onchange = () => {
  if (currentEntry)
    location.hash = '#lucid/' + currentEntry.slug + (variant.value === 'fit' ? '?fit' : '')
}
function dismissGallery() {
  player.suspended = false
  player.last = null
  if (location.hash === '#lucid')
    history.replaceState(
      null,
      '',
      currentEntry ? '#lucid/' + currentEntry.slug : '#' + (worlds[index]?.id ?? 'titan'),
    )
}
function openGallery() {
  closePanels()
  encounterUI.mute()
  portraitUI.mute()
  sparUI.mute()
  rookUI.mute()
  gallery.open()
  player.suspended = true
  xrUI.refresh()
}
const gallery = createGallery({
  catalog,
  onEdit: () => live.api.refresh(),
  applyDocument: (doc, fileName) =>
    load({ name: doc.title || fileName, place: 'Edited' }, null, null, doc),
  image: (entry) => asset('./lucid/previews/' + entry.slug.replace('/', '-') + '.webp'),
  select(entry) {
    dismissGallery()
    const route = sceneRoute(entry)
    if (location.hash !== route) location.hash = route
    else if (currentEntry !== entry) navigate()
  },
  close: dismissGallery,
})
const live = liveSession({
  player,
  edits,
  entry: () => currentEntry,
  gallery,
  refreshLayers,
  // Ana's tree is made at its first use; an edit shows only on her skin from distance functions.
  async prepare(write) {
    const world = player.world
    if (!world?.makeEditable) return
    if (write && !world.personLook?.[world.figure]?.skin?.form) await readyToEdit()
    else if (!world.character) await world.makeEditable(edits.get(world.figure))
  },
  async open(id) {
    const before = location.hash
    const route =
      id === 'brambleStreet'
        ? 'crumble?view=bramble'
        : id === 'sparringSilver'
          ? 'sparring?view=silver'
          : id
    history.replaceState(null, '', '#' + route)
    try {
      const world = await navigate(true)
      if (!world) throw Error('Model change was superseded')
    } catch (error) {
      if (location.hash === '#' + route)
        history.replaceState(null, '', location.pathname + location.search + before)
      throw error
    }
  },
})
const sparUI = sparPanel(player, live, {
  audioIcon(enabled) {
    setIcon(
      '#spar-sound',
      enabled ? Volume2 : VolumeX,
      enabled ? 'Mute sounds' : 'Enable woodland sounds',
    )
  },
  showCode() {
    closePanels()
    live.panel.open(true)
  },
  showNodes() {
    openNodes().catch(report)
  },
  onSelect(id) {
    agentId = id
    $('#agent-id').value = id
    agentUpdate()
  },
})
$('#live-edit').onclick = () => {
  closePanels()
  editLive()
}
const inspector = $('#lucid-editor')
const sourceDialog = $('#lucid-source-dialog')
new MutationObserver(() => {
  player.suspended = sourceDialog.open || gallery.isOpen()
  player.last = null
}).observe(sourceDialog, { attributes: true, attributeFilter: ['open'] })
new ResizeObserver(() => {
  if (player.view?.inspector) player.resize()
}).observe(inspector)
$('#lucid').onclick = openGallery
function choose(i) {
  const next = worlds[(i + worlds.length) % worlds.length]
  if (location.hash === '#' + next.id) {
    if (player.view && window.ready && index === worlds.indexOf(next)) player.home()
    else load(next)
  } else location.hash = next.id
}
/**
 * The panels, sound, XR controls and agent list of a world whose placed scene focus changed (worlds/placed.js):
 * the whale, the rival foxes and Squibb's home bring the page's own Rivals panel, Next button, sound, Anatomy,
 * Live edit and Agent controls with them while the person is in them, with no scene load.
 */
/** A fox or Crumble of the fox encounter under a tap or long press: { id, name, follow() }, or null. */
function followableOf(hit) {
  const s = player.world?.sparring
  if (!s?.followable) return null
  for (const o of [hit?.object, hit?.owner]) {
    const f = o && s.followable(o)
    if (f) return f
  }
  return null
}
function placedFocus(world) {
  if (player.world !== world) return
  world.placedActors?.()
  const focus = world.moglob.placed.focus()
  pictureHouseEntry.setFocus(focus)
  // a placed scene's characters, with where each is in the page's frame (list_characters; the fox encounter)
  const actors = () =>
    focus && world.controls ? registerActors(world.controls, focus.sub, { locate: focus.sub.sparring ? (id) => world.sparring?.locate?.(id) : null }) : null
  world.placedActors = actors()
  // a larger fox pack than the default makes its other foxes when it starts: register them too
  if (focus?.sub.sparring)
    focus.sub.sparring.onAnimals = () => {
      if (world.moglob.placed.focus() !== focus) return
      world.placedActors?.()
      world.placedActors = actors()
    }
  // The scene's own name while the person is in it; what is under the eye again when they leave. Written before
  // the panels, so a scene with a live label (the whale's chapter, whale-player.js) writes #place over it.
  showLabels(world, true)
  whaleUI.set(world)
  sparUI.set(world)
  // grab (kept from a retired #sparring link, placed-scenes.js retiredRoute): the bout starts with a grab once the
  // foxes are the page's, by the picked fox (event=fox-fight.pick-silver) or else the leader. Once per page.
  const options = new URLSearchParams(location.hash.split('?')[1] ?? '')
  if (world.sparring && options.has('grab') && !world.grabbed) {
    world.grabbed = true
    const arena = world.sparring
    arena.sim.grab(/fox-fight\.pick-/.test(options.get('event') ?? '') ? arena.selected : arena.sim.leader)
  }
  soundUI.set(world)
  // the patrol at Canary Wharf (worlds/moglob-patrol.js): its controls while it has the focus
  patrolUI(world)
  if (world.patrol) updateViewButton()
  xrUI.refresh()
  const ids = world.controls?.list() ?? []
  $('#agent-id').replaceChildren(...ids.map((id) => new Option(avatarName(id), id)))
  agentId = world.character?.id && ids.includes(world.character.id) ? world.character.id : focus?.sub.dragon ? 'squibb' : ids.includes(agentId) ? agentId : ids[0]
  if (agentId) $('#agent-id').value = agentId
  agentUpdate()
  $('#nodes').title = world.character ? 'Edit the SDF anatomy and expressions' : 'Open node studio'
  live.api.refresh()
  player.stillFrame = null
}
// Where the world's own characters are (Crumble's street, Jubilee Park): their labels show only while the eye is
// here: 1.5 km round Canary Wharf and below 150 m above the ellipsoid (about 100 m over the street; the Bank East
// roofs of the wizard battle are higher).
const LABEL_HOME = Object.freeze({ lon: SITES['canary-wharf'].lon, lat: SITES['canary-wharf'].lat, body: 'earth', radius_m: 1500, up_m: 150 })
/**
 * The labels of a globe world (#moglob) from what is under the eye (placed-scenes.js eyeLabels), or null in a
 * world with no globe (its labels are its own, from load()). The one writer of the title, #sequence and #place
 * there: the world's own characters change world.labelHome.labels, never the page.
 */
function labelsUnderEye(world) {
  if (world.outing && world.outing.camera.rig.view !== 'free' && !world.outing.camera.rig.held && !player.followHeld)
    return { title: 'Claudio', sequence: '', place: world.outing.visit.reason || 'Exploring' }
  const placed = world.moglob?.placed
  if (!placed || !world.labelHome) return null
  const body = world.body ?? 'earth'
  const g = placed.eye()
  // Earth -1 is Earth mirrored: its lon is Earth's negated (multiverse.js SITES give Earth -1 lon).
  const eye = g && { lon: body === 'earth-1' ? -g.lon : g.lon, lat: g.lat, h: g.h }
  return eyeLabels({ focus: placed.focus(), eye, body, bodyName: BODIES[body]?.name ?? body, world: world.labelHome.world, home: world.labelHome, sites: Object.values(SITES), shown: placed.shown() })
}
/** Write the labels under the eye when they change (force: write even if they did not, after a focus change). */
function showLabels(world, force = false) {
  const labels = labelsUnderEye(world)
  if (!labels) return false
  const key = labels.title + '\n' + labels.sequence + '\n' + labels.place
  if (!force && key === world.labelKey) return true
  world.labelKey = key
  $('h1').textContent = labels.title
  $('#sequence').textContent = labels.sequence
  $('#place').textContent = labels.place
  document.title = labels.title + ' · Lucid Goose'
  return true
}
function navigate(fromAPI = false) {
  closeScenes()
  // The entry point (docs/multiverse-20261215.md section 0h): an address with no route opens Moglob at street
  // level by the cab rank at One Canada Square, Parkie 17 (the gateway to Earth -1) in view. Every route stays.
  if (location.hash === '' || location.hash === '#') history.replaceState(null, '', location.pathname + location.search + ENTRY_ROUTE)
  // Scenes that are now places in one world (docs/multiverse-20261215.md, section 0c): the old hash opens the place.
  const moved = retiredRoute(location.hash)
  if (moved) history.replaceState(null, '', moved)
  if (fromAPI !== true) live.panel.close()
  const pending = $('#node-editor')
  if (pending?.open) pending.close()
  if (location.hash === '#nodes') {
    load({ name: starter.title, place: 'Studio' }, null, null, starter, true)
    return
  }
  if (location.hash === '#lucid') {
    if (!player.world) load(worlds[0])
    openGallery()
    return
  }
  if (location.hash.slice(1).split('?')[0] === MAP_ROUTE) {
    openMap()
    return
  }
  mapUI.close()
  const slug = location.hash.slice(1).split('?')[0]
  const entry = byHash.get('#' + slug)
  if (entry)
    return load(
      { name: entry.title, place: entry.category, id: 'lucid' },
      null,
      entry,
      null,
      false,
      fromAPI === true,
    )
  else
    return load(
      worlds.find(
        (w) => w.id === (['fox', 'gull', 'crumble'].includes(slug) ? 'london' : slug),
      ) ?? worlds.find((w) => w.id === 'dragon'),
      null,
      null,
      null,
      false,
      fromAPI === true,
    )
}
window.onhashchange = navigate
// ---- the multiverse map (#multiverse): every scene as a place. docs/multiverse-20261215.md
let sceneHash = null
const mapUI = multiverseMap({
  places: () => multiversePlaces(worlds, catalog, sceneRoute),
  current: () => (player.world ? sceneHash : null),
  // a place with a position is arrived at by a flight from the world's default start (fly=1; a cut with reduced
  // motion or in a headset): docs/flight-20261215.md, section 10
  travel: (link) => {
    location.hash = flyLink(link)
  },
  back: () => {
    if (player.world && sceneHash) {
      history.replaceState(null, '', sceneHash)
      mapUI.close()
      player.suspended = false
      player.last = null
    } else location.hash = worlds[0].id
  },
  thumb: (p) => (p.kind === 'artwork' ? asset('./lucid/previews/' + p.route.slice(6).replace('/', '-') + '.webp') : worlds.some((w) => w.id === p.route) ? asset('./views/' + p.route + '.webp') : null),
})
// The map and the gallery cover the toolbar: each has a copy of the VR button (xr-ui.js addVRButton).
pagesOver = { map: mapUI, gallery }
addVRButton(document.querySelector('#multiverse .mv-back'), 'mv-vr')
addVRButton(document.querySelector('#lucid-gallery .lucid-top > :last-child'), 'lucid-vr')
xrUI.refresh()
window.lucidGoose.map = {
  open: () => (location.hash = MAP_ROUTE),
  state: () => mapUI.state(),
  fly: (to, ms) => mapUI.fly(to, ms),
  showSite: (id) => mapUI.showSite(id),
}
function openMap() {
  closePanels()
  timePlace.close()
  encounterUI.mute()
  portraitUI.mute()
  sparUI.mute()
  rookUI.mute()
  player.suspended = true
  mapUI.open()
  // the VR button works over the map too, with or without a scene behind it (xr-ui.js)
  xrUI.refresh()
}
{
  // "Map" in the Scenes list: back to the multiverse map from any place.
  const mapButton = element('button', 'Map')
  mapButton.id = 'open-map'
  mapButton.className = 'library-map'
  mapButton.setAttribute('aria-label', 'Multiverse map: every scene as a place')
  mapButton.prepend(icon(Orbit))
  mapButton.onclick = () => {
    closeScenes()
    location.hash = MAP_ROUTE
  }
  $('#close-scenes').before(mapButton)
}
let request = 0
async function load(w, file, entry, edited, studio = false, fromAPI = false) {
  closeScenes()
  pictureHouseEntry.setFocus(null)
  setClearView(false)
  gallery.hide()
  player.suspended = false
  const token = ++request
  closePanels()
  $('#error').hidden = true
  $('#loading').hidden = false
  window.ready = false
  resetWatch()
  try {
    const viewOptions = new URLSearchParams(location.hash.split('?')[1])
    const fit = entry && adjustment(entry) && viewOptions.has('fit')
    const loadEntry = async (world) => {
      const response = await fetch('./lucid/scenes/' + entry.path)
      if (!response.ok) throw Error('Unable to load ' + entry.title)
      const doc = await response.json()
      return openLucid(world, fit ? fitted(entry, doc) : doc)
    }
    if (player.world?.studio && w.id !== 'splats') edits.set('splats', player.world.studio.toDocument())
    const world = await player.setWorld(
      edited
        ? (world) => openLucid(world, edited)
        : entry
          ? loadEntry
          : file
            ? (world) => openFile(world, file)
            : w.customSky
              ? (world) => w.build(world, edits.get(w.id), viewOptions.get('view'))
              : setup(w, {
                  focus: location.hash.slice(1).split('?')[0],
                  edits,
                  watch: viewOptions.has('watch'),
                  viewpoint: viewOptions.get('view'),
                  night:
                    w.id === 'london' &&
                    location.hash.split('?')[0] === '#london' &&
                    // time=night: built at night (?night, the old switch, was removed on 2026-12-15)
                    viewOptions.get('time') === 'night',
                }),
    )
    if (!world) return
    atlasControls.show(world, viewOptions)
    claudioControls.show(world, viewOptions)
    whaleUI.set(world)
    sparUI.set(world)
    rookUI.set(world)
    xrUI.refresh()
    if (world.expedition && !player.stage?.device) {
      // Drift City draws with its own WebGPU passes; under WebGL2 show the same city on the engine (#titancity).
      console.info('[Lucid Goose] Drift City (#expedition) needs WebGPU; showing Titan city (#titancity) on WebGL2.')
      location.replace('#titancity')
      return
    }
    if (world.expedition) (await import('./expedition.js')).enterCity(world, player, () => picker.click())
    // Drift City's titan_* tools through the same WebMCP surface as the world tools (webmcp-world.js): in Drift's
    // own renderer (#expedition) and on the engine (#titancity), where the world tools' call() reaches the city's api
    const titanTools = (world.expedition ?? world.titanCity)?.api?.tools
    if (titanTools && window.lucidGoose?.tools) {
      const reg = installTitanTools(window.lucidGoose.tools, titanTools)
      world.cleanup(() => reg.dispose())
    }
    const subject = world.wildlife?.subject
    const species = subject?.species
    const giant = world.crumble
    const watching = !!(subject || giant)
    if (giant && viewOptions.get('view') === 'bramble') giant.camera.focusCompanion()
    const animal = giant
      ? giant.camera.companion
        ? 'Bramble'
        : 'Crumble'
      : species === 'fox'
        ? 'Red fox'
        : 'Herring gull'
    if (!world.controls && (world.character || world.wildlife || world.parkies || world.moglob?.placed))
      world.controls = attachAgentControls(world)
    // A placed scene the person is in lends its handles to the world (worlds/placed.js focus): bind the panels again.
    world.moglob?.placed?.onFocus(() => placedFocus(world))
    pictureHouseEntry.setFocus(world.moglob?.placed?.focus())
    const ids = world.controls?.list() ?? []
    agentId = giant
      ? giant.camera.companion
        ? 'bramble'
        : 'crumble'
      : world.dragon
        ? 'squibb'
        : world.speaker
          ? 'bramble'
          : world.flock
            ? 'swift-0'
            : (species ?? ids[0])
    if (world.sparring) agentId = world.character.id
    $('#agent-id').replaceChildren(...ids.map((id) => new Option(avatarName(id), id)))
    if (agentId) $('#agent-id').value = agentId
    $('#agent-senses').open = viewOptions.has('senses')
    agentUpdate()
    if (world.studio) studioUI ??= (await import('./splat-studio.js')).splatStudio(player, report)
    studioUI?.set(world.studio)
    portraitUI.set(world.speaker)
    encounterUI.set(world.dragon)
    $('#wharf-actions').hidden = w.id !== 'london'
    // Leaving Moglob on foot hides its ride camera. London reuses this
    // button for its own district views and wildlife tracking.
    if (w.id === 'london') $('#patrol-view').hidden = false
    $('#wharf-night').hidden = w.id !== 'london' || watching
    if (viewOptions.has('clear')) setClearView(true)
    $('#wharf-explore').hidden = false
    document.body.classList.toggle('wharf-world', w.id === 'london')
    document.body.classList.toggle('watching', watching)
    $('#watch-crumble').hidden = watching
    $('#watch-squibb').hidden = !giant
    $('#watch-bramble').hidden = !world.bramble
    $('#watch-fox').hidden = !!giant || species === 'fox'
    $('#watch-gull').hidden = !!giant || species === 'gull'
    $('#wild-cue').hidden = !watching
    $('#wild-cue span').textContent = giant ? 'Stomp' : species === 'fox' ? 'Rustle' : 'Swoop'
    if (giant) $('#wild-cue').title = 'Stomp the street'
    if (subject) $('#wild-cue').title = species === 'fox' ? 'Rustle the grass' : 'Call to the gull'
    patrolUI(world, watching)
    soundUI.set(world)
    if (w.id === 'london') updateViewButton()
    $('#nodes').title = world.character
      ? 'Edit the SDF anatomy and expressions'
      : world.objects.get('sdf')?.toLucid
        ? 'Edit scene nodes'
        : 'Open node studio'
    currentEntry = entry
    variant.hidden = !adjustment(entry)
    variant.value = fit ? 'fit' : 'original'
    variant.title = adjustment(entry) ?? ''
    const artwork = world.objects.get('sdf')
    const lucid = artwork?.lucidState
    gallery.clear()
    if (lucid) {
      player.view.inspector = inspector
      gallery.edit(artwork.lucidDocument, lucid, entry)
    }
    document.body.classList.toggle('is-lucid', !!lucid)
    const details = lucid
      ? [
          [Orbit, 'SDF'],
          ...(artwork.lucidAnimated ? [[Spline, 'Animation']] : []),
          ...(artwork.lucidDocument.physics?.enabled ? [[Atom, 'Physics']] : []),
        ]
      : tags[w.id]
    // In the orchard Ana's world has a card of its own.
    const place = new URLSearchParams(location.hash.split('?')[1]).get('place')
    index = worlds.indexOf(worlds.find((o) => o.inside && o.inside === w?.id && o.id === place) ?? w)
    clearTimeout(idleCounter)
    frames = startFrame = 0
    $('#rate').textContent = '—'
    $('#timing').textContent = ''
    $('#perf-text').hidden = true
    timing = null
    // The world's own labels (its characters' and its place). A globe world (#moglob) keeps them as its home
    // labels and shows what is under the eye (showLabels, after the world's title below); other worlds show them.
    const own = {
      title: watching ? animal : w.name,
      place: giant ? giant.label : subject ? subject.motion.label : w.place,
      sequence: subject
        ? 'Jubilee Park'
        : giant
          ? 'Canary Wharf'
          : world.dragon
            ? 'Cinder Rift'
            : world.speaker
              ? 'Voice studio'
              : entry
                ? 'LUCID'
                : file || edited
                  ? 'FILE'
                  : '',
    }
    if (world.rooks) own.sequence = 'After dark'
    if (world.sparring) {
      own.sequence = 'Woodland'
      if (viewOptions.has('grab')) {
        const arena = world.sparring
        arena.sim.grab(viewOptions.has('view') ? arena.selected : arena.sim.leader)
      }
    }
    if (world.moglob?.placed) {
      world.labelHome = { ...LABEL_HOME, world: w.name, labels: own }
      showLabels(world, true)
    } else {
      $('h1').textContent = own.title
      $('#place').textContent = own.place
      $('#sequence').textContent = own.sequence
      document.title = own.title + ' · Lucid Goose'
    }
    world.drift?.attach(player.canvas)
    bindDrift(world.drift)
    if (world.drift && (viewOptions.has('edit') || viewOptions.has('trace'))) {
      world.drift.trace = viewOptions.has('trace')
      world.drift.editing = true
    }
    if (w.id === 'london' && !watching) updateViewButton()
    $('#tags').replaceChildren(
      ...(details ?? [[FileBox, 'Local asset']]).map(([glyph, text]) => {
        const tag = element('span', text)
        tag.prepend(icon(glyph))
        return tag
      }),
    )
    Array.from($('#worlds').children).forEach((button, i) =>
      button.setAttribute('aria-current', i === index),
    )
    sources.worldChanged()
    $('#labels').hidden = !world.pins.length
    refreshLayers()
    $('#exports').replaceChildren()
    const linkWorld = (label, route) => {
      const link = element('button', label)
      link.prepend(icon(Orbit))
      link.onclick = () => {
        closePanels()
        location.hash = route
      }
      $('#exports').append(link)
    }
    if (w.id === 'drift' || w.id === 'titan') {
      linkWorld('Explore Drift City', 'expedition')
      linkWorld('Tour the Saturn system', 'expedition?tour')
    }
    if (w.id === 'london' && !watching) {
      for (const [kind, label] of [
        ['synth', 'Architectural splats'],
        ['trained', 'Trained splats'],
      ])
        if (world.splatTiles?.kind !== kind) linkWorld(label, 'london?splats=' + kind)
      if (world.splatTiles) {
        linkWorld('Leave splat view', 'london')
        const edit = element('button', 'Edit tower splats')
        edit.prepend(icon(Cloud))
        edit.onclick = async () => {
          edit.disabled = true
          try {
            const doc = await world.splatTiles.toDocument()
            if (player.world !== world) return
            ;(await import('./splat-studio.js')).queueSplatBake(doc)
            closePanels()
            location.hash = 'splats?view=bake'
          } catch (e) {
            edit.disabled = false
            report(e)
          }
        }
        $('#exports').append(edit)
      }
    }
    // Bodies sit below their placement groups. Resolve them again at press
    // time so an edit replacing the selected anatomy cannot bake a stale pose.
    const fields = new Map(Array.from(world.objects, ([id, obj]) => [id, () => obj]))
    const actors = world.sparring?.actors ?? [world.character, world.bramble]
    for (const actor of actors) {
      if (!actor?.anatomy?.program) continue
      const id = actor.editKey ?? actor.anatomy.lucidDocument?.meridianWorld ?? actor.id ?? 'body'
      fields.set(id, () => actor.anatomy)
    }
    for (const [id, readField] of fields) {
      const object = readField()
      if (object.program || object.lucidField || (object.toGraph && object.geometry?.boundingBox)) {
        const action = element('button', 'Bake splats · ' + id)
        action.prepend(icon(Cloud))
        action.onclick = async () => {
          const job = new AbortController()
          world.cleanup(() => job.abort())
          action.disabled = true
          action.textContent = 'Sampling ' + id + '…'
          try {
            const { bakeSplatScene } = await import('./engine/splat-bake.js')
            const result = await bakeSplatScene(readField(), {
              device: player.stage.device,
              name: $('h1').textContent + ' · ' + id,
              resolution: player.economy ? 48 : 64,
              signal: job.signal,
            })
            if (player.world !== world || job.signal.aborted) return
            ;(await import('./splat-studio.js')).queueSplatBake(result)
            closePanels()
            location.hash = 'splats?view=bake'
          } catch (error) {
            if (job.signal.aborted) return
            action.textContent = 'Retry bake · ' + id
            action.disabled = false
            report(error)
          }
        }
        $('#exports').append(action)
      }
      if (!object.toGraph) continue
      const download = element('button', 'Export SDF · ' + id)
      download.prepend(icon(Download))
      download.onclick = () => {
        const url = URL.createObjectURL(
          new Blob([JSON.stringify(object.toGraph(), null, 2)], { type: 'application/json' }),
        )
        const link = element('a', '')
        link.href = url
        link.download = id + '.sdf.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(url), 30000)
      }
      $('#exports').append(download)
    }
    pins = world.pins.map(({ title, detail, position, object, layer }) => {
      const el = element('div', title)
      el.className = 'pin'
      el.append(element('small', detail))
      return { el, anchor: new Vector3(...position), object, layer }
    })
    $('#annotations').replaceChildren(...pins.map((p) => p.el))
    if (file || (edited && !studio)) history.replaceState(null, '', location.pathname + location.search)
    window.ready = true
    sceneHash = location.hash
    mapUI.arrived()
    const shareReady = timePlace.worldLoaded()
    compositor.worldLoaded()
    {
      const b = $('#layers'), person = compositor.people().length > 0
      if (!person) compositorUI.layers.close()
      b.title = person ? 'Layers of the person' : 'Scene layers'
      b.setAttribute('aria-label', b.title)
      b.setAttribute('aria-controls', person ? 'person-layers' : 'layerPanel')
    }
    if (viewOptions.get('comp') === '') compositorUI.open()
    if (viewOptions.get('panel') === 'anatomy') anatomyUI.open()
    if (viewOptions.get('panel') === 'person' && compositor.people().length) compositorUI.layers.open(viewOptions.get('layer'))
    if (viewOptions.get('panel') === 'design') compositorUI.layers.openDesign()
    if (w.id === 'moglob' && viewOptions.get('body') === 'earth-1' && viewOptions.get('panel') === 'cinema') {
      await shareReady
      if (request !== token) return
      if (pictureHouseEntry.enter()) return world
    }
    nav.ready()
    if (world.expedition) $('#loading').hidden = true
    if (world.makeEditable) {
      world.openSdfEditor = (part) => editNodes(false, true, part)
      if (edits.has(world.figure) || ['live', 'sexpr', 'nodes'].some((k) => viewOptions.has(k))) await readyToEdit()
      if (request !== token) return
    }
    live.api.refresh()
    if (
      world.sparring &&
      viewOptions.has('body') &&
      !viewOptions.has('live') &&
      !viewOptions.has('sexpr')
    )
      $('#spar-edit').click()
    if (viewOptions.has('live') || viewOptions.has('sexpr'))
      live.panel.open(viewOptions.has('sexpr') || viewOptions.get('live') === 'source')
    if (viewOptions.has('senses') && agentId) {
      $('#settings').click()
      $('#agent-panel').scrollIntoView({ block: 'start' })
    }
    if (viewOptions.has('layers')) $('#layers').click()
    if (studio || viewOptions.has('nodes')) {
      $('#loading').hidden = true
      await openNodes(viewOptions.get('nodes') === 'instinct', viewOptions.get('nodes') === 'map')
    } else if (entry && viewOptions.has('flow')) {
      $('#loading').hidden = true
      gallery.openFlow(viewOptions.get('flow'))
      sourceDialog.addEventListener(
        'close',
        () => {
          if (currentEntry === entry && location.hash.includes('?flow'))
            history.replaceState(null, '', '#lucid/' + entry.slug + (fit ? '?fit' : ''))
        },
        { once: true },
      )
    }
    return world
  } catch (error) {
    if (request === token) {
      if ((edited && !studio) || fromAPI) {
        $('#loading').hidden = true
        player.suspended = sourceDialog.open
        window.ready = true
        throw error
      }
      report(error)
      window.ready = true
    }
  }
}
const v = new Vector3()
player.afterFrame = (dt, p) => {
  if (!window.ready) return
  camView.frame()
  compositor.frame()
  anatomyUI.frame()
  if (anatomyOpener.hidden === anatomyUI.available()) anatomyOpener.hidden = !anatomyOpener.hidden
  $('#loading').hidden = true
  sources.shown()
  if (!p.paused && !p.suspended) watch.frame(performance.now())
  encounterUI.update()
  whaleUI.frame()
  sparUI.frame()
  rookUI.frame()
  if (p.world.labelHome) {
    if (debugView && p.world.crumble) p.world.labelHome.labels.place = p.world.crumble.label
    showLabels(p.world)
  } else if (debugView && p.world.crumble && $('#place').textContent !== p.world.crumble.label)
    $('#place').textContent = p.world.crumble.label
  if (p.world.wildlife?.subject) {
    const { motion, species } = p.world.wildlife.subject
    const cue = species === 'fox' ? 'Rustle' : motion.label === 'Perched' ? 'Take off' : 'Swoop'
    if ($('#wild-cue span').textContent !== cue) $('#wild-cue span').textContent = cue
    if ($('#place').textContent !== motion.label) $('#place').textContent = motion.label
  }
  if (p.world.patrol && !p.world.simulationEye) {
    const { mind } = p.world.dragon
    const actor = p.world.patrol.actor ?? p.world.objects.get('dragon')
    actor.worldToLocal(mind.viewer.copy(p.camera.position))
    const f = p.world.patrol.flight
    updateFlight(p.world.patrol)
    // riding with him, the eyebrow says what he does (else the labels under the eye stand)
    const label = f
      ? f.label + (f.y > 5 ? ' · ' + Math.round(f.y - 3.8) + ' m' : '')
      : mind.pose.state === 'Guarding'
        ? 'Patrol'
        : mind.pose.state
    if (p.world.patrol.riding && $('#place').textContent !== label) $('#place').textContent = label
  }
  studioUI?.update()
  portraitUI.update()
  // Count submitted frames in wall time. A static field can skip most
  // animation callbacks, including when playback is paused.
  const now = performance.now()
  if (!startFrame || dt === 0) {
    startFrame = now
    frames = 0
    work = 0
    waitAtStart = p.missedFrames
  } else {
    frames++
    work += p.workMs
  }
  const elapsed = now - startFrame
  if (elapsed >= 850 || !frames) {
    if (frames) {
      const fps = (1000 * frames) / elapsed
      $('#rate').textContent = fps < 10 ? fps.toFixed(1) : Math.round(fps)
    }
    if (frames && !p.paused) {
      const cpu = (work / frames).toFixed(1)
      const skipped = Math.max(0, p.missedFrames - waitAtStart)
      timing = {
        width: p.outputCanvas.width,
        height: p.outputCanvas.height,
        economy: p.economy,
        fps: $('#rate').textContent,
        cpu,
        skipped,
        frames,
        ms: Math.round(elapsed),
      }
      $('#timing').textContent = cpu + ' ms to submit · ' + skipped + ' GPU waits'
    } else if (p.paused) $('#timing').textContent = 'Paused'
    showProfile()
    work = 0
    waitAtStart = p.missedFrames
    startFrame = now
    frames = 0
  }
  if (idleCounter) {
    clearTimeout(idleCounter)
    idleCounter = null
  }
  if (p.stillFrame != null) {
    idleCounter = setTimeout(() => {
      $('#rate').textContent = '0'
      startFrame = 0
    }, 1000)
  }
  if ($('#annotations').hidden) return
  const occupied = []
  for (const { el, object, anchor, layer } of pins) {
    v.copy(anchor)
    object?.localToWorld(v)
    v.project(p.camera)
    el.hidden =
      Math.abs(v.z) > 1 ||
      Math.abs(v.x) > 1 ||
      Math.abs(v.y) > 1 ||
      object?.visible === false ||
      (layer && !p.world.objects.get(layer)?.visible)
    if (el.hidden) continue
    const half = el.offsetWidth / 2
    const tip = (v.x + 1) * innerWidth * 0.5
    const x = Math.min(innerWidth - half - 8, Math.max(half + 8, tip))
    let y = (1 - v.y) * innerHeight * 0.5
    for (const rect of occupied.slice().sort((a, b) => b.y - a.y)) {
      if (Math.abs(rect.x - x) < half + rect.half + 5 && Math.abs(rect.y - y) < 61) y = rect.y - 61
    }
    el.hidden = y < 76
    if (el.hidden) continue
    occupied.push({ x, y, half })
    el.style.top = y + 'px'
    el.style.left = x + 'px'
    el.style.setProperty('--offset', tip - x + 'px')
    el.style.setProperty('--rise', (1 - v.y) * innerHeight * 0.5 - y + 'px')
  }
}
const panels = [
  ['#spar-edit', '#spar-panel'],
  ['#flight-jump', '#flightMenu'],
  ['#wharf-explore', '#wharf-menu'],
  ['#layers', '#layerPanel'],
  ['#settings', '#settingsPanel'],
  ['#speed', '#speeds'],
]
function closePanels() {
  panels.forEach(([button, panel]) => {
    $(panel).hidden = true
    $(button).setAttribute('aria-expanded', String(button === '#layers' && compositorUI.layers.shown))
  })
}
function openPanel(button, panel) {
  closePanels()
  $(panel).hidden = false
  $(button).setAttribute('aria-expanded', 'true')
}
for (const [button, panel] of panels) {
  $(button).onclick = () => {
    const open = $(panel).hidden
    closePanels()
    if (open) openPanel(button, panel)
  }
}
{
  // Layers: in a world with a person, the list of the person's layers. It has a button to the layers of the scene.
  const scene = $('#layers').onclick
  $('#layers').onclick = () => {
    if (!$('#layerPanel').hidden || !compositor.people().length) return scene()
    closePanels()
    if (compositorUI.layers.shown) compositorUI.layers.close()
    else compositorUI.layers.open()
  }
}
$('#wharf-menu').addEventListener('click', (event) => {
  if (event.target.closest('.wild-link')) closePanels()
})
document.querySelectorAll('[data-close]').forEach((btn) => (btn.onclick = closePanels))
document.onpointerdown = (e) => {
  if (!panels.some((pair) => pair.some((sel) => $(sel).contains(e.target)))) closePanels()
}
function setIcon(id, glyph, label) {
  $(id).replaceChildren(icon(glyph))
  $(id).title = label
  $(id).setAttribute('aria-label', label)
}
$('#play').onclick = () => {
  player.paused = !player.paused
  player.onPlaybackChange?.()
  if (player.paused) {
    sparUI.mute()
    rookUI.mute()
  }
  resetWatch()
  setIcon('#play', player.paused ? Play : Pause, player.paused ? 'Play' : 'Pause')
}
const stops = $('#flight-stops')
for (const { id, name, time } of acts) {
  const link = element('a', name)
  // the ride on #moglob's patrol at this chapter (worlds/moglob-patrol.js; #patrol?act= redirects here)
  link.href = '#moglob?view=squibb&event=squibb-patrol.' + id
  link.dataset.act = id
  const tag =
    time == null
      ? '674 m'
      : String(Math.floor(time / 60)).padStart(2, '0') +
        ':' +
        String(Math.floor(time % 60)).padStart(2, '0')
  link.append(element('span', tag))
  link.onclick = (e) => {
    if (e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return
    e.preventDefault()
    const { world } = player
    if (!world?.patrol) return
    closePanels()
    world.dragon.mind.lure.visible = false
    world.patrol.seek(id)
    world.step(0)
    updateViewButton()
    updateFlight(world.patrol)
    player.stillFrame = null
    history.replaceState(null, '', link.hash)
    if (player.paused) $('#play').click()
  }
  stops.append(link)
}
/**
 * The patrol's controls (#moglob at Canary Wharf, worlds/moglob-patrol.js, while the patrol has the focus): the
 * chapters (Flight), the sound, the lure, Ride with Squibb and, while riding, the ride camera's modes. In #london
 * the toggle opens the patrol (#patrol redirects to #moglob).
 */
function patrolUI(world, watching = document.body.classList.contains('watching')) {
  const patrol = world?.patrol ?? null
  const toggle = $('#wharf-toggle')
  if (world?.moglob) {
    $('#wharf-actions').hidden = !patrol || !!world.outing
    for (const id of ['wharf-night', 'wild-cue', 'wharf-explore']) $('#' + id).hidden = true
    $('#patrol-view').hidden = !patrol?.riding
  }
  document.body.classList.toggle('flying', !!patrol?.riding)
  // sceneSound forwards the common button to the always-hidden patrol control.
  for (const id of ['patrol-lure', 'flight-jump']) $('#' + id).hidden = !patrol
  if (patrol) {
    toggle.title = patrol.riding ? 'Leave the ride' : 'Ride with Squibb'
    toggle.setAttribute('aria-label', toggle.title)
    toggle.setAttribute('aria-pressed', String(patrol.riding))
    if (patrol.riding) toggle.replaceChildren(icon(Building2))
    else {
      const label = element('span', 'Ride with ')
      label.className = 'patrol-prefix'
      toggle.replaceChildren(icon(Orbit), label, 'Squibb')
    }
    updateFlight(patrol)
    return
  }
  toggle.removeAttribute('aria-pressed')
  toggle.title = watching ? 'Back to skyline' : 'Patrol with Squibb'
  toggle.setAttribute('aria-label', toggle.title)
  if (watching) toggle.replaceChildren(icon(Building2))
  else {
    const label = element('span', 'Patrol with ')
    label.className = 'patrol-prefix'
    toggle.replaceChildren(icon(Orbit), label, 'Squibb')
  }
}
function updateFlight(patrol) {
  const f = patrol.flight
  const current = f?.sortie ? 'sortie' : f ? acts.findLast((a) => a.time !== null && a.time <= f.time).id : 'walk'
  if (stops.dataset.current !== current) {
    stops.dataset.current = current
    for (const el of stops.children) el.setAttribute('aria-current', String(el.dataset.act === current))
  }
  const button = $('#patrol-lure')
  const action = f ? 'Breathe fire' : 'Cast lure'
  if (button.title !== action) setIcon('#patrol-lure', f ? Flame : Gem, action)
}
$('#watch-crumble').onclick = () => {
  location.hash = 'crumble'
}
$('#watch-bramble').onclick = () => {
  player.trackingCamera.focusCompanion()
  live.api.refresh()
  updateViewButton()
  player.stillFrame = null
}
$('#watch-squibb').onclick = () => {
  location.hash = 'patrol'
}
$('#watch-claudio').onclick = () => {
  location.hash = 'moglob?view=claudio'
}
$('#watch-fox').onclick = () => {
  location.hash = 'fox'
}
$('#watch-gull').onclick = () => {
  location.hash = 'gull'
}
$('#wild-cue').onclick = () => {
  player.world.crumble?.cue()
  player.world.wildlife?.subject?.motion.cue()
  if (player.paused) $('#play').click()
}
$('#wharf-toggle').onclick = () => {
  const patrol = player.world.patrol
  // #moglob's patrol: ride with Squibb, or leave the ride (the view stays where it is, the person's again)
  if (patrol) {
    patrol.riding = !patrol.riding
    player.followHeld = false
    patrolUI(player.world)
    updateViewButton()
    player.stillFrame = null
    return
  }
  location.hash = player.world.crumble || player.world.wildlife?.subject ? 'london' : 'patrol'
}
let frameTimer, tapStart
function setClearView(enabled) {
  document.body.classList.toggle('clear-view', enabled)
  clearTimeout(frameTimer)
  $('#frame-hint').hidden = !enabled
  if (enabled) {
    closePanels()
    live.panel.close()
    studioUI?.close()
    frameTimer = setTimeout(() => ($('#frame-hint').hidden = true), 2300)
  }
}
$('#frame-view').onclick = () => setClearView(true)
function restoreControls() {
  setClearView(false)
  const [name, search] = location.hash.split('?')
  const options = new URLSearchParams(search)
  if (options.has('clear')) {
    options.delete('clear')
    history.replaceState(null, '', name + (options.size ? '?' + options : ''))
  }
}
const frameCanvas = $('#viewport')
frameCanvas.addEventListener('pointerdown', (event) => {
  tapStart =
    event.isPrimary && document.body.classList.contains('clear-view')
      ? [event.clientX, event.clientY]
      : null
})
frameCanvas.addEventListener('pointercancel', () => {
  tapStart = null
})
frameCanvas.addEventListener('pointermove', (event) => {
  if (tapStart && Math.hypot(event.clientX - tapStart[0], event.clientY - tapStart[1]) >= 7)
    tapStart = null
})
frameCanvas.addEventListener('pointerup', (event) => {
  if (tapStart && Math.hypot(event.clientX - tapStart[0], event.clientY - tapStart[1]) < 7) {
    restoreControls()
  }
  tapStart = null
})
function districtAddress() {
  const view = player.view.label === 'Greenland Pier' ? 'pier' : player.view.label.toLowerCase()
  // Keep the market when cycling views, including a shared aisle link
  // which mounted it with the default count.
  const crowd = new URLSearchParams(location.hash.split('?')[1])
  const market = new URLSearchParams()
  if (crowd.has('chars') || crowd.get('view') === 'aisle') {
    market.set('chars', crowd.get('chars') || '150')
    for (const k of ['charbrain', 'charhour', 'charrate']) if (crowd.has(k)) market.set(k, crowd.get(k))
  }
  const hash =
    '#london?view=' +
    view +
    (market.size ? '&' + market : '') +
    (player.world.preset.night ? '&time=night' : '') +
    (player.world.splatTiles ? '&splats=' + player.world.splatTiles.kind : '')
  history.replaceState(null, '', hash)
  updateViewButton()
}
$('#wharf-night').onclick = () => {
  const { world, view } = player
  if (!world.setNight) return
  const night = !world.preset.night
  world.setNight(night)
  if (night && view.label !== 'Greenland Pier') {
    Object.assign(
      view,
      view.viewpoints.find((v) => v.label === 'Greenland Pier'),
    )
    player.home()
  }
  districtAddress()
  player.stillFrame = null
}
function nextDistrictView() {
  const { viewpoints, label } = player.view
  return viewpoints[(viewpoints.findIndex((v) => v.label === label) + 1) % viewpoints.length]
}
function updateViewButton() {
  const patrol = player.world.patrol
  const tracker = player.trackingCamera
  if (player.world.bramble) {
    const name = tracker.companion ? 'Crumble' : 'Bramble'
    const active = tracker.companion ? 'bramble' : 'crumble'
    // A globe world (#moglob): the character's name is a home label, shown only while the eye is on its street.
    if (player.world.labelHome) {
      player.world.labelHome.labels.title = avatarName(active)
      showLabels(player.world)
    } else {
      $('h1').textContent = avatarName(active)
      document.title = avatarName(active) + ' · Lucid Goose'
    }
    agentId = active
    $('#agent-id').value = active
    agentUpdate()
    $('#watch-bramble span').textContent = name
    $('#watch-bramble').title = 'Follow ' + name
  }
  if (!tracker && !patrol && player.view.viewpoints) {
    const night = !!player.world.preset.night
    const button = $('#wharf-night')
    button.replaceChildren(icon(night ? Sun : Moon), element('span', night ? 'Day' : 'Night'))
    button.title = night ? 'Return to daylight' : 'Night from Greenland Pier'
    button.setAttribute('aria-pressed', String(night))
    button.setAttribute('aria-label', button.title)
    if (player.world.labelHome) {
      Object.assign(player.world.labelHome.labels, { sequence: night ? 'After dark' : 'London', place: player.view.label })
      showLabels(player.world)
    } else {
      $('#sequence').textContent = night ? 'After dark' : 'London'
      $('#place').textContent = player.view.label
    }
  }
  const riding = !!patrol?.riding
  const label = riding
    ? patrol.mode
    : tracker
      ? tracker.wide
        ? 'Close'
        : 'Wide'
      : nextDistrictView().label
  const tip = riding ? 'Change camera · currently ' + label : 'Switch to ' + label + ' view'
  $('#patrol-view span').textContent = label === 'Greenland Pier' ? 'Pier' : label
  $('#patrol-view').title = tip
  $('#patrol-view').setAttribute('aria-label', tip)
}
$('#patrol-view').onclick = () => {
  const patrol = player.world.patrol
  if (patrol?.riding) patrol.nextView()
  else if (player.trackingCamera) player.trackingCamera.toggle()
  else if (player.view?.viewpoints) {
    Object.assign(player.view, nextDistrictView())
    player.home()
    districtAddress()
  } else return
  updateViewButton()
  player.stillFrame = null
}
$('#patrol-lure').onclick = () => {
  if (!player.world.patrol) return
  if (player.paused) $('#play').click()
  if (player.world.patrol.flight) player.world.patrol.roar()
  else player.world.dragon.mind.launch(new Vector3(-2.5, 0, 7.1))
}
$('#reset').onclick = () => {
  encounterUI.reset()
  player.world?.atlas?.replay?.(player.world)
  player.controls.autoRotate = $('#orbit').checked = false
  if (player.view) player.home()
  if (player.world?.patrol || (player.world && player.trackingCamera)) updateViewButton()
}
$('#labels').onclick = () => {
  const visible = $('#annotations').hidden
  $('#labels').setAttribute('aria-pressed', visible)
  $('#annotations').hidden = !visible
}
for (const speed of [0.25, 0.5, 1, 1.5, 2]) {
  const btn = element('button', speed + '×')
  btn.setAttribute('aria-pressed', speed === 1)
  btn.onclick = () => {
    player.speed = speed
    $('#speed span').textContent = btn.textContent
    $('#speed').setAttribute('aria-label', btn.textContent + ', playback speed')
    for (const item of $('#speeds').children) item.setAttribute('aria-pressed', item === btn)
    closePanels()
  }
  $('#speeds').append(btn)
}
function rendererName() {
  const r = player.renderer.state
  return r.active === 'webgl2' ? 'WebGL2 (fallback)' : r.active === 'webgpu' ? 'WebGPU' : 'No renderer'
}
function showProfile() {
  const canvas = player.outputCanvas
  const mode = player.economy
    ? player.quality.headset && !player.quality.forced
      ? 'Adaptive · reduced effects'
      : 'Lite'
    : $('#resolution').selectedOptions[0].textContent
  $('#stats').textContent =
    rendererName() +
    ' · ' +
    mode +
    ' · ' +
    canvas.width +
    ' × ' +
    canvas.height +
    (player.stage?.fieldWarning
      ? ' · SDF check failed'
      : player.stage?.fieldMode === 'portable'
        ? ' · Portable SDF'
        : '')
}
let copyLabel
$('#copy-stats').onclick = async () => {
  const canvas = player.outputCanvas
  const activeLite = timing?.economy ?? player.economy
  const details = [
    'Lucid Goose v28 · ' +
      (currentEntry?.slug ??
        player.world?.wildlife?.focus ??
        (player.world?.crumble
          ? 'crumble'
          : player.world?.patrol
            ? 'patrol'
            : (worlds[index]?.id ?? 'custom'))),
    (player.stage?.software ? 'Software ' : '') +
      rendererName() +
      ' · ' +
      $('#resolution').value +
      (activeLite
        ? player.quality.headset && !player.quality.forced
          ? ' (reduced effects)'
          : ' (Lite active)'
        : '') +
      ' · target ' +
      player.quality.target +
      ' Hz',
    'SDF · ' + (player.stage?.fieldMode ?? 'unknown') + ' · ' + (player.stage?.fieldTest ?? 'pending'),
    ...(player.stage?.adapter ? ['Adapter · ' + player.stage.adapter] : []),
    ...[player.world?.rooks?.padStatus, player.xrDisplay, player.xrError].filter(Boolean),
    ...(player.stage?.timing?.lines() ?? []),
    ...(peekGovernor()?.lines() ?? []),
    (timing?.width ?? canvas.width) +
      '×' +
      (timing?.height ?? canvas.height) +
      ' render · ' +
      canvas.clientWidth +
      '×' +
      canvas.clientHeight +
      ' viewport',
    timing
      ? timing.fps +
        ' FPS · ' +
        timing.cpu +
        ' ms average update and submit · ' +
        timing.skipped +
        ' callbacks skipped while GPU busy (' +
        timing.frames +
        ' frames in ' +
        timing.ms +
        ' ms)'
      : 'No playback sample yet',
  ].join('\n')
  const button = $('#copy-stats'),
    fallback = $('#perf-text')
  fallback.hidden = true
  try {
    await navigator.clipboard.writeText(details)
    button.textContent = 'Copied'
  } catch {
    fallback.value = details
    fallback.hidden = false
    fallback.select()
    button.textContent = 'Select and copy the report'
  }
  clearTimeout(copyLabel)
  copyLabel = setTimeout(() => (button.textContent = 'Copy performance report'), 2400)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    sparUI.mute()
    rookUI.mute()
  }
  player.last = null
  player.quality.reset()
  resetWatch()
  startFrame = 0
})
$('#counter').onchange = (e) => ($('#meter').hidden = !e.target.checked)
$('#orbit').onchange = (e) => {
  player.controls.autoRotateSpeed = 0.42
  player.controls.autoRotate = e.target.checked
}
const watch = new PlaybackWatch()
const liteButton = $('#lite-toggle'),
  litePrompt = $('#lite-prompt'),
  rendering = $('#resolution')
let priorMode = 'auto',
  dismissed = false
function resetWatch() {
  watch.reset()
  litePrompt.hidden = true
}
function syncLite() {
  const pinned = rendering.value === 'lite'
  const auto = player.economy && !pinned && !player.quality.headset
  const state = pinned ? 'on' : auto ? 'auto' : 'off'
  if (liteButton.dataset.mode === state) return
  liteButton.dataset.mode = state
  liteButton.setAttribute('aria-pressed', String(pinned))
  liteButton.title = pinned
    ? 'Turn off Lite'
    : auto
      ? 'Adaptive is using Lite. Keep it on'
      : player.quality.headset
        ? 'Use manual Lite for lower resolution'
        : 'Use Lite rendering'
}
function setRendering(mode) {
  const oldScale = player.economy ? player.quality.scale : 1
  if (mode !== 'lite') priorMode = mode
  rendering.value = mode
  player.scale = mode === 'auto' || mode === 'lite' ? null : Number(mode)
  player.quality.setLite(mode === 'lite')
  if (mode === 'lite') player.quality.scale = Math.min(player.quality.scale, oldScale)
  resetWatch()
  syncLite()
  const url = new URL(location.href)
  if (mode === 'lite') url.searchParams.set('quality', 'lite')
  else url.searchParams.delete('quality')
  if (url.href !== location.href && /^https?:$/.test(url.protocol)) history.replaceState(null, '', url)
  startFrame = 0
  timing = null
  $('#timing').textContent = ''
  $('#target').disabled = player.scale != null
  player.resize()
  showProfile()
}
rendering.onchange = () => setRendering(rendering.value)
liteButton.onclick = () => {
  if (rendering.value === 'lite') dismissed = true
  setRendering(rendering.value === 'lite' ? priorMode : 'lite')
}
$('#lite-accept').onclick = () => setRendering('lite')
$('#lite-dismiss').onclick = () => {
  dismissed = true
  resetWatch()
}
syncLite()
// This still fires while the renderer is waiting for the WebGPU queue.
// Never interrupt a static scene, a paused player, a dialog or a hidden tab.
setInterval(() => {
  syncLite()
  if (
    player.immersive ||
    (player.quality.headset && player.economy) ||
    dismissed ||
    rendering.value === 'lite' ||
    !window.ready ||
    !player.world ||
    player.suspended ||
    player.paused ||
    document.hidden ||
    !$('#error').hidden ||
    (player.view?.lucid && !player.world.objects.get('sdf')?.lucidAnimated) ||
    document.querySelector('dialog[open],.panel:not([hidden])')
  ) {
    resetWatch()
    return
  }
  const result = watch.check(performance.now(), player.quality.target)
  if (result === 'ok' && !litePrompt.matches(':focus-within,:hover')) litePrompt.hidden = true
  if (result !== 'slow' && result !== 'stalled') return
  const auto = player.economy
  const reason = result === 'stalled' ? 'Waiting for a frame' : 'Slow playback'
  const help = auto ? 'Adaptive is using Lite.' : 'Lower detail for smoother motion.'
  if ($('#lite-reason').textContent !== reason || $('#lite-help').textContent !== help) {
    $('#lite-reason').textContent = reason
    $('#lite-help').textContent = help
    $('#lite-accept').textContent = auto ? 'Keep Lite' : 'Try Lite'
  }
  litePrompt.hidden = false
}, 350)
$('#target').onchange = (e) => {
  resetWatch()
  timing = null
  startFrame = 0
  player.quality.target = Number(e.target.value)
  player.quality.reset()
}
$('#fullscreen').hidden = !document.fullscreenEnabled
$('#fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch (error) {
    report(error)
  }
}
document.onfullscreenchange = () => {
  setIcon(
    '#fullscreen',
    document.fullscreenElement ? Minimize : Maximize,
    document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen',
  )
  $('#fullscreen').append(element('span', $('#fullscreen').title))
}
async function importAsset(file) {
  if (!file) return
  try {
    if (/\.(?:json|sexpr|sexp)$/i.test(file.name) && file.size < 67108864) {
      const text = await file.text()
      if (text.includes('meridianWorld') || text.includes('fieldVersion')) {
        const doc = /\.json$/i.test(file.name) ? JSON.parse(text) : sexprToScene(text)
        if (doc.meridianWorld === 'splats') {
          const w = worlds.find((w) => w.id === 'splats')
          edits.set('splats', doc)
          if (location.hash === '#splats') await load(w)
          else location.hash = 'splats'
          return
        }
        if (
          ['dragon', 'donkey', 'fox', 'gull', 'crumble', 'brambleStreet'].includes(doc.meridianWorld)
        ) {
          const id = doc.meridianWorld
          const { completeDragon, lureScene } = id === 'dragon' ? await import('./worlds/dragon.js') : {}
          const full = id === 'dragon' ? completeDragon(doc) : doc
          if (full.fieldVersion !== 1) throw Error('Missing fieldVersion')
          createLucid(full).dispose()
          if (id === 'dragon') createLucid(lureScene(full)).dispose()
          if (id === 'fox' && ['red', 'silver'].includes(doc.sparringActor)) {
            const silver = doc.sparringActor === 'silver'
            edits.set(silver ? 'sparringSilver' : 'sparring', full)
            const route = silver ? '#sparring?view=silver' : '#sparring'
            if (location.hash === route) navigate()
            else location.hash = route
            return
          }
          edits.set(id, full)
          if (id === 'brambleStreet') {
            if (location.hash === '#crumble?view=bramble') navigate()
            else location.hash = 'crumble?view=bramble'
            return
          }
          if (location.hash === '#' + id || (id === 'dragon' && player.world.patrol)) navigate()
          else location.hash = '#' + id
          return
        }
        if (doc.fieldVersion === 1) {
          await load({ name: doc.title || file.name, place: 'Local' }, null, null, doc)
          return
        }
      }
    }
    load({ name: file.name, place: 'Local' }, file)
  } catch (e) {
    report(e)
  }
}
$('#example').onclick = async () => {
  try {
    const response = await fetch('./mobile.json')
    if (!response.ok) throw Error('Example unavailable')
    importAsset(new File([await response.blob()], 'mobile.json'))
  } catch (error) {
    report(error)
  }
}
$('#openAsset').onclick = () => $('#asset').click()
$('#asset').onchange = (e) => {
  importAsset(e.target.files[0])
  e.target.value = ''
}
window.ondragover = (e) => e.preventDefault()
window.ondrop = (e) => {
  e.preventDefault()
  importAsset(e.dataTransfer.files[0])
}
window.onkeydown = (e) => {
  if (player.world?.expedition) return
  if (e.key === 'Escape') {
    closePanels()
    restoreControls()
  }
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.target.matches('select,input,textarea,[contenteditable]') ||
    e.repeat
  )
    return
  if (gallery.isOpen() || $('#node-editor') || sourceDialog.open || $('#sources-panel').open) return
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    if (currentEntry) {
      const delta = e.key === 'ArrowRight' ? 1 : -1
      const next = catalog[(catalog.indexOf(currentEntry) + delta + catalog.length) % catalog.length]
      location.hash = sceneRoute(next)
    } else if (e.key === 'ArrowRight') choose(index + 1)
    else choose(index < 0 ? worlds.length - 1 : index - 1)
  }
  if (e.code === 'Space' && !e.target.matches('button')) {
    e.preventDefault()
    $('#play').click()
  }
  if (e.key === 'r') $('#reset').click()
  if (e.key === 'l' && !$('#labels').hidden) $('#labels').click()
  if (e.key === 'h') {
    if (document.body.classList.contains('clear-view')) restoreControls()
    else setClearView(true)
  }
}
navigate()
