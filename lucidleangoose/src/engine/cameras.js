// Cameras as objects in the world, each with an owner: the person, an agent
// (by its tool session), a character, a story or a fixed installation.
// Several can be active at once; the person's view is one of them.
// Design and owner direction: docs/cameras-20261214.md. Tools that use this:
// src/engine/webmcp-world.js. Markers and insets on the page: src/camera-view.js.
//
// The registry holds poses in world units (the scene frame of the open world).
// The tools convert them to a named CRS (crs.js) when they report them.
import {
  BufferGeometry,
  Float32BufferAttribute,
  PerspectiveCamera,
  Vector3,
} from 'three'

export const PURPOSES = Object.freeze(['view', 'look', 'record', 'inset'])
export const OWNER_KINDS = Object.freeze(['person', 'agent', 'character', 'story', 'installation'])
/** Purposes a tool caller may give a camera it creates. `view` is the screen (the person's); `record` is not built. */
export const CREATABLE = Object.freeze(['look', 'inset'])
/** Rights a person can grant a caller. move_view: move the person's camera and open worlds on their screen. */
export const RIGHTS = Object.freeze(['move_view'])

// The caller is named by the page, never by the caller (as foafos tool-grants.mjs).
export const PERSON = Object.freeze({ kind: 'person', id: 'person', label: 'you' })
export const BROWSER_AGENT = Object.freeze({ kind: 'agent', id: 'browser-agent', label: 'Browser agent' })
const ID = /^[A-Za-z0-9_.:-]{1,64}$/
export function agentCaller(id, label = id) {
  if (!ID.test(String(id))) throw new Error('An agent id is 1 to 64 letters, digits, _ . : or -')
  return Object.freeze({ kind: 'agent', id: String(id), label: String(label).slice(0, 64) })
}

export const LIMITS = Object.freeze({ perOwner: 4, total: 16 })

/**
 * The character a person's camera follows now, or null: Squibb (patrol),
 * the whale, Crumble or Bramble, the rivals, or the wildlife subject.
 * #moglob?view=aerial keeps Crumble walking with a free camera.
 */
export function personFollows(player) {
  const w = player?.world
  if (!w || player.followHeld) return null
  if (w.patrol?.riding) return 'squibb'
  if (w.whaleRun) return 'whale'
  const tracker = player.trackingCamera
  if (!tracker) return null
  if (w.moglob && !['street', 'bramble'].includes(w.moglob.options?.view)) return null
  if (w.crumble?.camera === tracker) return tracker.companion ? 'bramble' : 'crumble'
  return w.sparring ? 'rivals' : 'wildlife'
}

/**
 * A scene's camera with a few named views (a low camera, a follow camera on a character, free), driven through
 * the person's camera and orbit target as the other follow cameras are, but the person keeps the camera:
 *
 * - A chosen view frames its subject (a short glide, then it keeps framing) only until the person moves the
 *   camera (any gesture, key, fly or an agent's move of the person's view: `controls.personMoves` changes;
 *   navigation.js commit, webmcp-world.js glide). From then on it never sets the pose again: a follow view moves the eye and the
 *   target with its subject (the person's orbit, range, pan and twist stay as they made them); the low view and
 *   free leave the camera alone. Choosing a view again frames again.
 * - Positions are in the scene's own frame (placed.js frameCamera turns them into the page's).
 *
 * views: { id: { name, frame(subject, rig) -> { eye: [x, y, z], target: [x, y, z] } | null, follows: bool } }
 * locate(subject) -> [x, y, z] | null: the followed thing (a character id) now
 * time() -> seconds: the scene's clock (a paused scene does not glide)
 */
