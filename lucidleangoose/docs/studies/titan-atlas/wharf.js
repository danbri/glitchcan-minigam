import { Vector3 } from 'three'
import { renderer } from './wharf-render.js'
import { views } from './wharf-layout.js'
import { times, tideHeight, lighting } from './thames-clock.js'

const $ = (s) => document.querySelector(s)
const canvas = $('canvas'),
  params = new URLSearchParams(location.search)
const has = (o, k) => Object.hasOwn(o, k)
const read = (name, d, min, max) =>
  params.has(name) && Number.isFinite(+params.get(name))
    ? Math.max(min, Math.min(max, +params.get(name)))
    : d
const initial = params.get('light')
const water = { glass: 0.025, ripple: 0.42, chop: 1 }
const state = {
  view: has(views, params.get('view')) ? params.get('view') : 'river',
  hour: read('hour', has(times, initial) ? times[initial] : times.night, 0, 23.99),
  wind: has(water, params.get('water')) ? water[params.get('water')] : water.ripple,
  phase: read('tide', 0.1, 0, 1),
  t: read('time', 0.9, 0, 1e6),
  paused: params.has('time'),
}
let failed = false,
  dirty = true,
  scene,
  eye,
  yaw,
  pitch,
  focal
function fail(e) {
  if (failed) return
  failed = true
  console.error(e)
  $('#status').hidden = false
  $('#status').textContent = e.message
  $('#fallback').hidden = false
}
function update() {
  dirty = true
  for (const b of document.querySelectorAll('button[data-key]')) {
    const { key, value } = b.dataset
    b.setAttribute(
      'aria-pressed',
      state[key] === (key === 'view' ? value : key === 'hour' ? times[value] : water[value]),
    )
  }
  $('#pause').textContent = state.paused ? 'Play' : 'Pause'
  $('#hour').value = state.hour
  $('#tide').value = state.phase
  $('#clock').textContent = new Date(lighting(state.hour).ms).toISOString().slice(11, 16) + ' UTC'
  $('#level').textContent = tideHeight(state.phase).toFixed(2) + ' m'
}
function jump(name) {
  const [pos, aim, lens] = views[name]
  state.view = name
  eye = new Vector3(...pos)
  const dir = new Vector3(...aim).sub(eye).normalize()
  yaw = Math.atan2(dir.x, -dir.z)
  pitch = Math.asin(dir.y)
  focal = lens
  update()
}
function camera() {
  const fw = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
  const rt = new Vector3(Math.cos(yaw), 0, Math.sin(yaw))
  const up = rt.clone().cross(fw)
  return {
    eye: eye.toArray(),
    fw: fw.toArray(),
    rt: rt.toArray(),
    up: up.toArray(),
    f: focal * Math.max(1, Math.min(2.15, (0.92 * canvas.height) / canvas.width)),
  }
}
for (const b of document.querySelectorAll('button[data-key]'))
  b.onclick = () => {
    const { key, value } = b.dataset
    if (key === 'view') jump(value)
    else state[key] = key === 'hour' ? times[value] : water[value]
    update()
  }
$('#tide').oninput = (e) => {
  state.phase = +e.target.value
  update()
}
$('#hour').oninput = (e) => {
  state.hour = +e.target.value
  update()
}
$('#pause').onclick = () => {
  state.paused = !state.paused
  update()
}
$('#settings').onclick = () => {
  $('aside').hidden = !$('aside').hidden
  $('#settings').setAttribute('aria-expanded', !$('aside').hidden)
}
const points = new Map()
const span = () => {
  const [a, b] = points.values()
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)
}
function zoom(factor) {
  focal = Math.min(1.1, Math.max(0.05, focal * factor))
  dirty = true
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  points.set(e.pointerId, e)
}
canvas.onpointermove = (e) => {
  const a = points.get(e.pointerId)
  if (!a) return
  const d = points.size === 2 ? span() : 0
  points.set(e.pointerId, e)
  if (d > 2) return zoom(d / Math.max(2, span()))
  yaw -= ((e.clientX - a.clientX) * 2 * camera().f) / innerHeight
  pitch = Math.max(-1.54, Math.min(1.54, pitch + ((e.clientY - a.clientY) * 2 * camera().f) / innerHeight))
  dirty = true
}
canvas.onlostpointercapture = (e) => points.delete(e.pointerId)
canvas.onwheel = (e) => {
  e.preventDefault()
  zoom(Math.exp(0.001 * e.deltaY))
}
for (const name of [
  'contextmenu',
  'gesturestart',
  'gesturechange',
  'gestureend',
  'selectstart',
  'dragstart',
])
  document.addEventListener(name, (e) => e.preventDefault(), { passive: false })
document.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length > 1) e.preventDefault()
  },
  { passive: false },
)
const keys = new Set()
window.onkeydown = (e) => {
  if (e.key === 'Escape' && !$('aside').hidden) $('#settings').click()
  if (!e.metaKey && !e.ctrlKey && !e.altKey) keys.add(e.key.toLowerCase())
}
window.onkeyup = (e) => keys.delete(e.key.toLowerCase())
window.onblur = () => keys.clear()
function resize() {
  const dpr = Math.min(devicePixelRatio, 1.65, Math.sqrt(1550000 / (innerWidth * innerHeight)))
  canvas.width = Math.round(innerWidth * dpr)
  canvas.height = Math.round(innerHeight * dpr)
  dirty = true
}
let last = 0
async function tick(now) {
  if (failed) return
  const dt = Math.max(0, Math.min(0.1, (now - last) * 0.001))
  last = now
  if (!state.paused) {
    state.t += dt
    state.phase = (state.phase + dt / (12 * 3600 + 25 * 60)) % 1
    if (document.activeElement !== $('#tide')) $('#tide').value = state.phase
    $('#level').textContent = tideHeight(state.phase).toFixed(2) + ' m'
    dirty = true
  }
  if (keys.size) {
    const { rt, fw } = camera()
    const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b))
    const step = dt * (keys.has('shift') ? 75 : Math.min(150, Math.max(1.5, eye.y - 3) * 0.92))
    eye.addScaledVector(new Vector3(...rt), axis('d', 'a') * step)
    eye.addScaledVector(new Vector3(...fw), axis('w', 's') * step)
    eye.y = Math.max(4.18, eye.y + axis('e', 'q') * step)
    dirty = true
  }
  if (dirty) {
    dirty = false
    try {
      scene.render(camera(), state)
      await scene.device.queue.onSubmittedWorkDone()
    } catch (e) {
      fail(e)
      return
    }
    if (!failed) $('#status').hidden = true
  }
  requestAnimationFrame(tick)
}
async function start() {
  resize()
  jump(state.view)
  window.addEventListener('resize', resize)
  scene = await renderer(canvas, fail)
  window.wharf = { scene, state, jump, camera, update }
  requestAnimationFrame(tick)
}
start().catch(fail)
