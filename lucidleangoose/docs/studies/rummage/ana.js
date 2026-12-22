// Ana reaches into the bin. The physics, her senses and her network are rummage/src/d3 as WebAssembly (rummage/ana-bin); the picture is her
// existing dressed mesh, moved by the solved links. The mesh code follows ../ana-push/ana.js. Record: docs/people-body/rummage-ana.md
import * as T from '../../../../trees/vendor/three.module.min.js'
import { BONES, spread, turn } from './twist.js?v=1'
const $ = s => document.querySelector(s), says = $('#says'), canvas = $('#world'), stage = $('#stage')
const NB = 17, NM = 62, LINKS = 24, ACT = 228, OBJ = 290, SEEN = 338, TOUCH = 818, FEET = 829, HITS = 840, FLOOR = .082, SHAPE = [-49, .957, 1.045, .948, .94, 1.035, .95, 1.055, .965, .942, 1.045] // scripts/heath-presets.mjs, ana
const [PELVIS, CHEST, UPPER, FORE, PALM, LUPPER, LFORE, RTHIGH, LTHIGH, HEAD] = [0, 1, 2, 3, 4, 8, 9, 10, 13, 16]
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t

// Her proportions in the rest pose: `proportions` in scripts/heath-human.mjs, without the tissue layers.
function fit(x, y, z, arms) {
  const [sh, reach, wide, hip, waist, ribs, leg, arm, cheek, jawW, noseL] = SHAPE, up = sh * .001
  const chest = step(1.02, 1.33, y), hips = step(.47, .86, y), crown = step(1.405, 1.53, y), belt = step(.765, .982, y) * (1 - step(1.05, 1.29, y)), girth = mix(1, leg, step(.116, .292, y))
  const side = Math.sign(z), face = mix(cheek, jawW, 1 - step(1.51, 1.61, y)), nose = step(.047, .106, x) * (1 - step(.018, .054, Math.abs(z)))
  const width = mix(mix(hip, wide, chest), face, crown), depth = mix(mix(hip, ribs, chest), mix(1, noseL, nose), crown)
  let bx = x * mix(girth, depth, hips), by = y + up * step(.9, 1.345, y), bz = z * mix(1, width, hips)
  bx += x * belt * (waist - hip) * mix(.5, 1.32, step(-.08, .08, x)); bz += z * belt * (waist - hip) * .72 + (z - side * .087) * (girth - 1) * (1 - hips)
  const s = mix(1, arm, step(.8, 1.19, y)), off = (wide - 1) * .215 + Math.max(0, waist - wide) * .089
  return [mix(bx, (x + .021) * s - .021, arms), mix(by, 1.346 + up + (y - 1.346) * reach, arms), mix(bz, z + side * off + (z - side * .215) * (s - 1), arms)]
}


// The mesh has a straight open hand with no finger bones. Here its parts get the links of the simulated hand: index; middle with ring and
// little finger; thumb. The thumb of the mesh is turned once at rest to the place of the simulated thumb, and the fingers move about 1 to 2 cm sideways, as there.
const digits = (x, y) => x > .012 - step(.70, .76, y) * .004 && y < .768 ? [7, 1 - step(.735, .768, y)] : y < .74 ? [x > -.030 ? 5 : 6, 1 - step(.700, .738, y)] : [5, 0]
function hand(p, x, y) {
  const [b, k] = digits(x, y); if (!k) return p; const r = rest[b], sub = (a, c) => a.map((v, i) => v - c[i])
  if (b === 7) { // mesh thumb axis to simulated thumb axis
    const base = fit(.014, .752, .215, 1), tip = fit(.036, .676, .203, 1), from = new T.Vector3(...sub(tip, base)), to = new T.Vector3(0, -.0764, .0222), q = new T.Quaternion().setFromUnitVectors(from.clone().normalize(), to.clone().normalize())
    const v = new T.Vector3(...sub(p, base)).applyQuaternion(q).multiplyScalar(to.length() / from.length()); return p.map((c, i) => mix(c, r[i] - (i === 1 ? FLOOR : 0) + v.getComponent(i), k)) }
  // The curled fingers of the mesh move sideways, so that their middle line lies on the simulated finger.
  const Y = [.62, .635, .65, .665, .68, .70, .74], Z = [.178, .184, .193, .209, .218, .220, .225]; let n = 0; while (n < 5 && y > Y[n + 1]) n++; const line = fit(x, y, mix(Z[n], Z[n + 1], Math.min(1, Math.max(0, (y - Y[n]) / (Y[n + 1] - Y[n])))), 1)[2]
  return [p[0], p[1], p[2] + k * (r[2] - Math.max(0, r[1] - FLOOR - .042 - p[1]) * .78 - line)]
}

