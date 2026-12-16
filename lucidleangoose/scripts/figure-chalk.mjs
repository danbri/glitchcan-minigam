// Draw a chalk plate directly from the SDF. No photographic input or browser.
// node scripts/figure-chalk.mjs surface out.png 1100
import { rgbPNG } from './figure-png.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { Ray, Vector3 } from 'three'
import { compileField } from '../src/engine/field-program.js'
import { intersectField, primitiveDistance } from '../src/engine/field-sample.js'
import { createArmLift } from '../src/engine/characters/arm-lift.js'
import { minJerk } from '../src/engine/characters/whole-body.js'
import { greeting } from './fields/greeting.mjs'
import { sitters } from './fields/sitters.mjs'

const [view = 'surface', file = '/tmp/greeting.png', height = '1100'] = process.argv.slice(2)
const motion = view === 'lift'
const H = Number(height), W = Math.round(H * (motion ? 2.7 : 1.48)), N = W * H
const { max, min, exp, sin, cos, abs, floor, round, hypot, PI } = Math
const clamp = x => max(0, min(1, x))
const smooth = v => clamp(v) ** 2 * (3 - 2 * clamp(v))
const load = name => compileField(JSON.parse(readFileSync('docs/studies/05-figures/' + name + '.json', 'utf8')))
const ink = new Float32Array(N), white = new Float32Array(N), red = new Float32Array(N)
let seed = 8012
function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}

function rule(x, y, dx, dy, amount) {
  const L = hypot(dx, dy), drift = random() * 8
  for (let i = 0; i < L; i += 0.7) {
    const t = i / L, wobble = 0.4 * sin(t * 9 + drift) + 0.16 * sin(t * 43)
    const u = round(x + dx * t + dy / L * wobble), v = round(y + dy * t - dx / L * wobble)
    if (u >= 0 && u < W && v >= 0 && v < H)
      ink[v * W + u] += amount * (0.14 + random()) * sin(PI * t)
  }
}

