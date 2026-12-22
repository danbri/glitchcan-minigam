// Ana as one actor: solver state in, pictures out. No page and no DOM. A world gives the device and the frame uniform, opens the passes and puts things
// round her. Interface and rules: docs/one-platform.md.
import { PEOPLE } from '../../../docs/studies/rummage/people.js?v=3'
import { anaLight } from './light.js'
import { createPerson } from './person.js'

const tasks = { push: async (...a) => (await import('./push.js')).push(...a) }
export const TASKS = Object.keys(tasks)
export const SAMPLES = 4

/** host: { device, format, frame (uniform buffer), asset, make }. options: { task, phone, calm } and the options of the task. */
export async function createAna(host, { task: first = 'push', phone = false, calm = false, ...options } = {}) {
  const who = PEOPLE[0], light = anaLight(host.device, host.frame)
  let now = await tasks[first](who, options)
  const person = await createPerson({ ...host, light }, who, now.rest, { phone })
  person.calm = calm
  const place = (b, p) => { const o = 12 * b, s = now.links; return [0, 1, 2].map((i) => who.len * (s[o + i] + s[o + 3 + 3 * i] * p[0] + s[o + 4 + 3 * i] * p[1] + s[o + 5 + 3 * i] * p[2])) }
  const ana = {
    who, light, samples: SAMPLES, triangles: person.triangles,
    get task() { return now },
    /** The picture parts that are drawn: clothes, head, hair. */
    layers: { set(name, value) { if (name in person.shows) person.shows[name] = +value }, get shows() { return person.shows } },
    /** Physics, reflexes and face. */
    advance(dt) { now.advance(dt); person.move(dt, now.links, now.signals, now.fingers) },
    get state() { return now },
    /** Activation of face muscles (0 to 1, or [left, right]); the reflexes go on. */
    express(set) { person.live.reflex.extra = { ...set } },
    get face() { return person.live },
    /** A push along [x, z]; the face is startled. */
    push(size, way) { now.push(size, way); person.live.push(Math.min(1, (size / 70) * 1.2)) },
    /** The point that a camera looks at, in metres of the world. */
    pivot(part) { if (part === 'face') return place(16, [0.02, 0.06, 0]); const c = place(0, [0, 0, 0]); c[1] = Math.max(0.35, c[1] * 0.94); return c },
    point: place,
    /** Buffers for this picture. frame: { eye, rt, up, fw, f }. */
    pose(frame, width, height) { const c = ana.pivot('body'); light.aim(c[0], c[2]); person.update(frame, width, height) },
    shadow(cmd) { const pass = light.open(cmd); person.shadow(pass); pass.end() },
    /** In a pass of the format of the host, depth32float ('greater'), four samples. */
    render(pass) { person.render(pass) },
    measure: () => person.measure(),
    get strands() { return person.hair.count2 },
  }
  ana.advance(0)
  return ana
}
