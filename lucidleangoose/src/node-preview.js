import { PerspectiveCamera, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Resolution } from './engine/resolution.js'
import { World } from './engine/world.js'
import { openLucid } from './engine/lucid.js'
import { fieldStage } from './engine/field-gpu.js'
import { donkey } from './worlds/donkey.js'
import { dragon, lureScene } from './worlds/dragon.js'
import { foxRun, gullRun } from './worlds/wharf-life.js'
import { button, div } from './node-ui-controls.js'
import { streetPose } from './worlds/bramble-body.js'
import { createCrumbleC, crumbleChannels, crumbleWalk } from './worlds/crumble-c-body.js'
// Crumble's channels come from his muscle-driven body (crumble-c-body.js).
function crumbleRun() {
  let elapsed = 3,
    time = 0
  const sim = createCrumbleC({ settle: 1 })
  return {
    cue() {
      elapsed = 0
    },
    step(dt) {
      elapsed += dt
      time += dt
      const speed = elapsed < 1.94 ? 0 : crumbleWalk
      const alert = Math.max(0, Math.min(1, (elapsed - 0.26) / 0.65, (1.5 - elapsed) / 0.18))
      sim.step(dt, { speed, alert, look: 0.3 * Math.sin(0.85 * time) })
      this.channels = crumbleChannels(sim)
    },
  }
}
function trot() {
  let time = 0,
    distance = 0,
    elapsed = 3
  return {
    cue() {
      elapsed = 0
    },
    step(dt) {
      elapsed += dt
      time += dt
      const alert = Math.sin(Math.PI * Math.min(1, elapsed / 1.6)) ** 2
      const speed = 3.8 * (1 - alert)
      distance += speed * dt
      this.channels = {
        ...streetPose({ time, distance, speed, alert }),
        earLeft: alert,
        earRight: -alert,
        lookX: -alert,
      }
    },
  }
}
const drivers = { fox: foxRun, gull: gullRun, crumble: crumbleRun, brambleStreet: trot }