let w, state, was, now_, mesh, muscles, dots, scene, camera, gl, rest = [], bin, things = [], ghost
const view = { yaw: -.95, pitch: .22, far: 2.9 }
async function human() {
  const r = await fetch('../picture-house/heath-human-F.bin?v=c706c1d9'); if (!r.ok) throw Error('mesh')
  const data = await r.arrayBuffer(), d = new DataView(data), n = d.getUint32(4, true), m = d.getUint32(8, true)
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), bone = new Uint8Array(n * 6), wt = new Float32Array(n * 6)
  const half = T.DataUtils.fromHalfFloat
  for (let i = 0, o = 16; i < n; i++, o += 24) {
    const x = d.getInt16(o, true) / 1e4, y = d.getInt16(o + 2, true) / 1e4, z = d.getInt16(o + 4, true) / 1e4, right = d.getInt16(o + 6, true) > 0
    const l = k => d.getUint8(o + 16 + k) / 255, [thigh, shin, foot, upper, fore] = [0, 1, 2, 3, 4].map(l), arms = Math.min(1, upper + fore)
    const palm = right && arms > .5, p = palm ? hand(fit(x, y, z, arms), x, y) : fit(x, y, z, arms); for (let k = 0; k < 3; k++) { pos[3 * i + k] = p[k]; nor[3 * i + k] = d.getInt8(o + 8 + k) / 127 } pos[3 * i + 1] += FLOOR
    uv[2 * i] = half(d.getUint16(o + 12, true)); uv[2 * i + 1] = half(d.getUint16(o + 14, true))
    // The mesh has one trunk and one forearm with hand. The new body splits them at the lower back, the neck and the wrist.
    const trunk = Math.max(0, 1 - thigh - shin - foot - upper - fore), head = step(1.405, 1.506, y), low = 1 - step(.93, 1.09, y), wrist = right ? 1 - step(rest[PALM][1] - .02, rest[PALM][1] + .035, pos[3 * i + 1]) : 0
    const [which, digit] = palm ? digits(x, y) : [5, 0]
    const leg = right ? RTHIGH : LTHIGH, all = [[PELVIS, trunk * low], [CHEST, trunk * (1 - low) * (1 - head)], [HEAD, trunk * head], [leg, thigh], [leg + 1, shin], [leg + 2, foot], ...spread(right ? UPPER : LUPPER, upper, pos[3 * i + 1], rest[UPPER][1], rest[FORE][1]), ...spread(right ? FORE : LFORE, fore * (1 - wrist), pos[3 * i + 1], rest[FORE][1], rest[PALM][1]), [PALM, fore * wrist * (1 - digit)], [which, fore * wrist * digit]].filter(a => a[1] > .002).sort((a, b) => b[1] - a[1]).slice(0, 6)
    const sum = all.reduce((a, b) => a + b[1], 0); all.forEach(([b, v], k) => { bone[6 * i + k] = b; wt[6 * i + k] = v / sum })
  }
  const index = new Uint32Array(data.slice(16 + n * 24, 16 + n * 24 + m * 4)); let o = 16 + n * 24 + m * 4; const size = d.getUint32(o, true)
  const bitmap = await createImageBitmap(new Blob([new Uint8Array(data, o + 4, size)])), map = new T.Texture(bitmap); map.flipY = false; map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(index, 1))
  mesh = new T.Mesh(g, new T.MeshStandardMaterial({ map, roughness: .78, side: T.DoubleSide, alphaTest: .4 })); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData = { pos, nor, bone, wt, n }; scene.add(mesh)
}
const M = new Float32Array(BONES * 12)
function skin() {
  for (let b = 0; b < NB; b++) { const o = LINKS + 12 * b, r = rest[b]; for (let i = 0; i < 3; i++) { const a = state[o + 3 + 3 * i], c = state[o + 4 + 3 * i], e = state[o + 5 + 3 * i]; M.set([a, c, e, state[o + i] - a * r[0] - c * r[1] - e * r[2]], 12 * b + 4 * i) } }
  turn(M, b => state.subarray(LINKS + 12 * b + 3, LINKS + 12 * b + 12), b => rest[b])
  const { pos, nor, bone, wt, n } = mesh.userData, P = mesh.geometry.attributes.position.array, N = mesh.geometry.attributes.normal.array
  for (let i = 0; i < n; i++) { const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2], u = nor[3 * i], v = nor[3 * i + 1], q = nor[3 * i + 2]
    for (let k = 0; k < 3; k++) { let p = 0, s = 0; for (let j = 6 * i; j < 6 * i + 6 && wt[j]; j++) { const m = 12 * bone[j] + 4 * k, f = wt[j]; p += f * (M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]); s += f * (M[m] * u + M[m + 1] * v + M[m + 2] * q) } P[3 * i + k] = p; N[3 * i + k] = s } }
  mesh.geometry.attributes.position.needsUpdate = mesh.geometry.attributes.normal.needsUpdate = true
}

