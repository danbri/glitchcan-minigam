// Ana as one actor: solver state in, pictures out. No page and no DOM. A world gives the device and the frame uniform, opens the passes and puts things
// round her. Interface and rules: docs/one-platform.md.
import { PEOPLE } from '../../../docs/studies/rummage/people.js'
import { anaLight } from './light.js'
import { createPerson } from './person.js'
import { beatRing } from './ring.js'
import { heldThings } from './things.js'

const tasks = { push: async (...a) => (await import('./push.js')).push(...a), dance: async (...a) => (await import('./dance.js')).dance(...a), hands: async (...a) => (await import('./hands.js')).hands(...a), face: async (...a) => (await import('./face.js')).face(...a), bin: async (...a) => (await import('./bin.js')).bin(...a) }
/** Name, label and first view of each task. */
export const TASKS = [['push', 'Balance', 'whole'], ['dance', 'Dance', 'whole'], ['hands', 'Hands', 'hands'], ['face', 'Moods', 'face'], ['bin', 'Bin', 'whole']]
export const SAMPLES = 4

/** host: { device, format, frame (uniform buffer), asset, make }. options: { task, phone, calm } and the options of the task. */
export async function createAna(host, { task: first = 'push', phone = false, calm = false, ...options } = {}) {
  const who = PEOPLE[0], light = anaLight(host.device, host.frame)
  let now = await tasks[first](who, options)
  const person = await createPerson({ ...host, light }, who, now.rest, { phone, real: now.real })
  person.calm = calm
  const quiet = { ...person.live.reflex.signal }
  const things = heldThings(host.device, host.format, light, host.make, SAMPLES)
  const ring = beatRing(host.device, host.format, light, host.make, SAMPLES)
  const place = (b, p) => { const o = 12 * b, s = now.links; return [0, 1, 2].map((i) => who.len * (s[o + i] + s[o + 3 + 3 * i] * p[0] + s[o + 4 + 3 * i] * p[1] + s[o + 5 + 3 * i] * p[2])) }
  // Without a task for her eyes she looks at the viewer (meet in faces/body.js), who is at eye in the world.
  const seen = (eye) => { const s = now.links, d = eye.map((v, i) => v / who.len - s[192 + i]); person.live.seenFrom([0, 1, 2].map((k) => s[195 + k] * d[0] + s[198 + k] * d[1] + s[201 + k] * d[2] + now.rest[16][k])) }
  // The middle of both hands.
  const hold = () => { if (now.focus) return now.focus.map((v) => v * who.len); const l = place(4, [0, -0.05, 0]), r = place(9, [0, -0.32, 0]); return l.map((v, i) => (v + r[i]) / 2) }
  const ana = {
    who, light, samples: SAMPLES, triangles: person.triangles,
    get task() { return now },
    /** Go to another task: the same person, light and camera, another skill. */
    async change(name, options = {}) { const next = await tasks[name](who, options); await person.wear(next.rest, next.real); now.close?.(); now = next; Object.assign(person.live.reflex.signal, quiet); person.live.reflex.extra = {}; ana.advance(0) },
    close() { now.close?.() },
    /** The picture parts that are drawn: clothes, head, hair. */
    layers: { set(name, value) { if (name in person.shows) person.shows[name] = +value }, get shows() { return person.shows } },
    /** Physics, reflexes and face. */
    advance(dt) { now.advance(dt); if (now.expression) person.live.reflex.extra = now.expression; person.mesh.userData.signal = now.mood; person.move(dt, now.links, now.signals, now.fingers) },
    get state() { return now },
    /** Activation of face muscles (0 to 1, or [left, right]); the reflexes go on. */
    express(set) { person.live.reflex.extra = { ...set } },
    get face() { return person.live },
    /** A push along [x, z]; the face is startled. */
    push(size, way) { now.push(size, way); person.live.push(Math.min(1, (size / 70) * 1.2)) },
    /** The point that a camera looks at, in metres of the world. */
    pivot(part) { if (part === 'face') return place(16, [0.02, 0.06, 0]); if (part === 'hands') return hold(); const c = place(0, [0, 0, 0]); c[1] = Math.max(0.35, c[1] * 0.74); return now.beside ? c.map((v, i) => v + now.beside[i]) : c },
    point: place,
    /** Where the front of the head points on the floor, in rad. */
    get heading() { return Math.atan2(-now.links[201], now.links[195]) },
    /** Buffers for this picture. frame: { eye, rt, up, fw, f }. */
    pose(frame, width, height) { seen(frame.eye); const c = ana.pivot('body'); light.aim(c[0], c[2]); person.update(frame, width, height); things.update(now.things ?? [], who.len); if (now.beat) ring.update([0, 0], now.beat) },
    shadow(cmd) { const pass = light.open(cmd); person.shadow(pass); things.shadow(pass); pass.end() },
    /** In a pass of the format of the host, depth32float ('greater'), four samples. */
    render(pass) { person.render(pass); things.draw(pass) },
    /** What the task shows on the floor; call it after the floor. */
    after(pass) { if (now.beat) ring.draw(pass); things.after(pass) },
    measure: () => person.measure(),
    get strands() { return person.hair.count2 },
  }
  ana.advance(0)
  return ana
}
