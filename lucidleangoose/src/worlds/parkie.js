// Parkie units in a world (docs/parkie-20261215.md): ageing civic robots that
// the city runs, one SDF scene (public/characters/parkie.json, scripts/fields/parkie.mjs)
// with per-unit parameters (unit number, wear, dents, tool). Each unit is a live
// field posed every frame from its skeleton (parkie-pose.js) and driven by its
// mind (parkie-mind.js), drawn as a field fleet of one (field-fleet.js: env 5,
// hard surfaces under the world's sun, the 'rust' finish; the instance's
// lights[1] is its wear). The instances share no pose, so each unit has its own
// program and draw (a fleet of one); a unit far away (under FAR_PIXELS on
// screen) and every unit under WebGL2 (no field renderer there) is a mesh baked
// once from the same scene at rest: the far stand-in.
// Tap a unit: a short line in a bubble over it for 3.5 s (nothing shows unless tapped).
// Agents: list_characters and steer_character (agent-control.js registers world.parkies).
import { Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3 } from 'three'
import parkie from '../../public/characters/parkie.json' with { type: 'json' }
import { compileField } from '../engine/field-program.js'
import { fleetObject } from '../engine/field-fleet.js'
import { bakeVehicle, fleetLight, screenPixels, selectParts } from '../engine/vehicle-sdf.js'
import { lampLevel } from '../engine/vehicles.js'
import { attachAgentControls } from '../engine/agent-control.js'
import { parkiePose } from './parkie-pose.js'
import { createParkieMind } from './parkie-mind.js'
import { parkieAnatomy } from './parkie-anatomy.js'
import { registerAnatomy } from '../engine/characters/anatomy-xray.js'
import { rateMemo } from '../engine/characters/anatomy-rig.js'

/** Screen heights (pixels): live in full at NEAR_PIXELS or more, live without the small parts down to FAR_PIXELS. */
export const NEAR_PIXELS = 90
export const FAR_PIXELS = 16
/** Metres beyond which a unit is not drawn at all. */
export const HIDE_DISTANCE = 420
const HEIGHT = 2.05
const DIGITS = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg']

/** The scene for one unit: { number 0..99, wear -0.5..0.6, dents 0..1.6, tool 0 paddle | 1 baton }. */
export function unitDocument(unit = {}, doc = parkie) {
  const out = structuredClone(doc)
  const p = out.params
  if (unit.wear != null) p.wear.value = unit.wear
  if (unit.dents != null) p.dents.value = unit.dents
  if (unit.tool != null) p.tool.value = unit.tool
  if (unit.number != null) {
    const s = String(Math.max(0, Math.min(99, unit.number | 0))).padStart(2, '0')
    for (const k of [1, 2]) for (const seg of 'abcdefg') p['u' + k + seg].value = DIGITS[+s[k - 1]].includes(seg) ? 1 : 0
  }
  out.title = 'Parkie ' + String(unit.number ?? 17).padStart(2, '0')
  return out
}

let bubble = null
function showBubble(text) {
  if (!globalThis.document) return null
  bubble ??= Object.assign(document.createElement('div'), { className: 'parkie-bubble' })
  Object.assign(bubble.style, {
    position: 'fixed',
    zIndex: 20,
    pointerEvents: 'none',
    maxWidth: '14em',
    padding: '0.35em 0.6em',
    borderRadius: '0.7em',
    background: 'rgba(250,246,230,0.94)',
    color: '#222',
    font: '600 0.85rem/1.25 system-ui, sans-serif',
    boxShadow: '0 1px 4px rgba(0,0,0,0.35)',
    transform: 'translate(-50%, -100%)',
  })
  bubble.textContent = text
  if (!bubble.isConnected) document.body.append(bubble)
  return bubble
}

/**
 * Add Parkie units. ctx: { root (a Group in the world's metres), groundY(x, z), sunUp(), and optionally
 * matrixAt(x, z, yaw, out) -> out (the unit's matrix in root's frame, for a curved ground such as Titan's) }.
 * units: [{ id, number, wear, dents, tool, job, home: { x, z, yaw }, beat }].
 * Returns { units, update(camera, senses(unit) -> senses), dispose }; also sets world.parkies.
 */
