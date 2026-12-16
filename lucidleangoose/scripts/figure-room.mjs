// Bundle on demand for the static Pages study. Shares the app's SDF renderer
// and anatomy solver. No second shader or motion format in the study.
// node_modules/.bin/esbuild scripts/figure-room.mjs --bundle --minify --supported:template-literal=false --format=esm --outfile=docs/studies/05-figures/room.js
import { PerspectiveCamera, Scene } from 'three'
import { fieldStage } from '../src/engine/field-gpu.js'
import { implicit } from '../src/engine/implicit.js'
import { createCrumbleC, crumbleChannels } from '../src/worlds/crumble-c-body.js'
import { createApeReach } from '../src/worlds/crumb-ape-reach.js'
import { apePace } from '../src/worlds/crumb-ape-body.js'

const el = id => document.getElementById(id)
const canvas = el('display')
const state = el('status')
let failed = false
function fault(error) {
  failed = true
  canvas.hidden = true
  el('still').hidden = false
  state.textContent = 'The 3D view stopped. The studio captures are still available.'
  el('controls').disabled = true
  console.error(error)
}

async function loadField(name) {
  const response = await fetch(name + '.json')
  if (!response.ok) throw Error('Field asset unavailable')
  return response.json()
}

export async function start(name) {
  const doc = await loadField(name)
  let actor = implicit(doc)
  const scene = new Scene()
  scene.add(actor)
  const ape = name === 'ape'
  const anatomy = () => createCrumbleC({ body: structuredClone(doc.physics.anatomy), soft: doc.physics.soft })
  let sim = ape ? anatomy() : undefined
  const world = { scene, character: true, time: 0, crumble: { yaw: 0, fieldProgram: actor.program, height: ape ? 1.5 : 1.82 } }
  const camera = new PerspectiveCamera(28, 1, 0.035, 80)
  const stage = await fieldStage(canvas, fault, { onLost: fault })
  const targets = ape ? [[0, 0.74, 0.07, 4.25], [0, 1.23, 0.56, 1.45], [0.36, 0.19, 0.43, 1.55]] :
    [[-0.11, 0.92, 0, 4.68], [-0.81, 1.64, 0.15, 0.92], [0.4, 0.13, 0.04, 1.14], [0.245, 0.493, 0.191, 0.66]]
  const orbit = el('orbit'), tilt = el('tilt'), speed = el('speed'), play = el('play')
  const channels = {}
  let reach, marker
  const task = el('task')
  function reset() {
    pause(true)
    velocity = steps = available = 0
    statusTick = -1
    const isReach = task.value !== 'walk'
    el('pace').hidden = isReach
    el('aim').hidden = !isReach
    if (marker) marker.visible = isReach
    if (!isReach) {
      reach = null
      sim = anatomy()
      targets[2] = [0.36, 0.19, 0.43, 1.55]
      return
    }
    const side = Number(el('side').value)
    const point = { low: [0.44, 0.35, 0.69], middle: [0.36, 0.6, 0.8], high: [0.29, 0.82, 0.94] }[task.value]
    point[0] *= side
    if (!marker) {
      marker = implicit({ title: 'Target', version: '2.0', fieldVersion: 1,
        root: { type: 'sphere', params: { r: 0.025 }, material: { color: [0.94, 0.27, 0.02], emit: 0.55 } } })
      scene.add(marker)
    }
    marker.position.fromArray(point)
    targets[2] = [...point, 1.55]
    reach = createApeReach({ hz: 72, mode: el('correct').checked ? 'feedback' : 'whole',
      side, point, base: structuredClone(doc.physics.anatomy) })
    sim = reach.sim
  }
  let target = Number(el('target').value), velocity = 0, playing = false
  let last = 0, available = 0, dirty = true, steps = 0, statusTick = -1
  function pause(value) {
    playing = !value
    play.textContent = playing ? 'Pause' : 'Play'
    last = 0
    dirty = true
  }
  function tick() {
    if (reach) {
      if (steps < 216) {
        reach.tick()
        steps++
        dirty = true
      }
      if (steps === 216) pause(true)
      return
    }
    const delta = 2 / 72
    velocity += Math.max(-delta, Math.min(delta, Number(speed.value) - velocity))
    apePace(sim.body.gait, velocity)
    sim.step(1 / 72, { speed: velocity })
    steps++
    dirty = true
  }
  function draw() {
    const az = Number(orbit.value) * Math.PI / 180, elv = Number(tilt.value) * Math.PI / 180
    const [x, y, z, d] = targets[target]
    camera.position.set(x + d * Math.sin(az) * Math.cos(elv), y + d * Math.sin(elv), z + d * Math.cos(az) * Math.cos(elv))
    camera.lookAt(x, y, z)
    if (sim) {
      actor.setChannels(crumbleChannels(sim, channels, doc.physics.channels.shapes))
      world.time = steps / 72
    }
    if (!ape) canvas.setAttribute('aria-busy', 'true')
    stage.render(world, camera)
    if (!playing || steps - statusTick >= 6) {
      statusTick = steps
      if (ape) {
        const measured = reach ? Math.round(reach.error() * 1000) + ' mm to target' : velocity.toFixed(2) + ' m/s'
        const loaded = sim.limbs.filter(l => l.contact && l.force[1] > 0.01 * sim.body.trunk.mass * 9.81).length
        state.textContent = (steps / 72).toFixed(2) + ' s   ·   ' + measured + '   ·   ' + loaded + ' loaded limbs'
        if (reach && steps === 216) play.textContent = 'Replay'
      } else state.textContent = 'Static pose   ·   ' + actor.program.count + ' shapes'
    }
    dirty = false
  }
  function frame(now) {
    if (failed) return
    try {
      if (!document.hidden && !stage.pending) {
        if (playing && last) {
          available += Math.min(0.1, (now - last) * 0.001) * (el('slow').checked ? 0.25 : 1)
          while (playing && available >= 1 / 72) { tick(); available -= 1 / 72 }
        }
        last = now
        if (dirty) draw()
        else if (!ape && canvas.hasAttribute('aria-busy')) canvas.removeAttribute('aria-busy')
      }
      requestAnimationFrame(frame)
    } catch (error) { fault(error) }
  }
  for (const input of [orbit, tilt]) input.oninput = () => { dirty = true }
  el('target').onchange = e => { target = Number(e.target.value); dirty = true }
  if (ape) {
    const replay = () => { if (reach && steps === 216) reset() }
    play.onclick = () => { replay(); pause(playing) }
    el('step').onclick = () => { replay(); pause(true); tick() }
    el('reset').onclick = reset
    task.onchange = el('side').onchange = el('correct').onchange = reset
    if (new URLSearchParams(location.search).get('task') === 'reach') {
      task.value = 'middle'
      reset()
    }
    speed.oninput = () => { el('request').textContent = Number(speed.value).toFixed(1) + ' m/s' }
  }
  document.addEventListener('visibilitychange', () => { last = 0 })
  let drag
  canvas.onpointerdown = e => {
    drag = [e.clientX, e.clientY, Number(orbit.value), Number(tilt.value)]
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = e => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return
    orbit.value = ((drag[2] + (drag[0] - e.clientX) * 270 / canvas.clientWidth + 540) % 360) - 180
    tilt.value = drag[3] + (e.clientY - drag[1]) * 120 / canvas.clientHeight
    dirty = true
  }
  canvas.onlostpointercapture = () => { drag = null }
  draw()
  if (failed) return
  el('still').hidden = true
  canvas.hidden = false
  el('controls').disabled = false
  requestAnimationFrame(frame)
  if (!ape) return async function setLayer(id) {
    const next = implicit(await loadField(id))
    scene.remove(actor)
    actor = next
    world.crumble.fieldProgram = actor.program
    scene.add(actor)
    dirty = true
  }
}
