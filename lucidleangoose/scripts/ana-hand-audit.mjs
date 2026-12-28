// node scripts/ana-hand-audit.mjs — test the actual baked assets, WASM and palette together.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { Matrix4 } from 'three'
import { root, who } from './garments/figure-node.mjs'
import { startShapes } from '../src/engine/ana/start-body.js'
import { bodies } from './layers/body-fit.mjs'
import {
  ANA_BODY,
  BONE_INDEX,
  FINGERS,
  THUMB,
  carry,
  skinShapes,
} from '../src/engine/characters/skin-shapes.js'
import { boneIndex } from '../src/engine/characters/layer-rig.js'
import { readHeadSdf } from '../src/engine/characters/skin-shell.js'
import { person, range } from '../src/engine/characters/muscle-body/model.js'
import { musclePaths } from '../src/engine/characters/muscle-body/paths.js'
import { bones } from '../src/engine/characters/muscle-body/osteology.js'
const { matrices } = await import('../docs/studies/rummage/figure.js')
const { frames } = await import('../docs/studies/hands/hand-skin.js?v=7')
await frames()
const { FRAMES } = await import('../docs/studies/hands/hand-skin.js?v=7')
const bytes = (file) => readFileSync(new URL(file, root))
const sdf = (kind) => readHeadSdf(bytes('public/characters/ana-body-' + kind + '.bin'))
const hand = (b) => /^(palm|finger:\d+)$/.test(b.name)
const source = bodies.filter(hand),
  baked = (await sdf('bones')).bodies.filter(hand)
assert.equal(source.find((b) => b.name === 'palm').parts.length, 12)
assert.equal(new Set(source.flatMap((b) => b.parts.map((p) => p.n))).size, 27)
assert.equal(baked.length, 16)
const digits = [...FINGERS, THUMB],
  names = ['palm', ...digits.flatMap((d) => [1, 2, 3].map((i) => d.n + i))]
for (const [i, name] of names.entries()) {
  const key = i ? 'finger:' + i : 'palm'
  assert.ok(
    baked.some((b) => b.name === key && b.pair && b.count > 0),
    key,
  )
  assert.deepEqual(
    [0, 1].map((side) => boneIndex(key, side)),
    BONE_INDEX[name],
  )
}
// Check every nonzero association on the mirrored muscle cage, including wrist corners.
const { muscles, a } = await sdf('muscles')
const group = muscles.groups.find((g) => g.name === 'hand')
const corners = new Set(a.cell.slice(8 * group.first, 8 * (group.first + group.count)))
const pairs = new Map(names.map((n) => BONE_INDEX[n]))
for (const k of ['radius', 'ulna']) pairs.set(boneIndex(k), boneIndex(k, 1))
const used = new Set()
for (const i of corners)
  for (let j = 0; j < 4; j++)
    if (a.share[4 * i + j]) {
      const right = a.bone[8 * i + j]
      assert.equal(pairs.get(right), a.bone[8 * i + j + 4])
      used.add(right)
    }
assert.equal(used.size, pairs.size)
console.log(
  'Bone fields / hand muscle cells / corners / matched carrier pairs',
  baked.length,
  group.count,
  corners.size,
  used.size,
)
const reduced = bones().filter((p) => ['palm', 'finger', 'finger2', 'thumb'].includes(p.link))
const distal = musclePaths(person()).filter((p) => p.points.some((x) => x.body >= 4 && x.body <= 7))
console.log(
  'Reduced hand pieces and paths by side',
  [1, -1].map((s) => [
    reduced.filter((p) => p.side === s).length,
    distal.filter((p) => p.side === s).length,
  ]),
)

const {
  instance: { exports: w },
} = await WebAssembly.instantiate(bytes('docs/studies/hands/hands.wasm'), {})
w.hand_who(0)
const rest = Array.from({ length: 49 }, (_, i) => [0, 1, 2].map((j) => w.hand_rest(i, j)))
const sides = [0, 1],
  palms = [4, 33],
  first = [17, 34]
const read = () => {
  const offset = w.hand_state()
  return new Float32Array(w.memory.buffer, offset, 1193 + 68 * 37).slice()
}
const shapes = skinShapes({ ...ANA_BODY, uneven: 0 })
const diff = (p, q) => Math.hypot(...p.map((x, i) => x - q[i]))
const mm = (p) => Array.from(p, (x) => 1000 * x)
const frame = (s, i) => {
  const [x, y, z, a, b, c, d, e, f, g, h, k] = s.subarray(12 * i, 12 * i + 12)
  return new Matrix4().set(a, b, c, x, d, e, f, y, g, h, k, z, 0, 0, 0, 1)
}
const hands = (s) =>
  sides.map((t) => [frame(s, palms[t]), ...FRAMES.map((_, i) => frame(s, first[t] + i))])
