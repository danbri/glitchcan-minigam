import { Pilot, stops } from './pilot.js'
import { renderer } from './renderer.js'

const $ = (s) => document.querySelector(s)
const canvas = $('canvas'),
  loader = $('main'),
  controls = $('section'),
  button = $('#tour')
const query = new URLSearchParams(location.search)
let place = Object.prototype.hasOwnProperty.call(stops, query.get('view')) ? query.get('view') : 'arch'
const pilot = new Pilot(place)
let dirty = true,
  held = 0,
  drag = false,
  pad = [0, 0],
  clock = 0,
  fps = 0,
  ratio = 1
const keys = new Set(),
  pointers = new Map()

const offset = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const span = () => offset(...pointers.values())
const cancel = (e) => e.preventDefault()
for (const name of [
  'gesturestart',
  'gesturechange',
  'gestureend',
  'contextmenu',
  'selectstart',
  'touchmove',
  'dblclick',
])
  document.addEventListener(name, cancel, { passive: false })
function hud() {
  for (const b of document.querySelectorAll('[data-site]'))
    b.setAttribute('aria-pressed', b.dataset.site === place)
  const running = !!pilot.run && !pilot.run.paused
  $('#tour span').textContent = running ? 'Pause' : pilot.run ? 'Resume' : 'Fly descent'
  $('#tour path').setAttribute('d', running ? 'M3 1H7V15H3ZM10 1H14V15H10Z' : 'M2 1L15 8 2 15Z')
  $('#hint').hidden = !place || !!pilot.run
  dirty = true
}
function toggleHelp() {
  controls.hidden = !controls.hidden
  $('#help').setAttribute('aria-expanded', !controls.hidden)
}
$('#help').onclick = toggleHelp
function manual() {
  if (pilot.run || place) {
    pilot.stop()
    place = null
    hud()
  }
  dirty = true
}
function jump(name) {
  pilot.jump(name)
  place = name
  if (!controls.hidden) toggleHelp()
  hud()
}
for (const b of document.querySelectorAll('[data-site]')) b.onclick = () => jump(b.dataset.site)
button.onclick = () => {
  if (pilot.run) pilot.run.pause(!pilot.run.paused)
  else {
    place = null
    pilot.tour()
  }
  hud()
}
function capture(node, onMove, onEnd) {
  node.onpointerdown = (e) => {
    node.setPointerCapture(e.pointerId)
    onMove(e)
  }
  node.onpointermove = (e) => {
    if (node.hasPointerCapture(e.pointerId)) onMove(e)
  }
  node.onlostpointercapture = onEnd
}
for (const b of document.querySelectorAll('[data-lift]'))
  capture(
    b,
    () => (held = Number(b.dataset.lift)),
    () => (held = 0),
  )
function stick(e) {
  const r = $('#pilot').getBoundingClientRect()
  const x = e ? e.x - r.x - r.width / 2 : 0,
    y = e ? e.y - r.y - r.height / 2 : 0
  const k = Math.max(32, Math.hypot(x, y))
  pad = [x / k, -y / k]
  $('#knob').style.transform = `translate(${pad[0] * 30}px,${-pad[1] * 30}px)`
}
capture($('#pilot'), stick, () => stick(null))
canvas.onpointerdown = (e) => {
  if (!controls.hidden) toggleHelp()
  if (!pointers.size) drag = false
  pointers.set(e.pointerId, e)
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = (e) => {
  const prev = pointers.get(e.pointerId)
  if (!prev) return
  if (pointers.size === 2) {
    const before = span()
    pointers.set(e.pointerId, e)
    const delta = span() - before
    manual()
    pilot.fly(Math.sign(delta), 0, 0, Math.min(0.15, Math.abs(delta) * 0.009))
    drag = true
    return
  }
  if (!drag && offset(prev, e) < 3) return
  drag = true
  if (!pilot.run) manual()
  pilot.turn((e.x - prev.x) * 0.004, (prev.y - e.y) * 0.004)
  pointers.set(e.pointerId, e)
  dirty = true
}
canvas.onlostpointercapture = (e) => {
  pointers.delete(e.pointerId)
  if (!pointers.size) {
    pilot.run?.release()
    if (!drag && pilot.run) manual()
  }
}
canvas.onwheel = (e) => {
  cancel(e)
  manual()
  pilot.fly(-Math.sign(e.deltaY), 0, 0, Math.min(0.33, Math.abs(e.deltaY) * 0.002))
}
window.onkeydown = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape') {
    manual()
    if (!controls.hidden) toggleHelp()
  }
  if (e.key.startsWith('Arrow')) cancel(e)
  keys.add(e.key.toLowerCase())
}
window.onkeyup = (e) => keys.delete(e.key.toLowerCase())
window.onblur = () => {
  keys.clear()
  held = 0
  stick(null)
}
const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b))

function fail(err) {
  console.error(err)
  loader.className = 'error'
  loader.textContent = err.message || String(err)
  loader.hidden = false
}
function height(h) {
  return h >= 1000
    ? Math.round(h / 1000).toLocaleString('en-GB') + ' km'
    : h < 1
      ? Math.round(h * 100) + ' cm'
      : h.toFixed(h < 10 ? 1 : 0) + ' m'
}
function init() {
  const gpu = renderer(canvas)
  const stats = gpu.bake()

  if (query.get('tour') === '1') button.click()
  hud()
  function frame(now) {
    const dt = Math.max(0, Math.min(0.1, (now - clock) * 0.001))
    clock = now
    const forward = axis('w', 's') + pad[1],
      side = axis('d', 'a') + pad[0],
      rise = axis('e', 'q') + held
    const yaw = axis('arrowright', 'arrowleft'),
      pitch = axis('arrowup', 'arrowdown')
    if (forward || side || rise) {
      manual()
      pilot.fly(forward, side, rise, dt, keys.has('shift') ? 4 : 1)
    }
    if (yaw || pitch) {
      if (!pilot.run) manual()
      pilot.turn(yaw * 1.3 * dt, pitch * 1.3 * dt)
      dirty = true
    }
    if (pilot.run && !pilot.run.paused) {
      pilot.update(dt)
      if (!pilot.run) hud()
      dirty = true
    }
    if (dirty) {
      const k = Math.min(devicePixelRatio, Math.sqrt(1800000 / (innerWidth * innerHeight))) * ratio
      const w = Math.max(1, Math.floor(innerWidth * k)),
        h = Math.max(1, Math.floor(innerHeight * k))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      gpu.draw(pilot.frame(), w, h)
      $('#height').textContent = height(pilot.height)
      if (loader.hidden && dt > 0) {
        fps = 0.91 * fps + 0.09 * (1 / dt)
        if (fps < 26 && fps > 0 && ratio > 0.58) ratio = Math.max(0.58, ratio - 0.025)
        if (fps > 53 && ratio < 1) ratio = Math.min(1, ratio + 0.012)
      } else fps = 50
      loader.hidden = true
      dirty = false
    }
    requestAnimationFrame(frame)
  }
  // Expose the live pose and bake counts for reproducible browser probes.
  window.titan = {
    pilot,
    stats,
    jump,
    redraw() {
      dirty = true
    },
  }
  window.onresize = () => {
    dirty = true
  }
  requestAnimationFrame(frame)
}
canvas.addEventListener('webglcontextlost', (e) => {
  cancel(e)
  fail(Error('Graphics context lost. Reload to restart the flight.'))
})
requestAnimationFrame(() =>
  requestAnimationFrame(() => {
    try {
      init()
    } catch (e) {
      fail(e)
    }
  }),
)
