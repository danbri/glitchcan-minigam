// Bundle on demand for the static Pages study. Shares the app's SDF renderer
// and anatomy solver. No second shader or motion format in the study.
// node_modules/.bin/esbuild scripts/figure-room.mjs --bundle --minify --supported:template-literal=false --format=esm --outfile=docs/studies/05-figures/room.js
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { fieldStage } from '../src/engine/field-gpu.js'
import { implicit } from '../src/engine/implicit.js'
import { createCrumbleC, crumbleChannels } from '../src/worlds/crumble-c-body.js'
import { createApeReach } from '../src/worlds/crumb-ape-reach.js'
import { createApeHold, highPosture } from '../src/worlds/crumb-ape-hold.js'
import { apePace } from '../src/worlds/crumb-ape-body.js'
import { createArmLift } from '../src/engine/characters/arm-lift.js'
import { minJerk } from '../src/engine/characters/whole-body.js'
import { forcePlate } from './force-plate.mjs'

const el = id => document.getElementById(id)
const canvas = el('display')
const state = el('status')

// The measured grip is at the centre of the handle, 160 mm above the
// centre of this 160 mm tall calibration weight. Dimensions in metres.
function testWeight() {
  const enamel = { color: [0.98, 0.29, 0.028] }, boot = { color: [0.029, 0.043, 0.06] }
  const metal = { color: [0.56, 0.62, 0.67] }
  const box = (x, y, a, b, c, round, material) => ({
    type: 'box', params: { size: [a, b, c], round }, transform: { translate: [x, y, 0] }, material,
  })
  const parts = [box(0, 0, 0.114, 0.076, 0.073, 0.016, enamel),
    box(0, -0.067, 0.115, 0.013, 0.074, 0.009, boot), box(0, 0.16, 0.086, 0.012, 0.013, 0.009, metal),
    box(0, 0.16, 0.056, 0.016, 0.016, 0.009, boot)]
  for (const side of [-1, 1]) {
    parts.push(box(side * 0.075, 0.117, 0.011, 0.055, 0.011, 0.007, metal),
      box(side * 0.075, 0.012, 0.016, 0.069, 0.076, 0.006, boot))
  }
  return implicit({ title: 'Test weight', version: '2.0', fieldVersion: 1, root: { type: 'union', children: parts } })
}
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