const errors = sides.map(() => ({ jointMM: 0, segmentMM: 0, axisDeg: 0, stopDeg: 0, lineCount: 0 }))
function measure(s) {
  assert.ok(w.hand_ok() && s.every(Number.isFinite))
  const M = matrices(s, rest, hands(s), true)
  const parts = carry(startShapes(), M).limbs[1].parts
  for (const t of sides) {
    const e = errors[t],
      point = (i) => mm(s.slice(12 * i, 12 * i + 3))
    for (const [i, f] of FRAMES.entries()) {
      const d = digits[Math.floor(i / 3)],
        j = i % 3,
        link = first[t] + i
      const v = parts.find((p) => p.n === d.n + ' ' + (j + 1))[t ? 'w' : 'v']
      e.jointMM = Math.max(e.jointMM, diff(point(link), v.slice(0, 3)))
      const vector = v.slice(3, 6).map((x, k) => x - v[k])
      const negY = [4, 7, 10].map((k) => -s[12 * link + k])
      const cosine =
        vector.reduce((sum, x, k) => sum + x * negY[k], 0) / Math.hypot(...vector) / Math.hypot(...negY)
      e.axisDeg = Math.max(e.axisDeg, (Math.acos(Math.min(1, cosine)) * 180) / Math.PI)
      if (j < 2)
        e.segmentMM = Math.max(e.segmentMM, Math.abs(diff(point(link), point(link + 1)) - 1000 * f.long))
      assert.ok(Math.abs(d.long[j] - 1000 * f.long) < 0.051)
    }
    for (let j = 0; j < 23; j++) {
      const angle = s[956 + 23 * t + j]
      e.stopDeg = Math.max(e.stopDeg, w.hand_range(t, j, 0) - angle, angle - w.hand_range(t, j, 1))
    }
    for (let i = 0; i < 34; i++) {
      const o = 1193 + 37 * (34 * t + i)
      assert.ok(s[o] >= 2 && s[o] <= 12)
      for (let j = 0; j < s[o]; j++)
        assert.ok((1 - 2 * t) * s[o + 3 + 3 * j] > 0, 'line crossed midline')
    }
    e.lineCount = 34
  }
}
// Mirror a moving right hand once, then perturb only the left fingertip.
const s = read(),
  h = hands(s),
  flip = new Matrix4().makeScale(1, 1, -1)
h[1] = h[0].map((m) => flip.clone().multiply(m).multiply(flip))
const surface = () =>
  carry(shapes, matrices(s, rest, h, true)).limbs[1].parts.filter((p) => names.includes(p.bones[0]))
const original = surface()
for (const { n, t, v, w } of original) {
  const reverse = t === 's' ? [2, 5, 8, 11] : t === 'c' ? [2, 5] : [2, 6, 7]
  assert.ok(
    diff(
      v.map((x, i) => (reverse.includes(i) ? -x : x)),
      w,
    ) < 0.001,
    n,
  )
}
h[1][3].elements[12] += 0.005
const moved = surface()
assert.deepEqual(
  moved.map((p) => p.v),
  original.map((p) => p.v),
)
assert.ok(moved.some((p, i) => p.n === 'index 3' && diff(p.w, original[i].w) > 4.99))
console.log('Mirrored SDF primitives', original.length)
for (let p = 0; p < 8; p++) {
  w.hand_who(0)
  for (const t of sides) w.hand_pose(t, p)
  for (let i = 0; i < 20; i++) {
    w.hand_step(15)
    measure(read())
  }
}
console.log('Seconds per gesture', 300 * w.hand_dt(), 'Right / left', errors)
for (const e of errors) {
  // Rounded millimetre tables and finite-stiffness joint stops.
  assert.ok(e.jointMM < 0.3 && e.segmentMM < 0.002 && e.axisDeg < 0.05 && e.stopDeg < 0.5)
}

// Orchard uses the 17-link solver. Report distances to representative proxy
// hinges, separately from errors between corresponding joints in Hands.
const { pick } = await import('../src/engine/ana/pick.js')
const { digits: project } = await import('../docs/studies/rummage/figure.js')
// Match the isolated preview’s saved h03 policy. Do not change the WIP default.
const { policies } = await import('../src/engine/ana/skill-paths.js')
const previous = policies.pick
policies.pick = new URL('docs/people-body/rummage/checkpoints/orchard-paths-h03.pi', root).href
const orchard = await pick(who, { anatomical: true }).finally(() => {
  policies.pick = previous
})
orchard.start(0)
const proxy = [0, 0, 0]
const { readAna } = await import('../src/engine/ana/anatomy.js')
const model = person(),
  history = []