export function followRig({ views, locate, time = () => 0, start = 'free', glide = 2.5 }) {
  let view = start,
    subject = null,
    seen = null,
    held = false,
    last = null,
    lastAt = null,
    jump = true
  const rig = {
    get view() {
      return view
    },
    get subject() {
      return subject
    },
    /** True once the person moved the camera since the view was chosen. */
    get held() {
      return held
    },
    /** The views: [{ id, name }] (the camera registry lists them; cameras.js characterCameras). */
    views: () => Object.entries(views).map(([id, v]) => ({ id, name: v.name })),
    /** Choose a view (and its subject); jump: no glide (a new world, a reset). */
    set(next, who = null, { jump: now = false } = {}) {
      if (!views[next]) throw new Error('Unknown view ' + next + '. Views: ' + Object.keys(views).join(', '))
      view = next
      subject = who
      seen = null
      held = false
      lastAt = null
      jump = now
      return rig
    },
    follow(camera, controls) {
      const t = time()
      const dt = last == null ? 0 : Math.max(0, Math.min(0.5, t - last))
      last = t
      const count = controls.personMoves ?? 0
      seen ??= count
      if (count !== seen) held = true
      const v = views[view]
      if (!v || view === 'free') return
      const at = subject != null || v.follows ? locate(subject) : null
      if (!held) {
        const want = v.frame(subject, rig)
        if (want) {
          const k = jump ? 1 : 1 - Math.exp(-dt * glide)
          jump = false
          camera.position.x += (want.eye[0] - camera.position.x) * k
          camera.position.y += (want.eye[1] - camera.position.y) * k
          camera.position.z += (want.eye[2] - camera.position.z) * k
          controls.target.x += (want.target[0] - controls.target.x) * k
          controls.target.y += (want.target[1] - controls.target.y) * k
          controls.target.z += (want.target[2] - controls.target.z) * k
        }
      } else if (v.follows && at && lastAt) {
        // the person's framing, carried along with the subject
        for (let i = 0; i < 3; i++) {
          const d = at[i] - lastAt[i]
          camera.position.setComponent(i, camera.position.getComponent(i) + d)
          controls.target.setComponent(i, controls.target.getComponent(i) + d)
        }
      }
      lastAt = at ? at.slice() : null
    },
  }
  return rig
}

// The follow cameras of a world's characters, whether they drive the screen now.
function characterCameras(player) {
  const w = player?.world
  if (!w) return []
  const now = personFollows(player)
  const out = []
  const add = (character, name) =>
    out.push({ id: 'follow:' + character, name, character, active: now === character })
  if (w.patrol) add('squibb', 'Squibb patrol camera')
  if (w.whaleRun) add('whale', 'Whale run camera')
  if (w.crumble?.camera) {
    add('crumble', 'Crumble street camera')
    add('bramble', 'Bramble camera (beside Crumble)')
  }
  // the encounter's views (sparring.js followRig): low, Crumble, a fox, free; active: the one chosen now
  const rig = w.sparring?.camera?.rig
  if (rig && w.sparring.roster === 'crumble')
    for (const v of rig.views()) out.push({ id: 'follow:fight-' + v.id, name: 'Fox fight: ' + v.name, character: 'fight-' + v.id, active: player.trackingCamera === w.sparring.camera && !player.followHeld && rig.view === v.id })
  else if (w.sparring?.camera) add('rivals', 'Sparring camera')
  if (w.wildlife?.camera) add('wildlife', (w.wildlife.subject?.species ?? 'Wildlife') + ' camera')
  // a placed scene's views (the rooftop stand: wide, chase, low, crumble, free; worlds/rooftop-stand.js)
  const sceneRig = w.sceneCamera?.rig
  if (sceneRig) for (const v of sceneRig.views()) out.push({ id: 'follow:scene-' + v.id, name: 'Scene: ' + v.name, character: 'scene-' + v.id, active: player.trackingCamera === w.sceneCamera && !player.followHeld && sceneRig.view === v.id })
  return out
}

/**
 * The camera registry of a page.
 *   player()        the Player (camera, controls, world, xr)
 *   unitsPerMetre() world units in a metre (0.1 in Docklands and Moglob, 1 elsewhere)
 *   locate(id)      a character's position, world units [x, y, z], or null
 *   onChange()      something about the cameras changed (redraw markers)
 *   grants          initial grants: [{ caller, right }]
 */