export function addParkies(world, ctx, units) {
  const root = new Group()
  root.name = 'Parkies'
  ctx.root.add(root)
  const live = units.map((u, i) => {
    const doc = unitDocument(u)
    const near = compileField(doc)
    const mid = compileField(selectParts(doc, (p) => p !== 'Details'))
    const nearObject = fleetObject(near, 1, doc.title + ' · SDF near')
    const midObject = fleetObject(mid, 1, doc.title + ' · SDF mid')
    for (const o of [nearObject, midObject]) {
      o.fieldFleet.lights[1] = doc.params.wear.value
      root.add(o)
    }
    // the far stand-in (and the WebGL2 fallback): the mid scene at rest, baked once
    const geometry = bakeVehicle(mid, 40, 0.3)
    const far = geometry ? new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })) : null
    if (far) {
      far.name = doc.title + ' · baked far'
      far.matrixAutoUpdate = false
      far.visible = false
      root.add(far)
    }
    const mind = createParkieMind({ home: u.home, beat: u.beat, seed: 101 + 17 * i + (u.number ?? 0), job: u.job ?? 'rank', temper: u.temper ?? 'cranky' })
    const variant = { doc, near, mid, far: far?.geometry ?? null }
    // the unit's own frame (its matrix in root), for the anatomy panel's inner parts and overlay
    const frame = new Group()
    frame.name = doc.title + ' · frame'
    frame.matrixAutoUpdate = false
    root.add(frame)
    // a long press on any level of the unit names it and offers its anatomy (engine/field-pick.js pickOwner)
    for (const o of [nearObject, midObject, far]) if (o) o.userData.pickOwner = frame
    return {
      ...u,
      id: u.id ?? 'parkie-' + String(u.number ?? i).padStart(2, '0'),
      doc,
      near,
      mid,
      nearObject,
      midObject,
      far,
      mind,
      channels: doc.channels,
      pixels: 0,
      frame,
      time: 0,
      skinHidden: false,
      body: 'earth',
      variants: new Map([['earth', variant]]),
    }
  })
  const P = new Vector3(),
    Q = new Quaternion(),
    up = new Vector3(0, 1, 0),
    one = new Vector3(1, 1, 1),
    M = new Matrix4(),
    head = new Vector3()
  let lastCamera = null,
    said = null
  function update(camera, sensesOf = () => ({}), dt = 0) {
    lastCamera = camera
    root.updateWorldMatrix(true, false)
    const sunUp = ctx.sunUp?.() ?? 1
    const light = fleetLight(world, sunUp)
    // its lamp: the beacon emitter's radiance this frame (emissive.js, world.emitters from the mesh pass)
    const lens = world.emitters?.beacon ?? lampLevel(sunUp).lens
    const eye = camera ? new Vector3().copy(camera.position).applyMatrix4(new Matrix4().copy(root.matrixWorld).invert()) : null
    for (const u of live) {
      // the unit's own clock (the anatomy panel can pause it, step it or slow it)
      const step = u.anatomy.clock.scale(dt)
      u.time += step
      u.mind.step(step, sensesOf(u))
      const s = u.mind.state
      u.poseIn = u.mind.pose(u.time)
      const pose = parkiePose(u.poseIn)
      if (ctx.matrixAt) ctx.matrixAt(s.x, s.z, s.yaw, M).decompose(P, Q, head)
      else {
        P.set(s.x, ctx.groundY(s.x, s.z), s.z)
        Q.setFromAxisAngle(up, s.yaw)
        M.compose(P, Q, one)
      }
      const d = eye ? eye.distanceTo(P) : 0
      u.pixels = screenPixels(HEIGHT, d, camera?.fov, globalThis.innerHeight || 900)
      const level = u.pixels >= NEAR_PIXELS ? 'near' : u.pixels >= FAR_PIXELS ? 'mid' : 'far'
      const show = d < HIDE_DISTANCE
      for (const [name, object, program] of [['near', u.nearObject, u.near], ['mid', u.midObject, u.mid]]) {
        const on = show && level === name && !u.skinHidden
        object.fieldFleet.count = on ? 1 : 0
        if (!on) continue
        program.update({ ...u.channels, ...pose })
        object.fieldFleet.matrices[0].multiplyMatrices(root.matrixWorld, M)
        object.fieldFleet.lights[0] = lens
        object.fieldFleet.light = light
      }
      if (u.far) {
        u.far.visible = show && level === 'far' && !u.skinHidden
        if (u.far.visible) u.far.matrix.copy(M)
      }
      u.world = P.clone()
      u.matrix = (u.matrix ?? new Matrix4()).copy(M)
      u.anatomy.frame()
    }
    if (said && lastCamera) placeBubble()
    world.revision++
  }
  // tap: the nearest unit whose head is within 48 px of the tap says a line
  function placeBubble() {
    if (!said || performance.now() > said.until) {
      if (bubble) bubble.style.display = 'none'
      said = null
      return
    }
    const u = said.unit
    head.set(0, HEIGHT + 0.25, 0).applyMatrix4(u.matrix).applyMatrix4(root.matrixWorld).project(lastCamera)
    if (head.z > 1) return void (bubble.style.display = 'none')
    bubble.style.display = 'block'
    bubble.style.left = ((head.x + 1) / 2) * innerWidth + 'px'
    bubble.style.top = ((1 - head.y) / 2) * innerHeight + 'px'
  }
  function say(u, text) {
    showBubble(text)
    said = { unit: u, until: performance.now() + 3500 }
    if (lastCamera && u.matrix) placeBubble()
  }
  let down = null
  const onDown = (e) => (down = e.target?.tagName === 'CANVAS' ? [e.clientX, e.clientY, e.timeStamp] : null)
  const onUp = (e) => {
    if (!down || !lastCamera || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return
    // a long press is the navigation card's (navigation.js hold), not a tap. The events' own times: a busy frame
    // between the two handlers must not turn a tap into a long press.
    if (e.timeStamp - down[2] > 450) return
    let best = null,
      bestD = 48
    for (const u of live) {
      if (!u.world) continue
      for (const h of [0.6, 1.4, 2]) {
        head.set(0, h, 0).applyMatrix4(u.matrix).applyMatrix4(root.matrixWorld).project(lastCamera)
        if (head.z > 1) continue
        const dx = ((head.x + 1) / 2) * innerWidth - e.clientX,
          dy = ((1 - head.y) / 2) * innerHeight - e.clientY
        const dd = Math.hypot(dx, dy)
        if (dd < bestD) {
          bestD = dd
          best = u
        }
      }
    }
    if (!best) return
    // a world may answer the tap with a card (the gateway, gateway-ui.js); else the unit says a line
    if (world.parkies.onTap?.(best, e.clientX, e.clientY)) return
    say(best, best.mind.say())
  }
  // A short two-tone beep (the gateway's crossing): quiet square tones, only once the page may play sound.
  let audio = null
  function beep(dir = 'up') {
    try {
      audio ??= new AudioContext()
      if (audio.state !== 'running') audio.resume?.()
      const t0 = audio.currentTime + 0.02
      const [a, b] = dir === 'down' ? [880, 440] : [440, 880]
      for (const [f, t] of [[a, t0], [b, t0 + 0.12]]) {
        const o = audio.createOscillator()
        const g = audio.createGain()
        o.type = 'square'
        o.frequency.value = f
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(0.05, t + 0.01)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1)
        o.connect(g).connect(audio.destination)
        o.start(t)
        o.stop(t + 0.11)
      }
    } catch {
      /* no audio here (Node, or no AudioContext) */
    }
  }
  if (globalThis.addEventListener) {
    addEventListener('pointerdown', onDown)
    addEventListener('pointerup', onUp)
  }
  // The anatomy panel (docs/anatomy-panel-20261215.md): skeleton, joints with limits, actuators, the limp; its clock.
  for (const u of live)
    u.anatomy = registerAnatomy(world, {
      id: u.id,
      name: u.doc.title,
      height: HEIGHT,
      object: u.frame,
      read: () => parkieAnatomy(u.poseIn ?? u.mind.pose(u.time), { id: u.id, name: u.doc.title, time: u.time, memo: (u.memo ??= rateMemo()), action: u.mind.state.action }),
      skins: () => [u.near, u.mid],
      hideSkin: (on) => (u.skinHidden = on),
      place() {
        if (!u.matrix) return
        u.frame.matrix.copy(u.matrix)
        u.frame.matrixWorldNeedsUpdate = true
      },
      soft: null,
    })
  /** Drivers for agent-control.js: steer_character and list_characters. */
  for (const u of live)
    u.driver = {
      cueName: 'whack',
      additionalCues: ['wave', 'block', 'grumble'],
      cue: (name) => u.mind.steer({ cue: name }, 3),
      say: (text) => {
        u.mind.steer({ say: text }, 2)
        say(u, text)
      },
      emotion: (name) => u.mind.steer({ emotion: name }, 4),
      gesture: (name) => u.mind.steer({ cue: name === 'shake' ? 'grumble' : name === 'nod' ? 'wave' : name === 'bounce' ? 'whack' : null }, 2),
      look: (x, y) => u.mind.steer({ look: [x, y] }, 0.6),
      move: (x, z) => u.mind.steer({ move: [x, z] }, 0.6),
      release: () => (u.mind.state.steer = null),
      sense: () => ({
        state: u.mind.state.steer ? 'Steered' : u.mind.state.action,
        position: u.world ? u.world.toArray() : [u.mind.state.x, 0, u.mind.state.z],
        yaw: u.mind.state.yaw,
        speed: u.mind.state.speed,
        unit: u.number,
        job: u.job ?? 'rank',
        lamp: u.mind.state.flicker < 1 ? 'flickering' : 'steady',
        body: u.body,
        temper: u.mind.state.temper,
      }),
    }
  function dispose() {
    globalThis.removeEventListener?.('pointerup', onUp)
    globalThis.removeEventListener?.('pointerdown', onDown)
    audio?.close?.()
    bubble?.remove()
    bubble = null
    for (const u of live) {
      u.anatomy.dispose()
      u.far?.geometry.dispose()
      for (const v of u.variants.values()) if (v.far !== u.far?.geometry) v.far?.dispose()
    }
    root.removeFromParent()
  }
  /**
   * The body the unit is seen on (Earth or Earth -1, crs.js BODIES): a unit with `bodies[body]`
   * ({ wear, dents, tool, number, temper }) takes those parameters there, from the same scene, and
   * its mind that temper (parkie-mind.js); elsewhere its own. Each variant is compiled and baked
   * once and kept, so going back and forth costs nothing after the first time.
   */
  function setBody(body) {
    for (const u of live) {
      const key = u.bodies?.[body] ? body : 'earth'
      if (u.body === key) continue
      let v = u.variants.get(key)
      if (!v) {
        const doc = unitDocument({ number: u.number, wear: u.wear, dents: u.dents, tool: u.tool, ...u.bodies[key] }, sceneDoc)
        const mid = compileField(selectParts(doc, (p) => p !== 'Details'))
        v = { doc, near: compileField(doc), mid, far: bakeVehicle(mid, 40, 0.3) }
        u.variants.set(key, v)
      }
      u.body = key
      u.doc = v.doc
      u.channels = v.doc.channels
      u.near = u.nearObject.program = v.near
      u.mid = u.midObject.program = v.mid
      for (const o of [u.nearObject, u.midObject]) o.fieldFleet.lights[1] = v.doc.params.wear.value
      if (u.far && v.far) u.far.geometry = v.far
      u.mind.setTemper((key === 'earth' ? u.temper : u.bodies[key].temper) ?? 'cranky')
    }
    world.revision++
  }
  /** A new scene (the Node editor's Apply): every unit gets it with its own parameters, live and baked. */
  function setDocument(next) {
    sceneDoc = structuredClone(next)
    const body = live[0]?.body ?? 'earth'
    for (const u of live) {
      // Every variant is made again from the new scene (other bodies when next needed).
      for (const v of u.variants.values()) if (v.far !== u.far?.geometry) v.far?.dispose()
      u.variants.clear()
      u.body = 'earth'
      u.doc = unitDocument(u, sceneDoc)
      u.channels = u.doc.channels
      u.near = u.nearObject.program = compileField(u.doc)
      u.mid = u.midObject.program = compileField(selectParts(u.doc, (p) => p !== 'Details'))
      const g = bakeVehicle(u.mid, 40, 0.3)
      if (u.far && g) {
        u.far.geometry.dispose()
        u.far.geometry = g
      }
      u.variants.set('earth', { doc: u.doc, near: u.near, mid: u.mid, far: u.far?.geometry ?? null })
      u.mind.setTemper(u.temper ?? 'cranky')
    }
    if (body !== 'earth') setBody(body)
    world.revision++
  }
  let sceneDoc = structuredClone(parkie)
  world.cleanup?.(dispose)
  world.parkies = {
    units: live,
    update,
    dispose,
    say,
    beep,
    /** (unit, x, y) -> true when the tap opened something (the gateway card); set by the page. */
    onTap: null,
    setDocument,
    setBody,
    get document() {
      return sceneDoc
    },
  }
  // ?edit=parkie: the Node editor edits the Parkie scene; Apply recompiles it for every unit.
  if (new URLSearchParams((globalThis.location?.hash ?? '').split('?')[1] ?? '').get('edit') === 'parkie')
    world.character = {
      editKey: 'parkie',
      getGraph: () => structuredClone(sceneDoc),
      setGraph: (doc) => setDocument(doc),
      get anatomy() {
        return { program: live[0].near, lucidDocument: sceneDoc, name: 'Parkie' }
      },
    }
  // Units made after the world was built (Titan's dock, once its blocks stream in): register them now.
  if (ctx.late) {
    if (world.controls) for (const u of live) world.controls.register(u.id, u.driver)
    else world.controls = attachAgentControls(world)
  }
  return world.parkies
}