// Depth, normals and nearest material at every surface. Each inset has
// its own camera and uses a named subset of the same live geometry.
function draw({ model, keep, u, v, w, h, x, y, z, scale, yaw = 0, pitch = 0, fade = false }) {
  const visibleGroups = model.visibleGroups.filter(g => !keep || keep.test(g.shapes[0].layerId))
  const program = { visibleGroups }
  const a = yaw * PI / 180, b = pitch * PI / 180
  const front = new Vector3(sin(a) * cos(b), sin(b), cos(a) * cos(b))
  const across = new Vector3(cos(a), 0, -sin(a))
  const up = new Vector3().crossVectors(front, across)
  const centre = new Vector3(x, y, z).addScaledVector(front, 3)
  const ray = new Ray(new Vector3(), front.clone().negate())
  const width = round(w * W), high = round(h * H), count = width * high
  const ppm = H * scale, eps = 0.18 / ppm
  const depth = new Float32Array(count), light = new Float32Array(count), facing = new Float32Array(count)
  const pigment = new Float32Array(count), opacity = new Float32Array(count)
  for (let j = 0; j < high; j++) for (let i = 0; i < width; i++) {
    const k = j * width + i
    ray.origin.copy(centre).addScaledVector(across, (i - width / 2) / ppm).addScaledVector(up, (high / 2 - j) / ppm)
    const hit = intersectField(program, ray, { epsilon: eps })
    if (!hit) continue
    depth[k] = hit.distance * ppm
    const n = hit.normal, X = n.dot(across), Y = n.dot(up), Z = n.dot(front)
    light[k] = 0.49 * Z + 0.64 * Y - 0.59 * X
    facing[k] = Z
    let best = Infinity, paint
    for (const shape of hit.group.shapes) {
      const d = primitiveDistance(shape, hit.point)
      if (d < best) { best = d; paint = shape.color }
    }
    // Keep the ochre dissection wash. Separate lip, lid and skin values
    // in the umber range, where a single ink value erased small marks.
    const umber = clamp(1.34 - 0.68 * paint.x - 3.5 * paint.y)
    pigment[k] = paint.x > 0.8 && paint.z < 0.2 ? -0.5 : paint.x < 0.12 ? 1 : paint.y > 0.54 ? 0
      : paint.x < 0.39 ? umber : paint.y < 0.2 ? 0.56 : 0.31
    opacity[k] = fade ? smooth(min(i, width - i, j, high - j) / (H * 0.038)) : 1
  }
  const centreX = round(u * W - width / 2), centreY = round(v * H - high / 2)
  for (let j = 1; j < high - 1; j++) for (let i = 1; i < width - 1; i++) {
    const k = j * width + i, d = depth[k]
    if (!d) continue
    const r = j + centreY, c = i + centreX, p = r * W + c
    const strength = opacity[k]
    let outline = 0, shadow = 0
    for (const step of [-width, width, -1, 1]) {
      const near = depth[k + step]
      if (!near || abs(near - d) > 6) outline = 1
      else outline = max(outline, clamp((abs(near - d) - 1.4) * 0.24))
      for (const m of [3, 8, 15]) {
        const h = depth[k + m * step]
        if (h) shadow += clamp((d - h) / m - 0.43) * 0.068
      }
    }
    const val = light[k], shade = clamp(0.49 - val * 0.48 + shadow * 0.46)
    const tone = max(0, pigment[k])
    const scale = 1000 / H
    // Keep the paper fixed as the silhouette changes. Hash screen
    // position so the edge of the hand cannot reseed the entire page.
    if (motion) seed = Math.imul(p ^ (p >>> 9), 0x9e3779b1) >>> 0
    const tooth = random()
    const drift = sin(r * 0.049) * 0.74 + sin(c * 0.08) * 0.28 + (tooth - 0.5) * 0.87
    const hatch = max(0, sin((c * 0.81 + r * 1.33) * scale + drift + facing[k] * 2.4)) ** 4
    const cross = max(0, sin((c * 1.42 - r * 0.55) * scale + 1.6 * drift)) ** 5
    const strokes = hatch * smooth(shade * 1.7) * 0.32 + cross * smooth((shade - 0.36) * 2) * 0.32
    ink[p] += strength * (0.055 + 0.28 * tone + 0.5 * shade + strokes + outline * 0.4 + 0.17 * shadow) * (0.83 + tooth * 0.3)
    white[p] += strength * smooth((val - 0.52) * 2.1) * (1.05 - tone) * (0.44 + tooth * 0.52) * (1 - outline)
    red[p] = strength * (pigment[k] < 0 ? 2.3 : tone < 0.9 ? 0.79 : 0.12)
    if (outline && tooth > 0.6) ink[p + (tooth > 0.8 ? -1 : 1)] += 0.16 * strength
  }
}