const place = (b, p) => { const o = LINKS + 12 * b; return new T.Vector3(...[0, 1, 2].map(i => state[o + i] + state[o + 3 + 3 * i] * p[0] + state[o + 4 + 3 * i] * p[1] + state[o + 5 + 3 * i] * p[2])) }
// Joint of each of the 31 pairs (order of `hinge` in body.rs), its segment in the link frame, and where the pair of lines sits.
const PAIRS = [...Array(3).fill([CHEST, .26]), ...Array(3).fill([UPPER, -.24]), [FORE - 0, -.2], [FORE, -.2], [PALM, -.07], [PALM, -.07], [5, -.05], [6, -.05], [7, -.04], ...Array(3).fill([LUPPER, -.24]), [LFORE, -.2], ...Array(3).fill([RTHIGH, -.38]), [RTHIGH + 1, -.33], ...Array(2).fill([RTHIGH + 2, -.05]), ...Array(3).fill([LTHIGH, -.38]), [LTHIGH + 1, -.33], ...Array(2).fill([LTHIGH + 2, -.05]), [HEAD, .13], [HEAD, .13]]
const axisY = new T.Vector3(0, 1, 0), seen = {}
function drawMuscles() {
  muscles.visible = !!seen.on; if (!seen.on) return; const count = {}; let k = 0
  PAIRS.forEach(([b, l], j) => { const c = count[b] = (count[b] ?? -1) + 1, big = Math.abs(l) > .15 ? .034 : .014
    for (const s of [0, 1]) { const u = Math.min(1, state[ACT + 2 * j + s]), a = c * 1.05 + s * Math.PI, off = [Math.cos(a) * big, 0, Math.sin(a) * big], A = place(b, [off[0], l * .08, off[2]]), B = place(b, [off[0], l * .95, off[2]]), m = muscles.children[k++], d = B.clone().sub(A)
      m.position.copy(A).addScaledVector(d, .5); m.scale.set(.002 + .011 * u, d.length(), .002 + .011 * u); m.quaternion.setFromUnitVectors(axisY, d.normalize()); m.material.opacity = .35 + .65 * u } })
}