export function createCameraRegistry(opts = {}) {
  const player = opts.player ?? (() => null)
  const unitsPerMetre = opts.unitsPerMetre ?? (() => 1)
  const onChange = () => opts.onChange?.()
  const created = new Map()
  const grants = new Map()
  let serial = 0
  let worldSeen = null
  const personMotion = { status: 'idle', token: 0 }
  const markers = { on: false, xr: false }
  const reg = {
    locate: opts.locate ?? (() => null),
  }
  for (const g of opts.grants ?? []) grant(g.caller, g.right)

  function grant(callerId, right) {
    if (!RIGHTS.includes(right)) throw new Error('Unknown right ' + right + '. Rights: ' + RIGHTS.join(', '))
    if (!ID.test(String(callerId))) throw new Error('Bad caller id')
    if (!grants.has(callerId)) grants.set(callerId, new Set())
    grants.get(callerId).add(right)
    onChange()
  }
  function revoke(callerId, right = null) {
    if (right == null) grants.delete(callerId)
    else grants.get(callerId)?.delete(right)
    onChange()
  }
  const holds = (caller, right) => caller?.kind === 'person' || !!grants.get(caller?.id)?.has(right)

  // A world change leaves created cameras where they were in the last world's
  // units: they restart at the person's view, and stop following.
  function checkWorld() {
    const w = player()?.world ?? null
    if (w === worldSeen) return
    worldSeen = w
    if (!w) return
    for (const e of created.values()) {
      e.follows = null
      e.motion.token++
      e.motion.status = 'idle'
      copyPose(e)
    }
  }
  function copyPose(e, from = person()) {
    if (!from?.object) return
    e.object.position.copy(from.object.position)
    e.target.copy(from.target)
    e.object.fov = from.object.fov ?? e.object.fov
    e.object.aspect = from.object.aspect ?? e.object.aspect
    e.object.near = from.object.near ?? e.object.near
    e.object.far = from.object.far ?? e.object.far
    e.object.updateProjectionMatrix()
    aim(e)
  }
  function aim(e) {
    e.object.up.set(0, 1, 0)
    e.object.lookAt(e.target)
    e.object.updateMatrixWorld()
  }

  function person() {
    const p = player()
    if (!p) return null
    return {
      id: 'person',
      name: 'Your view',
      owner: PERSON,
      purpose: 'view',
      builtin: true,
      active: true,
      object: p.camera,
      target: p.controls.target,
      controls: p.controls,
      motion: personMotion,
      get follows() {
        const f = personFollows(p)
        return f ? { id: f, via: 'follow:' + f } : null
      },
    }
  }
  // The headset: the two eyes as one stereo camera (world-xr.js), while a session runs.
  function headset() {
    const p = player()
    const xr = p?.xr
    if (!xr) return null
    const eye = xr.eye ?? p.camera
    const range = p.camera.position.distanceTo(p.controls.target) || 1
    const target = new Vector3(0, 0, -1).transformDirection(eye.matrixWorld).multiplyScalar(range)
    target.add(new Vector3().setFromMatrixPosition(eye.matrixWorld))
    return {
      id: 'xr',
      name: 'Headset (two eyes, one stereo camera)',
      owner: PERSON,
      purpose: 'view',
      builtin: true,
      active: !!p.immersive,
      stereo: true,
      views: xr.views ?? 2,
      object: eye,
      target,
      motion: personMotion,
      follows: null,
    }
  }
  function characters() {
    const p = player()
    return characterCameras(p).map((c) => ({
      id: c.id,
      name: c.name,
      owner: { kind: 'character', id: c.character, label: c.character },
      purpose: 'view',
      builtin: true,
      active: c.active,
      // A follow camera is a controller of the screen camera: it has a pose only while it drives it.
      object: c.active ? p.camera : null,
      target: c.active ? p.controls.target : null,
      motion: personMotion,
      follows: { id: c.character },
      note: c.active
        ? 'Drives the screen now (the person chose this view).'
        : 'Not drawn now; it drives the screen when the person picks this view.',
    }))
  }

  function list() {
    checkWorld()
    return [person(), headset(), ...characters(), ...created.values()].filter(Boolean)
  }
  function get(id) {
    if (id === 'person' || id === 'you') return person()
    checkWorld()
    return list().find((e) => e.id === id) ?? null
  }

  function create({ owner, name, purpose = 'look', fov_deg, follows = null, offset = null, from = null, id = null } = {}) {
    if (!owner || !OWNER_KINDS.includes(owner.kind)) throw new Error('A camera needs an owner (' + OWNER_KINDS.join(', ') + ').')
    if (!CREATABLE.includes(purpose))
      throw new Error('purpose ' + purpose + ' cannot be made here; use one of ' + CREATABLE.join(', ') + '.')
    const mine = [...created.values()].filter((e) => e.owner.id === owner.id)
    if (mine.length >= LIMITS.perOwner)
      throw new Error(owner.label + ' has ' + LIMITS.perOwner + ' cameras, the limit. remove_camera one first.')
    if (created.size >= LIMITS.total) throw new Error('The page has ' + LIMITS.total + ' cameras, the limit.')
    checkWorld()
    const object = new PerspectiveCamera(45, 16 / 9, 0.08, 1200)
    const e = {
      id: id ?? 'cam-' + ++serial,
      name: String(name ?? owner.label + ' camera').slice(0, 64),
      owner,
      purpose,
      builtin: false,
      active: true,
      object,
      target: new Vector3(),
      follows: null,
      motion: { status: 'idle', token: 0 },
      created: ++serial,
    }
    if (created.has(e.id)) throw new Error('Camera ' + e.id + ' exists.')
    copyPose(e, from ?? person())
    if (fov_deg != null) setLens(e, { fov_deg })
    if (follows) setFollows(e, follows, offset)
    created.set(e.id, e)
    onChange()
    return e
  }
  /** The look camera of an agent: made at its first call, at the person's view. */
  function lookFor(caller) {
    const id = 'look:' + caller.id
    return created.get(id) ?? (player()?.world ? create({ owner: caller, id, name: caller.label + ' look', purpose: 'look' }) : null)
  }
  function remove(id) {
    const e = created.get(id)
    if (!e) return false
    e.motion.token++
    created.delete(id)
    onChange()
    return true
  }
  function setLens(e, { fov_deg }) {
    if (fov_deg != null) {
      e.object.fov = fov_deg
      e.object.updateProjectionMatrix()
    }
    onChange()
  }
  function setFollows(e, id, offset = null) {
    if (id == null) {
      e.follows = null
      onChange()
      return
    }
    const at = reg.locate(id)
    if (!at) throw new Error('Unknown character ' + JSON.stringify(id) + ' (list_characters), or it has no position.')
    const s = unitsPerMetre()
    const off = offset ?? (s < 1 ? [0, 40, 80] : [0, 3, 6])
    e.follows = { id, offset: off }
    e.motion.token++
    e.motion.status = 'idle'
    follow(e)
    onChange()
  }
  function follow(e) {
    if (!e.follows) return false
    const at = reg.locate(e.follows.id)
    if (!at) return false
    const s = unitsPerMetre()
    const [ox, oy, oz] = e.follows.offset
    e.target.set(at[0], at[1] + (s < 1 ? 2 * s : 0.5), at[2])
    e.object.position.set(at[0] + ox * s, at[1] + oy * s, at[2] + oz * s)
    aim(e)
    return true
  }
  /** Move created cameras that follow a character (call each frame, and before a tool reads a pose). */
  function update() {
    checkWorld()
    let moved = false
    for (const e of created.values()) moved = follow(e) || moved
    return moved
  }
  /**
   * May this caller move (or change, or remove) this camera?
   * Returns null when it may, or the reason it may not.
   */
  function mayMove(caller, e) {
    if (!e) return 'no such camera'
    if (e.id === 'xr') return 'The headset camera follows the person\'s head; go_to on camera person moves the view.'
    if (e.owner.kind === 'character')
      return e.name + ' belongs to ' + e.owner.label + ' and moves with it; it drives the screen only when the person picks that view.'
    if (caller?.kind === 'person') return null
    if (e.id === 'person')
      return holds(caller, 'move_view')
        ? null
        : 'not-granted: moving the person\'s view needs their grant (move_view). The person can give it in the page ' +
            '(lucidGoose.cameras.grant("' + caller.id + '", "move_view")) or with ?agentview=1. Your own camera "look:' +
            caller.id + '" needs no grant.'
    if (e.owner.id !== caller?.id) return 'Camera ' + e.id + ' belongs to ' + e.owner.label + '.'
    return null
  }

  return Object.assign(reg, {
    PERSON,
    list,
    get,
    person,
    create,
    lookFor,
    remove,
    setLens,
    setFollows,
    copyPose,
    aim,
    update,
    mayMove,
    grant,
    revoke,
    holds,
    grants: () => [...grants].flatMap(([caller, set]) => [...set].map((right) => ({ caller, right }))),
    personMotion,
    markers,
    /** Cameras a marker shows: created ones (not the person's, the headset's or the characters' follow cameras). */
    markerList() {
      checkWorld()
      return [...created.values()].filter((e) => e.active)
    },
    /** The one inset camera, or null. */
    inset() {
      checkWorld()
      return [...created.values()].find((e) => e.purpose === 'inset') ?? null
    },
  })
}