const model = motion || view === 'proportions' ? null : load(view), m = H * 0.45
if (view === 'proportions') {
  const layer = process.argv[5] ?? 'surface'
  const scale = 0.46
  for (const y of [0, 0.5, 1, 1.5, 1.9])
    rule(0, H * (0.95 - scale * y), W, 0, y === 0 ? 0.65 : 0.1)
  for (const [i, adult] of sitters.entries()) {
    const u = (i + 0.5) / sitters.length
    const height = H * (0.95 - scale * adult.height)
    rule((u - 0.084) * W, height, W * 0.168, 0, 0.28)
    rule(u * W, height - H * 0.02, 0, H * 0.95 - height, 0.065)
    const field = compileField(greeting(layer, [adult]))
    draw({ model: field, u, v: 0.5, w: 0.25, h: 0.98, x: 0, y: 0.45 / scale,
      z: 0, scale, yaw: [-24, 14, -12, 22][i] })
  }
} else if (motion) {
  const t = Number(process.argv[5]) / 48
  if (!(t >= 0 && t <= 1)) throw Error('Choose a frame from 0 through 48')
  for (const i of [1, 2]) rule(W * i / 3, 0, 0, H, 0.21)
  for (const [i, name] of ['skeleton', 'muscle', 'surface'].entries()) {
    const doc = JSON.parse(readFileSync('docs/studies/05-figures/' + name + '.json', 'utf8'))
    const moving = compileField(doc)
    moving.update(createArmLift(doc.armLift).pose(minJerk(t)))
    draw({ model: moving, keep: /Salute_/, u: (i + 0.5) / 3, v: 0.5, w: 1 / 3, h: 0.99,
      x: -0.482, y: 1.31, z: 0.04, scale: 0.825, yaw: 164, pitch: 4, fade: true })
  }
  seed = 8012
} else if (process.argv.includes('--back')) {
  draw({ model, keep: /Salute_/, u: 0.5, v: 0.5, w: 0.98, h: 0.97,
    x: -0.325, y: 1.39, z: -0.031, scale: 1.925, yaw: 164, pitch: 5, fade: true })
} else {
  for (const y of [0, 0.85, 0.94, 1.38, 1.68, 1.82])
    rule(W * 0.225, H * 0.91 - y * m, W * 0.55, random() - 0.5, y ? 0.09 : 0.37)
  for (const x of [-0.33, 0.34]) rule(W / 2 + (x + 0.124) * m, H * 0.032, -0.8, H * 0.918, 0.089)
  for (const x of [-0.465, -0.195, 0.235, 0.399]) {
    for (let i = 0; i < 28; i++) {
      const l = (0.05 + random() * 0.36) * m
      rule(W / 2 + (x + 0.124) * m - 0.4 * l, H * 0.91 + (random() - 0.5) * 6, l, -random() * 4, 0.063)
    }
  }
  draw({ model, u: 0.5, v: 0.5, w: 0.56, h: 0.93, x: -0.124, y: 0.91, z: 0, scale: 0.45 })
  draw({ model, keep: /Salute_(ArmR|PalmR|FlexorsR)/, u: 0.13, v: 0.44, w: 0.209, h: 0.52,
    x: -0.809, y: 1.631, z: 0.15, scale: 1.3, yaw: 33, pitch: -5, fade: true })
  draw({ model, keep: /Rest_(LegL|ShankL|FootL)/, u: 0.851, v: 0.714, w: 0.252, h: 0.357,
    x: 0.405, y: 0.115, z: 0.031, scale: 1.1, yaw: 73, pitch: 13, fade: true })
  draw({ model, keep: /Rest_(LegR|ShankR|FatR)/, u: 0.837, v: 0.31, w: 0.202, h: 0.356,
    x: 0.245, y: 0.5, z: 0.19, scale: 1.0, yaw: 48, pitch: 4, fade: true })
}

// A deterministic warm laid paper, dark chalk, red earth and the high lights.
const rgb = Buffer.alloc(H * (3 * W + 1))
for (let j = 0; j < H; j++) {
  const grain = (random() - 0.5) * 1.7
  for (let i = 0; i < W; i++) {
    const k = j * W + i, p = k * 3 + j + 1
    const tooth = (random() + random() - 1) * 11
    const edge = hypot((i / W - 0.5) * 1.12, j / H - 0.46)
    const cloud = 2 * sin(i * 0.014 + j * 0.028) + 1.4 * cos(j * 0.044 - i * 0.032)
    const paper = tooth + grain + cloud - 32 * edge * edge + 0.95 * sin(j * 1.5)
    const a = 1 - exp(-1.74 * ink[k]), b = clamp(white[k])
    for (let c = 0; c < 3; c++) {
      const base = [239, 215, 175][c] + paper, pigment = [37 + 59 * red[k], 24 + 8 * red[k] + 37 * max(0, red[k] - 1), 20][c]
      rgb[p + c] = min(255, max(0, round((base + (pigment - base) * a) * (1 - b) + [255, 248, 223][c] * b)))
    }
  }
}
writeFileSync(file, rgbPNG(rgb, W, H))
