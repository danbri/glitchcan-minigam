import test from 'node:test'
import assert from 'node:assert/strict'
import { who } from '../scripts/garments/figure-node.mjs'
import { bindPalm, bindHands, handResponse } from '../src/engine/ana/hand-tissue.js'
const { clothesMesh } = await import('../src/engine/ana/clothes-mesh.js')
const { wrists } = await import('../docs/studies/rummage/figure.js')
const { bin } = await import('../src/engine/ana/bin.js')
const { pick } = await import('../src/engine/ana/pick.js')

function still() {
  const s = new Float32Array(1002)
  for (const i of [48, 396]) s[i + 3] = s[i + 7] = s[i + 11] = 1
  return s
}

test('pressure, joint and tendon responses are local, asymmetric and reversible', () => {
  const s = still(),
    model = handResponse(),
    dt = 1 / 60
  const rest = model.step(s, 0).slice()
  s[956 + 3] = 78
  s[685 + 4 * 2] = 45
  s[588 + 3 * 2] = 12
  s[588 + 3 * 3 + 1] = 12
  for (let i = 0; i < 20; i++) model.step(s, dt)
  const a = model.values
  assert.ok(a[0] - rest[0] > 1.4 && a[8] - rest[8] > 0.7)
  assert.ok(a[14] < -1.3 && a[31] < -0.4 && a[31] > -0.65)
  assert.equal(a[15], 0)
  assert.deepEqual(a.slice(48), rest.slice(48))
  const paused = a.slice()
  model.step(still(), 0)
  assert.deepEqual(a, paused)
  for (let i = 0; i < 30; i++) model.step(still(), dt)
  assert.ok(a.every((x, i) => Math.abs(x - rest[i]) < 0.001))
})

test('a stop moves the pads, constant velocity, reduced motion and teleports do not', () => {
  for (const rate of [30, 60, 90])
    for (const calm of [true, false]) {
      const s = still(),
        model = handResponse(),
        dt = 1 / rate
      for (let i = 0; i < rate; ++i) {
        s[50] = (0.5 * i) / rate
        model.step(s, dt, calm)
      }
      assert.ok(Math.abs(model.values[47]) < 0.001)
      let peak = 0
      for (let i = 0; i < rate / 2; ++i) {
        const a = model.step(s, dt, calm)
        peak = Math.max(peak, a[47])
        assert.ok(Math.abs(a[95]) < 1e-6)
      }
      assert.ok(calm ? peak === 0 : peak > 1 && peak < 3, String(peak))
      assert.ok(Math.abs(model.values[47]) < 0.001)
      s[50] += 2
      assert.equal(model.step(s, dt, calm)[47], 0)
    }
})