let correction = 0
for (let i = 0; i < 180; i++) {
  orchard.advance(1 / 30)
  const links = orchard.links.slice()
  const projected = project(links, orchard.rest)
  const visible = orchard.fingers
  const xyz = (m) => mm(m.elements.slice(12, 15))
  assert.deepEqual(orchard.links, links)
  assert.deepEqual(visible[1], projected[1])
  const metrics = []
  const point = (b, p) =>
    [0, 1, 2].map(
      (r) => links[12 * b + r] + p.reduce((acc, x, c) => acc + x * links[12 * b + 3 + 3 * r + c], 0),
    )
  const q = readAna({ links, muscles: orchard.muscles }, point).joints.map((j) => j.angle)
  const degrees = (x) => (x * 180) / Math.PI
  const limits = range(model, q, 9).map(degrees)
  for (const [n, j] of [1, 4, 14].entries()) {
    const o = (5 + n) * 12
    metrics.push(diff(xyz(visible[0][j]), mm(links.subarray(o, o + 3))))
    proxy[n] = Math.max(proxy[n], metrics[n])
  }
  const shift = Math.max(...visible[0].map((m, j) => diff(xyz(m), xyz(projected[0][j]))))
  correction = Math.max(correction, shift)
  history.push([...metrics, shift, degrees(q[9]), ...limits, degrees(q[8]), degrees(q[7])])
}
console.log('Orchard peak MCP to proxy hinge, index / middle / thumb (mm)', proxy)
console.log('Peak displacement of a visible joint from passive contact (mm)', correction)
const extent = (k) => [Math.min(...history.map((x) => x[k])), Math.max(...history.map((x) => x[k]))]
console.log('Deviation, flexion, pronation ranges (deg)', [4, 7, 8].map(extent))
console.log(
  'Frames within 3° of a deviation stop',
  history.filter((x) => Math.min(x[4] - x[5], x[6] - x[4]) <= 3).length,
)
console.log(
  'Peak deviation overshoot (deg)',
  Math.max(0, ...history.map((x) => Math.max(x[5] - x[4], x[4] - x[6]))),
)

if (process.argv.includes('--svg')) {
  const ink = '#102e3c',
    muted = '#4c6570',
    yellow = '#ac5509',
    blue = '#2861a6',
    green = '#01736e',
    purple = '#873c90'
  const lines = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 670" font-family="system-ui,sans-serif">',
    '<title>Orchard preview, right hand, trial 0. Finger offsets and wrist deviation over six seconds.</title>',
    '<rect width="900" height="670" rx="16" fill="#f6f8f6"/>',
  ]
  function label(x, y, text, size = 16, colour = ink, weight = 400, anchor = 'start') {
    lines.push(
      `<text x="${x}" y="${y}" font-weight="${weight}" fill="${colour}" font-size="${size}" text-anchor="${anchor}">${text}</text>`,
    )
  }
  const x = (i) => 88 + (128 * (i + 1)) / 30
  const top = (v) => 325 - v * 4.4,
    bottom = (v) => 504 - 3.4 * v
  function grid(y, ticks) {
    for (const v of ticks) {
      lines.push(`<path d="M88 ${y(v)}h768" stroke="${v === 0 ? '#9eb2b4' : '#d3ddde'}"/>`)
      label(70, y(v) + 5, v, 15, muted, 400, 'end')
    }
  }
  function trace(k, y, colour, dash = '') {
    const points = history.map((a, i) => x(i).toFixed(2) + ',' + y(a[k]).toFixed(2)).join(' ')
    lines.push(
      `<polyline stroke="${colour}" stroke-width="3" stroke-linejoin="round" stroke-dasharray="${dash || 'none'}" fill="none" points="${points}"/>`,
    )
  }
  label(38, 44, 'Orchard   /   Right hand', 28, ink, 700)
  label(856, 42, 'PREVIEW  ·  H03  /  TRIAL 0', 15, muted, 600, 'end')
  label(38, 88, 'Visible knuckle to solver hinge (mm)', 20, ink, 650)
  for (const [i, n] of ['Index', 'Middle', 'Thumb', 'Contact correction¹'].entries())
    label(
      [88, 242, 406, 572][i],
      118,
      n + '  ' + (proxy[i] ?? correction).toFixed(1),
      17,
      [blue, green, yellow, purple][i],
      600,
    )
  grid(top, [0, 10, 20, 30, 40])
  for (const [i, c] of [blue, green, yellow, purple].entries()) trace(i, top, c, i === 3 ? '6 5' : '')
  label(38, 362, 'Wrist deviation (degrees)', 20, ink, 650)
  label(856, 362, 'Dashed lines show the coupled limits', 16, muted, 500, 'end')
  grid(bottom, [-30, -15, 0, 15, 30])
  trace(5, bottom, muted, '6 5')
  trace(6, bottom, muted, '6 5')
  trace(4, bottom, green)
  for (let i = 0; i <= 6; i++) label(88 + i * 128, 636, i + ' s', 15, muted, 500, 'middle')
  label(
    38,
    660,
    '¹ Largest joint shift from passive apple contact per frame. Legend values are peaks.',
    15,
    muted,
  )
  lines.push('</svg>')
  writeFileSync(new URL('docs/people-body/ana-hand-audit.svg', root), lines.join('\n') + '\n')
}