function box(size, at, material) { const m = new T.Mesh(new T.BoxGeometry(...size), material); m.position.set(...at); m.castShadow = m.receiveShadow = true; return m }
function build() {
  gl = new T.WebGLRenderer({ canvas, antialias: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping
  scene = new T.Scene(); scene.background = new T.Color('#1b383b'); scene.fog = new T.Fog('#1b383b', 6, 16); camera = new T.PerspectiveCamera(34, 1, .05, 40)
  scene.add(new T.HemisphereLight('#dff3ff', '#54463a', 1.5)); const sun = new T.DirectionalLight('#fff0db', 2.7); sun.position.set(1.4, 4.5, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.8, right: 1.8, top: 2, bottom: -2, near: .5, far: 10 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(sun)
  const floor = new T.Mesh(new T.CircleGeometry(16, 64), new T.MeshStandardMaterial({ color: '#4d6f6c', roughness: .95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); const grid = new T.GridHelper(12, 24, '#a7cfc6', '#7ea59f'); grid.position.y = .001; grid.material.transparent = true; grid.material.opacity = .28; scene.add(grid)
  muscles = new T.Group(); const rod = new T.CylinderGeometry(1, 1, 1, 8); for (let i = 0; i < NM; i++) { const m = new T.Mesh(rod, new T.MeshBasicMaterial({ color: i % 2 ? '#62b8ff' : '#ff5d4d', transparent: true, depthTest: false })); m.renderOrder = 2; muscles.add(m) } scene.add(muscles)
  dots = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: '#ffa53c', depthTest: false, transparent: true, opacity: .85 }), 48); dots.frustumCulled = false; dots.renderOrder = 3; scene.add(dots)
  bin = new T.Group(); scene.add(bin)
  const flesh = new T.MeshStandardMaterial({ color: '#f1e3b0', roughness: .7 }), skinRed = new T.MeshStandardMaterial({ color: '#c0302a', roughness: .45 }), core = new T.Group(), waist = new T.Mesh(new T.CapsuleGeometry(.009, .04, 6, 14), flesh); waist.rotation.z = Math.PI / 2; core.add(waist)
  for (const x of [-.02, .02]) { const e = new T.Mesh(new T.SphereGeometry(.016, 18, 12), skinRed); e.position.x = x; core.add(e) } const balls = [0, 1].map(() => new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: .95, flatShading: true })))
  things = [core, ...balls]; for (const t of things) { t.traverse(m => { m.castShadow = m.receiveShadow = true }); t.matrixAutoUpdate = false; scene.add(t) }
  ghost = new T.Mesh(new T.TorusGeometry(.03, .003, 8, 32), new T.MeshBasicMaterial({ color: '#9ae7d8', depthTest: false, transparent: true, opacity: .9 })); ghost.renderOrder = 4; scene.add(ghost)
}
function makeBin() {
  const [near, side, wide, span, depth, rim] = state.slice(8, 14), t = .012, lo = rim - depth, z0 = side - span / 2, H = depth + t; bin.clear()
  const wall = new T.MeshStandardMaterial({ color: '#3f8f86', roughness: .55, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false }), base = new T.MeshStandardMaterial({ color: '#2f6f68', roughness: .7 })
  bin.add(box([wide, .012, span], [near + wide / 2, lo - .006, side], base)); for (const x of [near - t / 2, near + wide + t / 2]) bin.add(box([t, H, span + 2 * t], [x, lo + H / 2 - t, side], wall)); for (const z of [z0 - t / 2, z0 + span + t / 2]) bin.add(box([wide, H, t], [near + wide / 2, lo + H / 2 - t, z], wall))
  for (const x of [near - t / 2, near + wide + t / 2]) bin.add(box([t + .004, .012, span + 2 * t + .004], [x, rim, side], base)); for (const z of [z0 - t / 2, z0 + span + t / 2]) bin.add(box([wide, .012, t + .004], [near + wide / 2, rim, z], base))
  for (const x of [near + .03, near + wide - .03]) for (const z of [z0 + .03, z0 + span - .03]) bin.add(box([.02, lo - .012, .02], [x, (lo - .012) / 2, z], base)) // legs: picture only
}
const aim = new T.Vector3(.2, .85, .05), mat = new T.Matrix4()
function draw() {
  const W = stage.clientWidth, H = stage.clientHeight; if (canvas.dataset.size !== W + 'x' + H) { gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); canvas.dataset.size = W + 'x' + H }
  skin(); drawMuscles(); mesh.material.transparent = !!seen.on; mesh.material.opacity = seen.on ? .45 : 1
  const n = state[6]; dots.visible = !!seen.on; dots.count = n; for (let i = 0; i < n; i++) { const o = HITS + 4 * i, r = .004 + .0011 * Math.sqrt(state[o + 3]); mat.makeScale(r, r, r).setPosition(state[o], state[o + 1], state[o + 2]); dots.setMatrixAt(i, mat) } dots.instanceMatrix.needsUpdate = true
  things.forEach((t, i) => { const o = OBJ + 16 * i, q = state, s = i ? q[o + 12] : 1; t.visible = i < state[5]; t.matrix.set(q[o + 3] * s, q[o + 4] * s, q[o + 5] * s, q[o], q[o + 6] * s, q[o + 7] * s, q[o + 8] * s, q[o + 1], q[o + 9] * s, q[o + 10] * s, q[o + 11] * s, q[o + 2], 0, 0, 0, 1); if (i) t.material.color.setRGB(q[o + 13], q[o + 14], q[o + 15], T.SRGBColorSpace) })
  ghost.visible = !!seen.mind && mode < 2; ghost.position.set(state[14], state[15], state[16]); ghost.quaternion.copy(camera.quaternion)
  const c = place(PELVIS, [0, 0, 0]), low = state[2] > 0, k = place(CHEST, [0, .2, 0]); aim.lerp(low ? new T.Vector3((c.x + k.x) / 2, .3, (c.z + k.z) / 2) : new T.Vector3(c.x + .22, Math.max(.35, c.y * .9), c.z + .05), .06); const l = view.far * Math.max(1.12, .98 / camera.aspect)
  camera.position.set(aim.x + l * Math.cos(view.pitch) * Math.cos(view.yaw), Math.max(.08, aim.y + l * Math.sin(view.pitch)), aim.z - l * Math.cos(view.pitch) * Math.sin(view.yaw)); camera.lookAt(aim); gl.render(scene, camera)
}
// The wide retina (rummage/src/d3/eye.rs): 20 rings and 24 sectors. #field is the whole field, fixed to her head, so the bright centre moves when her
// eyes move. #fovea is the centre, 12 degrees to each side. Yellow: red pops. White dots: her attention.
const RING = [...Array(21)].map((_, k) => .0061 * (1.7453 / .0061) ** (k / 20)), mid = RING.slice(0, 20).map((a, k) => ((k ? a : 0) + RING[k + 1]) / 2)
const inField = (e, a) => e < 1 / Math.hypot(Math.cos(a) / 1.7453, Math.sin(a) / (Math.sin(a) > 0 ? 1.0472 : 1.309))
function retina(id, s, span, dx, dy) {
  const c = $(id), g = c.getContext('2d'), W = c.width, H = c.height, im = g.createImageData(W, H), k = 2 * span / W
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x + .5 - W / 2) * k - dx, v = (H / 2 - y - .5) * k + dy, e = Math.hypot(u, v), a = (Math.atan2(v, u) + 2 * Math.PI) % (2 * Math.PI), sect = Math.min(23, Math.floor(a / Math.PI * 12)), ring = e < RING[1] ? 0 : Math.floor(Math.log(e / .0061) / Math.log(1.7453 / .0061) * 20)
    if (ring > 19 || !inField(mid[ring], (sect + .5) * Math.PI / 12)) continue; const i = 8 + 3 * (24 * ring + sect), l = s[i] / 3 + .33, d = (s[i + 1] + .4) / 4, p = Math.min(1, s[i + 2]); im.data.set([l + .4 * d + .5 * p, l - .6 * d + .6 * p, l - .6 * d - .1 * p, 1].map(v => 255 * Math.min(1, Math.max(0, v))), 4 * (y * W + x)) }
  g.putImageData(im, 0, 0); g.fillStyle = '#fff'; for (let p = 0; p < 40; p++) { const w = s[1448 + p]; if (w < .06) continue; const b = Math.floor(p / 8), e = ((b ? RING[4 * b] : 0) + RING[4 * b + 4]) / 2, a = (p % 8 + .5) * Math.PI / 4; g.beginPath(); g.arc(W / 2 + (e * Math.cos(a) + dx) / k, H / 2 - (e * Math.sin(a) - dy) / k, 1 + 3 * Math.sqrt(w), 0, 7); g.fill() }
  if (dx || dy || span > 1) { g.strokeStyle = s[3] > 0 ? '#ffd23c' : '#9ae7d8'; g.lineWidth = 1.5; g.beginPath(); g.arc(W / 2 + dx / k, H / 2 + dy / k, .21 / k, 0, 7); g.stroke() }
}
// The two old images, for the script and for a network with the old eyes: brightness and redness, wide field and narrow field.
const eyes = [['#wide', 8, 6, 0], ['#narrow', 16, 12, 48]]
function drawSight() { const s = new Float32Array(w.memory.buffer, w.bin_sight(), 1488), on = s[0] > 0; $('#field').hidden = $('#fovea').hidden = !on; $('#wide').hidden = $('#narrow').hidden = on; if (on) { retina('#field', s, 2.44, s[1], s[2] - .35); retina('#fovea', s, .21, 0, 0); return }
  for (const [id, W, H, at] of eyes) { const g = $(id).getContext('2d'), im = g.createImageData(W, H); for (let k = 0; k < W * H; k++) { const i = SEEN + 2 * (at + k), l = now_[i] / 3 + .33, d = (now_[i + 1] + .4) / 4; im.data.set([l + .4 * d, l - .6 * d, l - .6 * d, 1].map(v => 255 * Math.min(1, Math.max(0, v))), 4 * k) } g.putImageData(im, 0, 0) } }
