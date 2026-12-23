import test from 'node:test'
import assert from 'node:assert/strict'
import { wildlife, pierPosts } from '../src/engine/atlas/wharf-layout.js'
import { claudioScale as scale } from '../src/worlds/claudio-body.js'
import { makeRun } from '../src/worlds/claudio-run.js'
import { Vector3 } from 'three'
import { gallopCamera, pierVisit } from '../src/worlds/claudio-visit.js'

const gate = -937.24
const centre = () => ({ x: -931.94, z: 20.63 })
for (const direction of [1, -1])
  for (const scenario of ['plain', 'clue', 'distract', 'moving focus', 'obstacle', 'exit']) {
    test('Pier visit ' + direction + ' ' + scenario, () => {
      const goal = centre(),
        props = pierPosts.slice()
      const cue = ['clue', 'distract'].includes(scenario) ? scenario : 'none'
      if (scenario === 'obstacle') props.push({ x: goal.x + 1.85, z: goal.z - 0.24, r: 0.22 })
      if (scenario === 'exit') props.push({ x: -935, z: goal.z - direction * 1.36, r: 0.22 })
      const { tick, s, paws, sim, dt } = makeRun({ gate, direction, cue })
      let worst = 0,
        clear = Infinity,
        loaded = 0,
        fast = 0,
        flight = 0,
        evt = null
      const held = new Map()
      for (let i = 0; i < 2400 && s.mode !== 'gone'; i++) {
        if (scenario === 'moving focus') goal.x = -931.94 - 0.48 * Math.sin(i / 123)
        const { vx, vz, yaw } = s
        tick(goal, props)
        if (s.event) {
          if (evt) assert.equal(s.event, evt)
          evt = s.event
        }
        const c = Math.cos(yaw),
          d = Math.sin(yaw)
        let fx = 0,
          fz = 0,
          n = 0
        for (const p of paws) {
          const [l, load, f] = p.l.force
          assert.ok(load >= 0 && Math.hypot(l, f) <= load * sim.body.contact.mu + 1e-9)
          fx += l * c + f * d
          fz += f * c - l * d
          n += load
          if (p.down) {
            if (held.has(p)) assert.deepEqual([p.x, p.z], held.get(p))
            held.set(p, [p.x, p.z])
            const q = sim.trunkPoint(p.l.points[3])
            const error = Math.hypot(
              s.x + q[0] * Math.cos(s.yaw) + q[2] * Math.sin(s.yaw) - p.x,
              q[1] - p.padHeight,
              s.z - q[0] * Math.sin(s.yaw) + q[2] * Math.cos(s.yaw) - p.z,
            )
            worst = Math.max(worst, error)
            if (load > 10) loaded = Math.max(loaded, error)
          } else held.delete(p)
        }
        if (n === 0) flight++
        const m = sim.body.trunk.mass
        assert.ok(
          Math.abs(m * (s.vx - vx) - dt * fx) < 1e-10 && Math.abs(m * (s.vz - vz) - dt * fz) < 1e-10,
        )
        fast = Math.max(fast, s.speed)
        assert.ok(Math.hypot(s.x - goal.x, s.z - goal.z) > 1 && sim.trunk.y > 0.26 * scale && sim.trunk.y < 0.36 * scale)
        for (const j of sim.joints) assert.ok(j.angle >= j.lo && j.angle <= j.hi, j.name)
        // Sample actual nose and tail base, body and planned paw centres.
        for (const [x, z] of [
          [s.x, s.z],
          ...paws.map((p) => [p.x, p.z]),
          ...[sim.headPoint([0, -0.018 * scale, 0.15 * scale]), sim.trunkPoint([0, 0, -0.3 * scale])].map(([a, , b]) => [
            s.x + a * Math.cos(s.yaw) + b * Math.sin(s.yaw),
            s.z - a * Math.sin(s.yaw) + b * Math.cos(s.yaw),
          ]),
        ]) {
          assert.ok(z > 18.55 && z < 22.85)
          for (const p of props) clear = Math.min(clear, Math.hypot(x - p.x, z - p.z) - p.r)
        }
      }
      console.log(
        scenario,
        direction,
        'seconds',
        s.t.toFixed(3),
        'post gap',
        clear.toFixed(3),
        'max plant mm',
        (worst * 1000).toFixed(3),
        'above 10 N',
        (loaded * 1000).toFixed(3),
      )
      assert.ok(worst < 0.005 && loaded < 0.001 && clear > 0.18)
      assert.equal(s.mode, 'gone')
      assert.equal(evt?.kind ?? 'none', cue)
      assert.ok(fast > 3.65 && flight > 0 && s.arc > 4 * Math.PI && s.x < gate)
    })
  }