for (const task of [bin, pick])
  test(task.name + ' deforms both real hand meshes without modifying the sample', async () => {
    const t = await task(who)
    if (task === pick) t.start(2)
    const a = (await clothesMesh(who, t.rest, true)).userData
    const binding = bindHands(a, wrists(t.rest, true), 6)
    const handRest=wrists(t.rest,true), outer=[0,0]
    for(let i=0;i<a.n;i++){
      if(a.part[i]!==1) continue
      const p=a.pos.subarray(3*i,3*i+3), side=+(p[2]<0)
      const ids=a.bone.slice(6*i,6*i+6), weights=a.wt.slice(6*i,6*i+6)
      const sum=()=>weights.reduce((a,b)=>a+b,0), before=sum()
      bindPalm(p,handRest,ids,weights)
      assert.ok(Math.abs(sum()-before)<1e-6)
      if(weights[ids.indexOf(61+32*side)]>.5) outer[side]++
    }
    assert.ok(outer.every(n=>n>10),JSON.stringify(outer))
    const base = new Float32Array(a.n * 6)
    for (let i = 0; i < a.n; i++) {
      base.set(a.pos.subarray(3 * i, 3 * i + 3), 6 * i)
      base.set(a.nor.subarray(3 * i, 3 * i + 3), 6 * i + 3)
    }
    const out = base.slice(),
      model = handResponse()
    const sides = [0, 1].map(() => ({ peak: 0, change: 0, min: Infinity, max: 0, touch: 0, lag: 0 }))
    const ranges = sides.map(() => Array.from({ length: 4 }, () => [Infinity, -Infinity]))
    let initial
    for (let f = 1; f <= 100; ++f) {
      t.advance(1 / 30)
      const s = t.handSample,
        copy = s.slice()
      const v = model.step(s, 1 / 30)
      assert.deepEqual(s, copy)
      binding.apply(base, out, v)
      initial ??= out.slice()
      for (let k = 0; k < 2; ++k) {
        const h = sides[k],
          i = 48 * k
        // Track each extensor across time. A passive hand may recruit
        // another digit more strongly than its index during a reach.
        for (const [j, range] of ranges[k].entries()) {
          const value = v[i + 8 + j]
          range[0] = Math.min(range[0], value)
          range[1] = Math.max(range[1], value)
          if (range[1] - range[0] > h.max - h.min || h.min === Infinity)
            [h.min, h.max] = range
        }
        h.lag = Math.max(h.lag, Math.hypot(...v.subarray(i + 45, i + 48)))
        h.touch = Math.max(h.touch, ...v.subarray(i + 12, i + 28).map((x) => -x))
      }
      for (const [lo, hi] of binding.ranges)
        for (let i = 6 * lo; i < 6 * hi; i += 6) {
          const h = sides[+(base[i + 2] < 0)]
          const distance = (p) =>
            1000 * Math.hypot(out[i] - p[i], out[i + 1] - p[i + 1], out[i + 2] - p[i + 2])
          h.peak = Math.max(h.peak, distance(base))
          h.change = Math.max(h.change, distance(initial))
          if (distance(base) > 0)
            assert.ok(Math.abs(Math.hypot(out[i + 3], out[i + 4], out[i + 5]) - 1) < 0.001)
        }
    }
    for (const [i, h] of sides.entries()) {
      console.log(
        task.name,
        i ? 'left' : 'right',
        'mm',
        Object.fromEntries(Object.entries(h).map(([k, v]) => [k, v.toFixed(2)])),
      )
      assert.ok(h.peak > 1 && h.peak < 5 && h.change > (i ? 0.2 : 1))
      assert.ok(h.max > h.min + (i ? 0.05 : 0.4) && h.lag > 0.25 && h.lag <= 3)
    }
    if (task === bin) assert.ok(sides[0].touch > 0.5)
  })

test('shortening changes the outer palm only on the moving side, with mirrored gradients', () => {
  const s = new Float32Array(1088)
  s.set(still())
  s[1067] = 35
  const pos = [], nor = [], wrists = [], base = []
  for (const sign of [1, -1]) {
    wrists.push({ at: [0, 0, .2 * sign], k: 1 })
    for (const x of [-.019, .021]) {
      const point = [x, -.04, .19 * sign], normal = [0, 0, -sign]
      pos.push(...point)
      nor.push(...normal)
      base.push(...point, ...normal)
    }
  }
  const fit = bindHands({n:4, pos, nor, part:[1,1,1,1]}, wrists, 6)
  const rest = Float32Array.from(base)
  const normals = []
  for (let side = 0; side < 2; ++side) {
    s[1071] = s[1081] = 1
    s[1071 + 10 * side] = .90
    const model = handResponse(), out = rest.slice()
    const values = model.step(s, 0)
    assert.ok(values[96+side] > .24 && values[96+side] < .31)
    assert.equal(values[97-side], 0)
    fit.apply(rest, out, values)
    const i = 12 * side, sign = side ? 1 : -1
    assert.ok(sign * (out[i+2] - rest[i+2]) > .00024)
    normals.push(out.slice(i+3,i+6))
    assert.equal(out[i+8], rest[i+8])
    assert.equal(out[14-i], rest[14-i])
    s[1071 + 10 * side] = 1
    for (let k=0;k<24;k++) model.step(s, 1/60)
    assert.ok(values[96+side] < .00001)
  }
  assert.ok(Math.abs(normals[0][0]) > .001)
  assert.equal(normals[0][0], normals[1][0])
  assert.equal(normals[0][1], normals[1][1])
  assert.equal(normals[0][2], -normals[1][2])
})