const ZONES = ['index finger', 'index tip', 'middle finger', 'middle tip', 'thumb', 'thumb tip', 'palm', 'forearm', 'upper arm', 'trunk or head', 'legs']
let mode = 0, seed = 1, said = ''
function tell() {
  if (odds.open) return
  const s = now_, name = ['Practised', 'Script', 'Reflex only'][mode], what = !s[7] ? 'The calculation failed' : s[2] ? 'She fell' : s[1] ? 'She has it' : s[3] ? 'Holding the core' : s[0] >= 11.9 ? 'Time is up' : s[0] < .4 ? 'Standing' : 'Reaching', feel = ZONES.filter((_, i) => s[TOUCH + i] > .25)
  const left = Math.round(s.slice(FEET + 4, FEET + 8).reduce((a, b) => a + b, 0) / 10) * 10, right = Math.round(s.slice(FEET, FEET + 4).reduce((a, b) => a + b, 0) / 10) * 10, line = `${name} · ${s[0].toFixed(0)} s`
  if (what + line !== said) { said = what + line; says.replaceChildren(what, Object.assign(document.createElement('small'), { textContent: line })) }
  $('#feel').textContent = s[2] ? 'The trial is lost. Her arms, chin and knees protect her by a designed reflex, not by practice.' : `Left foot ${left} N, right foot ${right} N. ` + (feel.length ? `Touch: ${feel.join(', ')}.` : 'No touch on her hand.')
}
const fetchState = () => { const at = w.bin_state(); return new Float32Array(w.memory.buffer, at, 1040).slice() } // the call can move the memory
let owed = 0, last = 0, clock = 0
// Her chances: the cube loads only when it is opened, and the bin waits while it is open.
const odds = { open: false, at: () => [+$('#strength').value, +$('#rim').value, +$('#junk').value], who: () => ['practised', 'script'][mode], show() {}, mark() {} }
async function openOdds() {
  odds.open = !odds.open; $('#odds').setAttribute('aria-pressed', odds.open); $('#cube').hidden = $('#chances').hidden = !odds.open; canvas.hidden = $('#eyes').hidden = odds.open; if (!odds.open) { said = ''; return tell() } if (odds.cube) { odds.cube.paint(); return odds.show() }
  if (odds.busy) return; odds.busy = true; says.textContent = 'Loading her chances'
  try {
    const [{ cube, chart, HARD, EVEN, EASY }, data] = await Promise.all([import('./ana-chances.js?v=1'), fetch('ana-chances.json?v=1').then(r => { if (!r.ok) throw Error(r.status); return r.json() })]), map = odds.map = chart(data), pct = x => Math.round(100 * x) + '%'
    const choose = (s, h, r) => { $('#strength').value = s; $('#rim').value = h; $('#junk').value = r; show(); fresh(); odds.mark() }
    odds.cube = await cube($('#cube'), map, choose); $('#legend span').style.background = `linear-gradient(90deg,${HARD},${EVEN},${EASY})`
    odds.mark = () => { const w = odds.who(), a = odds.at(); odds.cube.mark(...a); if (!odds.open) return; const set = `strength ${pct(a[0])}, bin ${a[1].toFixed(2)} m, rubbish ${a[2]}`; if (!w) { says.replaceChildren('No map for the reflex alone', Object.assign(document.createElement('small'), { textContent: 'Choose Practised or Script' })); return } const p = map.chance(w, ...a), [lo, hi] = map.range(p)
      says.replaceChildren(`${pct(p)} chance to win`, Object.assign(document.createElement('small'), { textContent: `95% range ${pct(lo)} to ${pct(hi)} · falls ${pct(map.chance(w, ...a, 1))} · ${set}` })) }
    odds.show = () => { const w = odds.who(); if (w) odds.cube.show(w); odds.mark(); if (!w) return
      $('#how').textContent = `${w === 'script' ? 'Script' : 'Practised network'}: ${data.tries} tries at each of 363 settings, each with a different bin place, core place and noise. The same tries were used at each setting and for both controllers. Between the measured settings the map is calculated.` + (odds.old && w !== 'script' ? ' This map was measured with an earlier network than the one on this page.' : '')
      $('#tables').replaceChildren(...[0, 1, 2].map(r => { const t = document.createElement('table'); t.createCaption().textContent = `Rubbish ${r}: wins in %, bin height (m) down, strength (%) across`; const row = (h, v) => { const l = t.insertRow(); for (const x of [h, ...v]) { const c = document.createElement(x === h || h === '' ? 'th' : 'td'); c.textContent = x; l.append(c) } }; const n = [...Array(11).keys()]; row('', n.map(i => 50 + 10 * i)); for (const j of n) row((.55 + .025 * j).toFixed(3), n.map(i => Math.round(100 * data[w][i + 11 * j + 121 * r][0] / data.tries))); return t })) }
    for (const b of document.querySelectorAll('[data-goal]')) b.onclick = () => choose(...map.find(odds.who() ?? 'practised', +b.dataset.goal))
    let h = 0xcbf29ce484222325n; for (const x of odds.net) h = (h ^ BigInt(x)) * 0x100000001b3n & 0xffffffffffffffffn; odds.old = h.toString(16).padStart(16, '0') !== data.policy_fnv
    odds.show()
  } catch (e) { console.error(e); says.textContent = 'The map could not load.' } finally { odds.busy = false }
}
$('#odds').onclick = openOdds; $('#play').onclick = () => { openOdds(); seed++; fresh() }
function fresh() { w.bin_new(mode, seed, +$('#rim').value, +$('#strength').value, +$('#junk').value, +$('#sense').value); was = now_ = state = fetchState(); owed = 0; makeBin(); tell(); drawSight() }
function blend(t) { state = now_.slice(); for (let i = LINKS; i < SEEN; i++) state[i] = mix(was[i], now_[i], t) }
function frame(at) { requestAnimationFrame(frame); if (odds.open) { last = at; return } const dt = Math.min(.1, (at - last) / 1000 || 0); last = at; owed += dt * (seen.slow ? .25 : 1) * 30; let n = Math.min(3, Math.floor(owed)); owed -= Math.floor(owed); while (n-- > 0) { was = now_; w.bin_step(); now_ = fetchState() } blend(owed); draw(); if ((clock += dt) > .1) { clock = 0; tell(); drawSight() } }
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => { mode = +b.dataset.mode; for (const c of document.querySelectorAll('[data-mode]')) c.setAttribute('aria-pressed', c === b); fresh(); odds.show() }
$('#again').onclick = fresh; $('#next').onclick = () => { seed++; fresh() }; const shove = () => w.bin_push(-Math.cos(view.yaw) * 6, Math.sin(view.yaw) * 6); $('#push').onclick = shove
for (const [id, k] of [['muscles', 'on'], ['mind', 'mind'], ['slow', 'slow']]) $('#' + id).onclick = e => { seen[k] = !seen[k]; e.currentTarget.setAttribute('aria-pressed', seen[k]) }
const show = () => { odds.mark(); $('#rim').nextElementSibling.value = (+$('#rim').value).toFixed(2) + ' m'; $('#strength').nextElementSibling.value = Math.round($('#strength').value * 100) + '%'; $('#junk').nextElementSibling.value = $('#junk').value }; show()
$('#rim').oninput = $('#junk').oninput = () => { show(); fresh() }; $('#strength').oninput = () => { show(); w.bin_strength(+$('#strength').value) }; $('#sense').onchange = () => w.bin_sense(+$('#sense').value)
// One pointer turns, two zoom.
const touch = new Map(); let gap = 0
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); gap = 0 }
canvas.onpointermove = e => { const p = touch.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; touch.set(e.pointerId, [e.clientX, e.clientY])
  if (touch.size === 1) { view.yaw -= dx * .008; view.pitch = Math.min(1.35, Math.max(-.12, view.pitch + dy * .006)) } else { const [a, b] = [...touch.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) view.far = Math.min(7, Math.max(.6, view.far * gap / g)); gap = g } }
canvas.onpointerup = canvas.onpointercancel = e => { touch.delete(e.pointerId); gap = 0 }
canvas.addEventListener('wheel', e => { e.preventDefault(); view.far = Math.min(7, Math.max(.6, view.far * Math.exp(e.deltaY * .001))) }, { passive: false })
try {
  const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.arrayBuffer() }, [code, net] = await Promise.all([get('ana.wasm?v=2'), get('ana-policy.bin?v=3')])
  w = (await WebAssembly.instantiate(code, {})).instance.exports; const room = w.bin_room(net.byteLength); new Uint8Array(w.memory.buffer, room, net.byteLength).set(new Uint8Array(net)); w.bin_learned(); odds.net = new Uint8Array(net); rest = Array.from({ length: NB }, (_, b) => [0, 1, 2].map(k => w.bin_rest(b, k)))
  build(); fresh(); await human(); window.__ana = { w, view, seen, state: () => now_ }; requestAnimationFrame(frame)
} catch (e) { console.error(e); says.textContent = 'This page could not start. It needs WebGL and WebAssembly.' }
