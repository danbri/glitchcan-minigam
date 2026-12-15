// Drift City's four rooms in #titancity: the Cold Tap, the Low Orbit, the Lantern Cellar and the Warmhouse club as
// Lucid field scenes (public/places/titan-room-*.json, made by scripts/fields/titan-rooms.mjs from Drift's
// src/expedition/rooms/*.wgsl). Drift draws a room round the camera in place of the city when you arrive at its
// place (tales.js ROOMS, scene.wgsl roomRender). The engine cannot swap the city out of a frame, so each room
// stands DEPTH metres under the ground at its place (the Lantern Cellar is "forty steps down"), closed on every
// side: from inside, the walls hide the city, and the field's cave light (env 6, field-actors.js caveState) lights
// it with Drift's first two lamps (rooms.wgsl rmLight0). A room's scene loads when the eye comes within LOAD_M of
// it and is freed past twice that. docs/titan-world-20261214.md section 11.11.2.
import { Group, Quaternion, Vector3 } from 'three'
import { implicit } from '../engine/implicit.js'
import { onSphere, tiltAt } from './titan-terrain.js'

/** Metres from the street down to a room's floor. */
export const ROOM_DEPTH = 40
const LOAD_M = 250
// Drift's rooms (tales.js ROOMS): the place, Drift's kind, the scene file, the walls (x0..x1, half width), and the
// first two lamps' colour times strength (rooms.wgsl rmLight0 light 0 and light 1)
export const TITAN_ROOMS = Object.freeze([
  { id: 'cold_tap', kind: 1, file: 'titan-room-coldtap', x0: -1.3, x1: 8.8, hw: 3.0, lamp: [1, 0.72, 0.42, 4.5], second: 7 },
  { id: 'low_orbit_bar', kind: 2, file: 'titan-room-loworbit', x0: -1.3, x1: 19.6, hw: 4.3, lamp: [1, 0.8, 0.55, 4.0], second: 4.5 },
  { id: 'lantern_cellar', kind: 3, file: 'titan-room-cellar', x0: -1.3, x1: 13.2, hw: 4.8, lamp: [1, 0.82, 0.6, 6.0], second: 2.6 },
  { id: 'warmhouse_club', kind: 4, file: 'titan-room-club', x0: -2.8, x1: 26.5, hw: 14.5, lamp: [1, 0.88, 0.7, 24.0], second: 3.0 },
])
export const roomOf = (id) => TITAN_ROOMS.find((r) => r.id === id) ?? null

// the scenes, loaded on demand (one request each, cached by the bundler)
const LOADERS = {
  'titan-room-coldtap': () => import('../../public/places/titan-room-coldtap.json', { with: { type: 'json' } }),
  'titan-room-loworbit': () => import('../../public/places/titan-room-loworbit.json', { with: { type: 'json' } }),
  'titan-room-cellar': () => import('../../public/places/titan-room-cellar.json', { with: { type: 'json' } }),
  'titan-room-club': () => import('../../public/places/titan-room-club.json', { with: { type: 'json' } }),
}

/**
 * The room's frame: floor origin (frame metres) and the rotation from room axes (x forward along the place's
 * heading, z to its right, y up) to the frame. ground(x, z): the ground's height at Drift's x, z.
 */
export function roomFrame(place, ground) {
  const floor = ground(place.x, place.z) - ROOM_DEPTH
  const origin = onSphere(place.x, place.z, floor)
  // a turn of -yaw about y takes room x to (cos yaw, 0, sin yaw): Drift's heading (titan-city.js fromPlace)
  const q = tiltAt(place.x, place.z, new Quaternion()).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -place.yaw))
  return { floor, origin, quaternion: q }
}

/** A point in a room (room metres) to frame metres. */
export function roomPoint(frame, p) {
  return new Vector3(...p).applyQuaternion(frame.quaternion).add(new Vector3(...frame.origin)).toArray()
}