/** ?cammarkers=1|on|0|off|xr (on, and in XR too). Default off. */
export function markerOption(search = '', hash = '') {
  const read = (s) => new URLSearchParams(String(s).replace(/^[^?]*\?/, '')).get('cammarkers')
  const v = read(hash.includes('?') ? hash : '') ?? read(search)
  if (v == null) return { on: false, xr: false }
  const s = v.toLowerCase()
  if (s === 'xr') return { on: true, xr: true }
  return { on: !['0', 'off', 'false', 'no'].includes(s), xr: false }
}

/**
 * A frustum glyph: the eight edges of a camera's view pyramid as thin
 * square prisms, in camera space (the camera looks down -z), length 1.
 * Triangles only, so the engine's mesh pass draws it (no line primitive there).
 */
export function frustumGlyph(fovDeg = 45, aspect = 16 / 9, width = 0.035) {
  const h = Math.tan((fovDeg * Math.PI) / 360)
  const w = h * aspect
  const apex = [0, 0, 0]
  const c = [
    [-w, -h, -1],
    [w, -h, -1],
    [w, h, -1],
    [-w, h, -1],
  ]
  const edges = [
    [apex, c[0]],
    [apex, c[1]],
    [apex, c[2]],
    [apex, c[3]],
    [c[0], c[1]],
    [c[1], c[2]],
    [c[2], c[3]],
    [c[3], c[0]],
    // the "up" tick: which way the camera's top is
    [[-w * 0.3, h, -1], [0, h * 1.35, -1]],
    [[0, h * 1.35, -1], [w * 0.3, h, -1]],
  ]
  const pos = []
  const a = new Vector3(),
    b = new Vector3(),
    d = new Vector3(),
    u = new Vector3(),
    v = new Vector3()
  for (const [p, q] of edges) {
    a.fromArray(p)
    b.fromArray(q)
    d.subVectors(b, a).normalize()
    u.set(0, 1, 0)
    if (Math.abs(d.dot(u)) > 0.9) u.set(1, 0, 0)
    u.cross(d).normalize().multiplyScalar(width / 2)
    v.crossVectors(d, u).normalize().multiplyScalar(width / 2)
    const ring = (o) => [
      o.clone().add(u).add(v),
      o.clone().sub(u).add(v),
      o.clone().sub(u).sub(v),
      o.clone().add(u).sub(v),
    ]
    const ra = ring(a),
      rb = ring(b)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      for (const t of [ra[i], rb[i], rb[j], ra[i], rb[j], ra[j]]) pos.push(t.x, t.y, t.z)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

/**
 * Marker size in world units for a camera at `at` seen from `eye`: about 4%
 * of the distance, so the glyph reads at any range, with a floor.
 */
export function markerSize(at, eye, unitsPerMetre = 1) {
  const d = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2])
  return Math.max(3 * unitsPerMetre, d * 0.04)
}