for (const direction of [1, -1])
  test('Rotary strike order and two free flights, direction ' + direction, () => {
    const { s, sim, paws, tick, dt } = makeRun({ gate, direction })
    const strikes = [],
      long = [],
      short = []
    while (s.phase < 5) {
      const { vx, vy, vz } = s
      const support = paws.filter((p) => p.down)
      tick(centre(), pierPosts)
      if (s.phase < 1 || s.phase >= 5) continue
      for (const p of paws) if (p.down && !support.includes(p)) strikes.push(p.l.name)
      const phase = s.phase % 1
      if (phase < 0.44 || (phase >= 0.5 && phase < 0.94)) continue
      assert.ok(paws.every((p) => !p.down && p.l.force.every((f) => f === 0)))
      assert.equal(s.vx, vx)
      assert.equal(s.vz, vz)
      assert.ok(Math.abs((s.vy - vy) / dt + 9.81) < 1e-9)
      // Measure the solved toes, not the requested swing trajectories.
      const span = paws.reduce(
        (z, p) => z + (p.l.fore ? 0.5 : -0.5) * sim.trunkPoint(p.l.points[3])[2],
        0,
      )
      ;(phase < 0.5 ? long : short).push(span)
    }
    const order =
      direction === 1 ? ['hindL', 'hindR', 'foreR', 'foreL'] : ['hindR', 'hindL', 'foreL', 'foreR']
    assert.deepEqual(strikes, Array(4).fill(order).flat())
    assert.ok(long.length >= 4 && short.length >= 4)
    assert.ok(Math.min(...long) > 0.8 * scale && Math.max(...short) < 0.25 * scale)
  })

test('Removing girdle force removes propulsion, even as the phase clock advances', () => {
  const { sim, tick, s } = makeRun({ gate })
  for (const m of sim.muscles) m.fmax = 0
  for (let i = 0; i < 120; i++) tick(centre(), pierPosts)
  assert.ok(s.phase > 1 && s.x === gate && s.speed === 0 && !s.event)
})

test('Shared field pose, dropped object, exit and rewind', () => {
  const actors = wildlife()
  const { stats } = pierVisit(actors, new URLSearchParams('cue=clue'))
  const draw = (t) => actors.forEach((a) => a.pose(t))
  draw(2)
  const before = structuredClone(stats)
  draw(2)
  assert.deepEqual(stats, before)
  assert.ok(stats.message.y > 0.25)
  draw(6)
  assert.equal(stats.event.kind, 'clue')
  draw(stats.event.time + 0.12)
  assert.equal(stats.event.kind, 'clue')
  assert.ok(stats.message.y > 0.026 && stats.message.vy < 0)
  draw(8)
  const resting = structuredClone(stats.message)
  assert.ok(resting.rest && resting.y === 0.026)
  draw(19)
  assert.deepEqual(stats.message, resting)
  assert.equal(actors.find((a) => a.name === 'Claudio').absent, true)
  draw(2)
  assert.deepEqual(stats, before)
  assert.equal(actors.find((a) => a.name === 'Claudio').absent, false)
})

test('Short reverse visit catches the fox’s attention without spawning a clue', () => {
  const actors = wildlife()
  const { stats } = pierVisit(actors, new URLSearchParams('turn=left&laps=1&cue=distract'))
  actors[0].pose(3.5)
  assert.ok(!stats.event && stats.attention < 0.6)
  actors[0].pose(4.35)
  assert.equal(stats.event.kind, 'distract')
  assert.ok(stats.attention > 0.8)
  assert.equal(stats.message, null)
  actors[0].pose(14)
  assert.equal(stats.mode, 'gone')
})

test('Camera and WebGPU actor use the same tick and keep a manually chosen offset', () => {
  const actors = wildlife()
  const visit = pierVisit(actors, new URLSearchParams('cue=clue'))
  let time = 1.267
  const tracking = gallopCamera(visit, () => time)
  const camera = { position: new Vector3() },
    controls = { target: new Vector3() }
  const render = () => {
    tracking.follow(camera, controls)
    actors[0].pose(time)
  }
  tracking.home()
  render()
  const { stats, fox } = visit
  assert.equal(controls.target.x, stats.x)
  assert.equal(controls.target.z, stats.z)
  assert.equal(stats.paws, 0)
  const start = camera.position.clone()
  controls.personMoves = 1
  camera.position.y += 0.45
  time = 3.55
  render()
  assert.equal(camera.position.y, start.y + 0.45)
  assert.equal(controls.target.x, stats.x)
  time = 17
  render()
  assert.equal(stats.mode, 'gone')
  assert.equal(controls.target.x, fox.matrix.elements[12])
  time = 1.267
  tracking.home()
  render()
  assert.ok(start.equals(camera.position))
  assert.equal(stats.event, null)
})

test('The visible pads skim the boards under load and clear them in both flights', () => {
  const actors = wildlife()
  const { stats } = pierVisit(actors, new URLSearchParams('cue=clue'))
  const program = actors.find((a) => a.name === 'Claudio').program
  const shapes = new Map(program.groups.flatMap((g) => g.shapes.map((s) => [s.id, s])))
  const pads = Object.entries({ foreL: 'handL', foreR: 'handR', hindL: 'footL', hindR: 'footR' })
  let contacts = 0
  for (let tick = 1; tick <= 1680; tick++) {
    actors[0].pose(tick / 120)
    if (stats.mode === 'gone') break
    for (const [leg, id] of pads) {
      const y = shapes.get(id).bounds.min.y
      assert.ok(y >= 0, leg + ' below deck at ' + tick)
      if (stats.loads[leg] > 0) {
        contacts++
        assert.ok(y < 0.001, leg + ' floats at ' + tick)
      }
    }
  }
  assert.ok(contacts > 1000)
})