// A pose from the contact bench can use the same field and calibration
// weight without a second copy of the solver or a movie of the body.
export async function openPlate(canvas, onError) {
  return forcePlate(canvas, implicit(await loadField('ape')), testWeight(), onError)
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
    [[-0.11, 0.92, 0, 4.68], [-0.81, 1.64, 0.15, 0.92], [0.4, 0.13, 0.04, 1.14], [0.245, 0.493, 0.191, 0.66],
      [-0.325, 1.39, -0.031, 1.35]]
  const orbit = el('orbit'), tilt = el('tilt'), speed = el('speed'), play = el('play')
  const channels = {}
  let reach, marker, weight, duration
  const task = el('task')
  function reset() {
    pause(true)
    canvas.setAttribute('aria-busy', 'true')
    velocity = steps = available = 0
    statusTick = -1
    const isReach = task.value !== 'walk'
    const holding = task.value === 'hold'
    duration = holding ? 7 * 72 : 3 * 72
    el('load').hidden = !holding
    el('reachNote').hidden = holding
    el('correctAim').hidden = holding
    el('pace').hidden = isReach
    el('aim').hidden = !isReach
    if (marker) marker.visible = isReach && !holding
    if (weight) weight.visible = holding
    if (!isReach) {
      reach = null
      sim = anatomy()
      targets[2] = [0.36, 0.19, 0.43, 1.55]
      return
    }
    const side = Number(el('side').value)
    if (holding) {
      const distance = el('distance').value
      const compare = distance === 'high' && Number(el('mass').value) === 35.5 && el('expect').checked
      el('postureControl').hidden = !compare
      const point = distance === 'high' ? [0.27 * side, 0.8, 0.88] : [0.36 * side, 0.6, Number(distance)]
      reach = createApeHold({ hz: 72, point, side, mass: Number(el('mass').value),
        posture: compare && el('adjust').checked ? highPosture : null,
        base: structuredClone(doc.physics.anatomy), gain: el('expect').checked ? 1 : 0 })
      sim = reach.sim
      if (!weight) {
        weight = testWeight()
        scene.add(weight)
      }
      targets[2] = [point[0], point[1] * 0.62, point[2], 1.1 + point[1]]
      return
    }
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
  const lift = el('lift'), armPlay = el('armPlay'), palm = new Vector3()
  let rig, lowFlexion, palmBounds, phase = 1, direction = -1, travel = 1, armPaused = false
  function bindArm(field) {
    rig = createArmLift(field.armLift)
    lowFlexion = field.armLift.angles.flexion
    palmBounds = actor.program.groups.find(g => g.shapes[0].layerId === '/Salute_PalmR').bounds
  }
  function armLabel() {
    armPlay.textContent = playing ? 'Pause' : armPaused ? 'Resume' : direction < 0 ? 'Lower arm' : 'Raise arm'
  }
  function poseArm() {
    actor.setChannels(rig.pose(travel))
    palmBounds.getCenter(palm)
    const centre = targets[1]
    centre[0] = palm.x
    centre[1] = palm.y
    centre[2] = palm.z
    const { elbow, shoulder } = rig.outputs
    const elevation = Math.acos((shoulder.y - elbow.y) / shoulder.distanceTo(elbow)) * 180 / Math.PI
    const flexion = lowFlexion + (rig.flexion - lowFlexion) * travel
    const readout = 'Lift ' + elevation.toFixed(1) + '° · Elbow ' + flexion.toFixed(1) + '°'
    el('armReadout').textContent = readout
    lift.setAttribute('aria-valuetext', readout)
  }
  function pause(value) {
    playing = !value
    play.textContent = playing ? 'Pause' : 'Play'
    last = 0
    dirty = true
  }
  function tick() {
    if (!ape) {
      phase = Math.max(0, Math.min(1, phase + direction / 144))
      travel = minJerk(phase)
      lift.value = String(Math.round(1000 * travel))
      steps++
      dirty = true
      if (phase < 1e-8 || phase > 1 - 1e-8) {
        playing = false
        direction *= -1
        armLabel()
      }
      return
    }
    if (reach) {
      if (steps < duration) {
        reach.tick()
        steps++
        dirty = true
      }
      if (steps === duration) pause(true)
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
    if (rig) poseArm()
    const az = Number(orbit.value) * Math.PI / 180, elv = Number(tilt.value) * Math.PI / 180
    const [x, y, z, d] = targets[target]
    camera.position.set(x + d * Math.sin(az) * Math.cos(elv), y + d * Math.sin(elv), z + d * Math.cos(az) * Math.cos(elv))
    camera.lookAt(x, y, z)
    if (sim) {
      actor.setChannels(crumbleChannels(sim, channels, doc.physics.channels.shapes))
      if (reach?.parcel) weight.position.fromArray(reach.parcel.position)
      world.time = steps / 72
    }
    if (!canvas.hasAttribute('aria-busy')) canvas.setAttribute('aria-busy', 'true')
    stage.render(world, camera)
    if (!playing || steps - statusTick >= 6) {
      statusTick = steps
      if (ape) {
        const measured = reach ? Math.round(reach.error() * 1000) + ' mm to target' : velocity.toFixed(2) + ' m/s'
        const loaded = sim.limbs.filter(l => l.contact && l.force[1] > 0.01 * sim.body.trunk.mass * 9.81).length
        state.textContent = (steps / 72).toFixed(2) + ' s   ·   ' + measured + '   ·   ' + loaded + ' loaded limbs'
        if (reach?.parcel) {
          const p = reach.parcel
          state.textContent = (steps / 72).toFixed(2) + ' s   ·   ' + p.state + '   ·   ' +
            Math.round(p.forceN) + ' N grip   ·   ' + loaded + ' supports   ·   ' + measured
        }
        if (reach && steps === duration) play.textContent = 'Replay'
      } else state.textContent = 'Guided motion   ·   ' + actor.program.count + ' shapes'
    }
    dirty = false
  }
  function frame(now) {
    if (failed) return
    try {
      if (!document.hidden && !stage.pending) {
        if (playing && last) {
          available += Math.min(0.1, (now - last) * 0.001) * (el(ape ? 'slow' : 'armSlow').checked ? 0.25 : 1)
          while (playing && available >= 1 / 72) { tick(); available -= 1 / 72 }
        }
        last = now
        if (dirty) draw()
        else if (!playing && canvas.hasAttribute('aria-busy')) canvas.removeAttribute('aria-busy')
      }
      requestAnimationFrame(frame)
    } catch (error) { fault(error) }
  }
  for (const input of [orbit, tilt]) input.oninput = () => { dirty = true }
  el('target').onchange = e => {
    target = Number(e.target.value)
    canvas.setAttribute('aria-busy', 'true')
    dirty = true
  }
  if (ape) {
    const replay = () => { if (reach && steps === duration) reset() }
    play.onclick = () => { replay(); pause(playing) }
    el('step').onclick = () => { replay(); pause(true); tick() }
    el('reset').onclick = reset
    task.onchange = el('side').onchange = el('correct').onchange = reset
    el('mass').onchange = el('distance').onchange = el('expect').onchange = reset
    el('adjust').onchange = () => {
      const at = steps
      reset()
      while (steps < at) tick()
    }
    el('loaded').onclick = () => {
      reset()
      while (steps < 5.5 * 72) tick()
    }
    const params = new URLSearchParams(location.search)
    const requestedTask = params.get('task')
    if (requestedTask === 'hold' && params.get('posture') === 'high') {
      el('distance').value = 'high'
      el('adjust').checked = true
      orbit.value = '59'
    }
    if (requestedTask === 'reach' || requestedTask === 'hold') {
      task.value = requestedTask === 'hold' ? 'hold' : 'middle'
      reset()
    }
    speed.oninput = () => { el('request').textContent = Number(speed.value).toFixed(1) + ' m/s' }
  } else {
    bindArm(doc)
    armPlay.onclick = () => {
      playing = !playing
      armPaused = !playing
      available = last = 0
      armLabel()
    }
    lift.oninput = () => {
      playing = armPaused = false
      travel = Number(lift.value) / 1000
      // The slider is linear in pose. Invert the timing curve only on
      // manual input so playback resumes without a jump.
      let lo = 0, hi = 1
      for (let i = 0; i < 20; i++) {
        const mid = (lo + hi) / 2
        if (minJerk(mid) < travel) lo = mid
        else hi = mid
      }
      phase = (lo + hi) / 2
      direction = travel >= 0.5 ? -1 : 1
      armLabel()
      dirty = true
    }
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
    if (playing) {
      playing = false
      armPaused = true
      armLabel()
    }
    const nextDoc = await loadField(id)
    const next = implicit(nextDoc)
    scene.remove(actor)
    actor = next
    world.crumble.fieldProgram = actor.program
    scene.add(actor)
    bindArm(nextDoc)
    statusTick = -1
    canvas.setAttribute('aria-busy', 'true')
    dirty = true
  }
}