// ---------- insets (picture-in-picture) under the governor

/** Inset size and rate by governor tier: a small picture, a low rate. Off on phones and the Quest. */
export const INSET_TIERS = Object.freeze({
  desktop: { width: 320, height: 180, hz: 2 },
  mac: { width: 320, height: 180, hz: 2 },
  'desktop-low': { width: 192, height: 108, hz: 1 },
  'ios-tablet': { width: 192, height: 108, hz: 1 },
  'ios-phone': null,
  phone: null,
  'phone-low': null,
  quest: null,
})

/**
 * Whether one inset may draw now, and at what size and rate.
 *   tier       the governor's tier name (governor.js), or null with no governor
 *   pressure   the governor's level: ok, high, over
 *   quality    the governor's quality step (0, 1, 2)
 *   xr         a headset session runs
 *   software   the GPU is a software adapter
 *   allowXR    ?cammarkers=xr style opt-in for insets in XR (default false)
 */
export function insetBudget({ tier = 'desktop', pressure = 'ok', quality = 0, xr = false, software = false, allowXR = false } = {}) {
  if (xr && !allowXR) return { on: false, reason: 'Insets are off in XR (each one is one more render pass per frame).' }
  const base = INSET_TIERS[tier ?? 'desktop']
  if (base === undefined) return { on: false, reason: 'Unknown tier ' + tier + '.' }
  if (!base) return { on: false, reason: 'Insets are off on the ' + tier + ' tier (memory and GPU time).' }
  if (pressure !== 'ok' || quality > 0)
    return { on: false, paused: true, reason: 'Paused: the memory governor reports pressure ' + pressure + ', quality step ' + quality + '.' }
  if (software) return { on: true, width: 192, height: 108, hz: 1, reason: 'Software GPU: the smallest size, once a second.' }
  return { on: true, ...base, reason: 'Tier ' + (tier ?? 'desktop') + '.' }
}

/** Bytes an inset adds that the page can count: its colour and depth targets and the readback copy. */
export const insetBytes = ({ width = 0, height = 0 } = {}) => width * height * (4 + 4 + 4)