// The editor runs in its own context. Keep the orbit stable across literal
// edits and the last complete pose on screen while a wire is disconnected.
export function nodePreview(container, publish, report, onRate, economy = false) {
  const quality = new Resolution(30)
  quality.setLite(economy)
  let gpu,
    starting,
    closed = false,
    loop,
    frames = 0,
    windowStart = 0
  const canvas = document.createElement('canvas')
  container.append(canvas)
  const camera = new PerspectiveCamera(42, 1, 0.01, 1000)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = true
  let world,
    animated = false,
    viewKey,
    dirty = true,
    last = 0,
    doc
  let mode,
    arena,
    arenaView,
    arenaDoc,
    side = -1
  const modes = div('ne-tray ne-modes')
  const body = button('Preview encounter', null, () => switchMode('world'), 'World', 'dragon')
  const solo = button('View isolated anatomy', null, () => switchMode('body'), 'Body', 'body')
  const lure = button('Preview lure', null, () => switchMode('lure'), 'Lure', 'lure')
  const cast = button(
    'Cast lure in preview',
    null,
    () => {
      arena.dragon.mind.viewer.copy(camera.position)
      arena.dragon.mind.launch(new Vector3(3.4 * side, 0, 6.6))
      side *= -1
      dirty = true
    },
    'Cast lure',
    'cast',
  )
  const motion = button('Preview motion', null, () => switchMode('motion'), 'Motion', 'motion')
  const cue = button(
    'Cue movement',
    null,
    () => {
      world.animalMotion.cue()
      dirty = true
    },
    'Rustle',
    'animal-cue',
  )
  const setCueLabel = (text) => {
    if (cue.textContent === text && cue.title === text) return
    cue.firstChild.textContent = text
    cue.title = text
    cue.setAttribute('aria-label', text)
  }
  modes.append(body, motion, solo, lure, cast, cue)
  modes.hidden = true
  container.append(modes)
  function switchMode(active) {
    try {
      show(doc, active)
    } catch (e) {
      report(e)
    }
  }
  function resize() {
    const w = container.clientWidth,
      h = container.clientHeight
    if (!w || !h) return
    const limit = quality.economy ? 65000 : gpu?.software ? 58000 : 130000
    const ratio =
      Math.min(devicePixelRatio, Math.sqrt((gpu?.software ? Math.min(58000, limit) : limit) / (w * h))) *
      (quality.economy ? Math.max(0.78, quality.scale) : quality.scale)
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    camera.aspect = w / h
    camera.fov = world?.dragon
      ? Math.max(42, 54 + Math.min(0.5, 1 - w / h) * 41)
      : 42 + Math.max(0, 1 - w / h) * 37
    camera.updateProjectionMatrix()
    dirty = true
  }
  const observer = new ResizeObserver(resize)
  observer.observe(container)
  resize()
  controls.addEventListener('change', () => (dirty = true))
  function render(now) {
    if (closed) return
    loop = requestAnimationFrame(render)
    if (!world || !container.clientWidth || !gpu || gpu?.busy) return
    controls.update()
    if (!dirty && (!animated || now - last < 1000 / 30)) return
    if (animated && last) {
      const scale = quality.scale,
        lite = quality.economy
      quality.sample((now - last) / 1000)
      if (scale !== quality.scale || lite !== quality.economy) resize()
    }
    const mind = world.dragon?.mind
    mind?.viewer.copy(camera.position)
    world.step(last ? Math.min(0.2, (now - last) / 1000) : 0)
    if (mind) publish(mind.signals)
    if (world.animalMotion && doc.meridianWorld === 'gull')
      setCueLabel(world.animalMotion.label === 'Perched' ? 'Take off' : 'Swoop')
    gpu.render(world, camera, quality.economy)
    if (!windowStart) windowStart = now
    if (!animated) onRate?.(0)
    else if (++frames && now - windowStart > 800) {
      onRate?.((frames * 1000) / (now - windowStart))
      windowStart = now
      frames = 0
    }
    last = now
    dirty = false
  }
  loop = requestAnimationFrame(render)
  function show(scene, which) {
    if (!starting) {
      starting = fieldStage(canvas, report)
        .then((stage) => {
          if (closed) stage.dispose()
          else {
            gpu = stage
            resize()
          }
        })
        .catch(report)
    }
    mode = which
    const inArena = which === 'world'
    const talking = scene.meridianWorld === 'donkey'
    const animal = Object.hasOwn(drivers, scene.meridianWorld)
    const moving = which === 'motion' && animal
    let next, view
    if (inArena && arena) {
      if (scene !== arenaDoc) arena.character.setGraph(scene)
      next = arena
      view = arenaView
    } else {
      next = new World()
      if (moving) next.animalMotion = world?.animalMotion ?? drivers[scene.meridianWorld]()
      try {
        view = inArena
          ? talking
            ? donkey(next, scene)
            : dragon(next, scene)
          : openLucid(next, which === 'lure' ? lureScene(scene) : scene, next.animalMotion)
        next.step(0)
      } catch (e) {
        next.dispose()
        throw e
      }
    }
    if (inArena) {
      arena = next
      arenaView = view
      arenaDoc = scene
    }
    if (world && world !== arena) world.dispose()
    const changed = world !== next
    world = next
    doc = scene
    const key = JSON.stringify([view.camera, view.target])
    if (key !== viewKey) {
      camera.near = view.near
      camera.far = view.far
      camera.position.fromArray(view.camera)
      controls.target.fromArray(view.target)
      controls.minDistance = view.min
      controls.maxDistance = view.max
      controls.maxPolarAngle = inArena ? Math.PI * 0.54 : Math.PI
      controls.update()
      resize()
      viewKey = key
    }
    canvas.setAttribute(
      'aria-label',
      inArena
        ? 'Character preview. Drag to orbit and scroll to approach.'
        : 'Live field preview. Drag to orbit and scroll to zoom.',
    )
    modes.hidden = scene.meridianWorld !== 'dragon' && !animal
    body.hidden = lure.hidden = animal
    motion.hidden = !animal
    motion.setAttribute('aria-pressed', String(moving))
    cue.hidden = !moving
    if (moving)
      setCueLabel(
        { fox: 'Rustle', gull: 'Swoop', crumble: 'Stomp', brambleStreet: 'Startle' }[
          scene.meridianWorld
        ],
      )
    cast.hidden = !inArena || talking
    solo.setAttribute('aria-pressed', String(which === 'body'))
    body.setAttribute('aria-pressed', String(inArena))
    lure.setAttribute('aria-pressed', String(which === 'lure'))
    animated = inArena || world.objects.get('sdf').lucidAnimated
    if (changed) last = 0
    if (!inArena) publish(null)
    dirty = true
  }
  return {
    update(scene) {
      show(
        scene,
        mode ??
          (scene.meridianWorld === 'dragon' || scene.meridianWorld === 'donkey'
            ? 'world'
            : Object.hasOwn(drivers, scene.meridianWorld)
              ? 'motion'
              : 'body'),
      )
    },
    dispose() {
      observer.disconnect()
      closed = true
      cancelAnimationFrame(loop)
      controls.dispose()
      world?.dispose()
      if (arena !== world) arena?.dispose()
      gpu?.dispose()
      modes.remove()
      canvas.remove()
      publish(null)
    },
  }
}