/** The view on arrival: at the door, 1.7 m up, looking along the room (Drift: the camera starts at x = 0). */
export function roomView(frame, place) {
  const pitch = Math.max(-0.2, Math.min(0.1, place.pitch ?? 0))
  return { eye: roomPoint(frame, [0, 1.7, 0]), target: roomPoint(frame, [6, 1.7 + 6 * Math.tan(pitch), 0]) }
}

/**
 * The rooms under their places. parent: the group in frame metres (titan-city.js `land`); places: Drift's places
 * (those with `room`); ground(x, z); scale: world units a metre. update(pm) with the eye in frame metres loads and
 * frees; stats().
 */
export function createTitanRooms({ parent, places, ground, scale = 1, onChange = () => {} }) {
  const root = new Group()
  root.name = 'Drift City rooms'
  parent.add(root)
  const rooms = []
  for (const r of TITAN_ROOMS) {
    const place = places.find((p) => p.id === r.id)
    if (!place) continue
    const frame = roomFrame(place, ground)
    rooms.push({ ...r, place, frame, group: null, loading: false })
  }
  const lightPos = (room, p) => new Vector3(...roomPoint(room.frame, p)).multiplyScalar(scale)
  async function load(room) {
    room.loading = true
    const doc = (await LOADERS[room.file]()).default
    const group = new Group()
    group.name = 'Room ' + room.id
    group.position.fromArray(room.frame.origin)
    group.quaternion.copy(room.frame.quaternion)
    group.add(implicit(doc))
    // the cave light (env 6, field-actors.js caveState) in world units, powers in world units squared: Drift's lamp 0
    // as the beacon, lamp 1 as the flame (the material library gives both their colours: a warm red, the lava's
    // orange). The room has no opening: a point at the street, no radius, and the sun under the horizon, so no
    // daylight reaches it.
    const [a, b] = doc.lights
    const u2 = scale * scale
    const light = {
      flame: { position: lightPos(room, b), power: 0.5 * room.second * u2 },
      beacon: { position: lightPos(room, a), power: 6 * room.lamp[3] * u2 },
      opening: { position: lightPos(room, [0, ROOM_DEPTH, 0]), radius: 0 },
      sun: new Vector3(0, -1, 0),
    }
    group.userData.fieldLight = () => light
    if (!room.loading) return // freed while loading
    room.group = group
    room.loading = false
    root.add(group)
    onChange()
  }
  function free(room) {
    room.loading = false
    if (!room.group) return
    root.remove(room.group)
    room.group = null
    onChange()
  }
  return {
    root,
    rooms,
    /** The room a place id names, with its arrival view (frame metres), or null. */
    view(id) {
      const room = rooms.find((r) => r.id === id)
      return room ? roomView(room.frame, room.place) : null
    },
    update(pm) {
      for (const room of rooms) {
        const d = Math.hypot(pm[0] - room.frame.origin[0], pm[1] - room.frame.origin[1], pm[2] - room.frame.origin[2])
        if (d < LOAD_M && !room.group && !room.loading) load(room).catch(() => (room.loading = false))
        else if (d > 2 * LOAD_M && (room.group || room.loading)) free(room)
      }
    },
    /** Metres the eye may go under the ground at a point (frame metres): a room's depth and more inside one, else 0. */
    below(pm) {
      for (const room of rooms) {
        const o = room.frame.origin
        if (Math.hypot(pm[0] - o[0], pm[1] - o[1], pm[2] - o[2]) < 45) return 1000
      }
      return 0
    },
    /** Drift's kind (1 to 4) of the room the eye is in (frame metres), or 0. */
    kindAt(pm) {
      for (const room of rooms) {
        const o = room.frame.origin
        if (Math.hypot(pm[0] - o[0], pm[1] - o[1], pm[2] - o[2]) < 30) return room.kind
      }
      return 0
    },
    stats() {
      return { loaded: rooms.filter((r) => r.group).map((r) => r.id), depth: ROOM_DEPTH }
    },
    dispose() {
      for (const room of rooms) free(room)
      parent.remove(root)
    },
  }
}
