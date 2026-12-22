// Ana reaches into the bin. The physics, her senses and her network are rummage/src/d3 as WebAssembly (rummage/ana-bin); the picture is her
// existing dressed mesh, moved by the solved links. The mesh code follows ../ana-push/ana.js. Record: docs/people-body/rummage-ana.md
import * as T from '../../../../trees/vendor/three.module.min.js'
import { NB, figure, mix, skin } from './figure.js?v=4'
import { PEOPLE } from './people.js?v=3'
import { bodyFace } from '../faces/body.js?v=10'
const $ = s => document.querySelector(s), says = $('#says'), canvas = $('#world'), stage = $('#stage')
const NM = 62, LINKS = 24, ACT = 228, OBJ = 290, SEEN = 338, TOUCH = 818, FEET = 829, HITS = 840
const [PELVIS, CHEST, UPPER, FORE, PALM, LUPPER, LFORE, RTHIGH, LTHIGH, HEAD] = [0, 1, 2, 3, 4, 8, 9, 10, 13, 16]
// The solver works in the units of the body; `world` holds everything that it moves, and its scale is the size of the person.
let who = PEOPLE[0], world, w, state, was, now_, mesh, muscles, dots, scene, camera, gl, rest = [], bin, things = [], ghost
const view = { yaw: -.95, pitch: .22, far: 2.9 }
let face = null, faceAt = 0
async function human() { const m = await figure(who, rest), f = await bodyFace(m, who, rest).catch(e => { console.error(e); return null }); face = f; if (mesh) { world.remove(mesh); mesh.geometry.dispose() } mesh = m; world.add(mesh) }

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
  scene.add(new T.HemisphereLight('#e9f1f4', '#a08b7c', 2.1)); const sun = new T.DirectionalLight('#fff0db', 2.7); sun.position.set(1.4, 4.5, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.8, right: 1.8, top: 2, bottom: -2, near: .5, far: 10 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(sun)
  const floor = new T.Mesh(new T.CircleGeometry(16, 64), new T.MeshStandardMaterial({ color: '#4d6f6c', roughness: .95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); const grid = new T.GridHelper(12, 24, '#a7cfc6', '#7ea59f'); grid.position.y = .001; grid.material.transparent = true; grid.material.opacity = .28; scene.add(grid)
  world = new T.Group(); scene.add(world); muscles = new T.Group(); const rod = new T.CylinderGeometry(1, 1, 1, 8); for (let i = 0; i < NM; i++) { const m = new T.Mesh(rod, new T.MeshBasicMaterial({ color: i % 2 ? '#62b8ff' : '#ff5d4d', transparent: true, depthTest: false })); m.renderOrder = 2; muscles.add(m) } world.add(muscles)
  dots = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: '#ffa53c', depthTest: false, transparent: true, opacity: .85 }), 48); dots.frustumCulled = false; dots.renderOrder = 3; world.add(dots)
  bin = new T.Group(); world.add(bin)
  const flesh = new T.MeshStandardMaterial({ color: '#f1e3b0', roughness: .7 }), skinRed = new T.MeshStandardMaterial({ color: '#c0302a', roughness: .45 }), core = new T.Group(), waist = new T.Mesh(new T.CapsuleGeometry(.009, .04, 6, 14), flesh); waist.rotation.z = Math.PI / 2; core.add(waist)
  for (const x of [-.02, .02]) { const e = new T.Mesh(new T.SphereGeometry(.016, 18, 12), skinRed); e.position.x = x; core.add(e) } const balls = [0, 1].map(() => new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ roughness: .95, flatShading: true })))
  things = [core, ...balls]; for (const t of things) { t.traverse(m => { m.castShadow = m.receiveShadow = true }); t.matrixAutoUpdate = false; world.add(t) }
  ghost = new T.Mesh(new T.TorusGeometry(.03, .003, 8, 32), new T.MeshBasicMaterial({ color: '#9ae7d8', depthTest: false, transparent: true, opacity: .9 })); ghost.renderOrder = 4; world.add(ghost)
}
function makeBin() {
  const u = 1 / who.len, [near, side, wide, span, depth, rim] = state.slice(8, 14), t = .012 * u, lo = rim - depth, z0 = side - span / 2, H = depth + t; bin.clear()
  const wall = new T.MeshStandardMaterial({ color: '#3f8f86', roughness: .55, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false }), base = new T.MeshStandardMaterial({ color: '#2f6f68', roughness: .7 })
  bin.add(box([wide, .012, span], [near + wide / 2, lo - .006, side], base)); for (const x of [near - t / 2, near + wide + t / 2]) bin.add(box([t, H, span + 2 * t], [x, lo + H / 2 - t, side], wall)); for (const z of [z0 - t / 2, z0 + span + t / 2]) bin.add(box([wide, H, t], [near + wide / 2, lo + H / 2 - t, z], wall))
  for (const x of [near - t / 2, near + wide + t / 2]) bin.add(box([t + .004, .012, span + 2 * t + .004], [x, rim, side], base)); for (const z of [z0 - t / 2, z0 + span + t / 2]) bin.add(box([wide, .012, t + .004], [near + wide / 2, rim, z], base))
  for (const x of [near + .03, near + wide - .03]) for (const z of [z0 + .03, z0 + span - .03]) bin.add(box([.02, lo - .012, .02], [x, (lo - .012) / 2, z], base)) // legs: picture only
}
// The face: designed reflexes in ../faces/drive.js, from the drives of her muscles, her gaze and the red pops.
function drawFace() { if (!face) return; const at = performance.now(), dt = Math.min(.1, (at - faceAt) / 1000) * (seen.slow ? .25 : 1), g = new Float32Array(w.memory.buffer, w.bin_sight(), 8); faceAt = at; face.see(!!seen.on); face.live(dt, state.subarray(LINKS, ACT), { act: state.subarray(ACT, ACT + NM), look: g[0] > 0 ? [g[1], g[2]] : null, pop: g[3], down: state[2] > 0 }) }
const aim = new T.Vector3(.2, .85, .05), mat = new T.Matrix4()
function draw() {
  const W = stage.clientWidth, H = stage.clientHeight; if (canvas.dataset.size !== W + 'x' + H) { gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); canvas.dataset.size = W + 'x' + H }
  skin(mesh, state.subarray(LINKS, ACT), rest); drawFace(); drawMuscles(); for (const m of mesh.material) { m.transparent = !!seen.on; m.opacity = seen.on ? .45 : 1 }
  const n = state[6]; dots.visible = !!seen.on; dots.count = n; for (let i = 0; i < n; i++) { const o = HITS + 4 * i, r = .004 + .0011 * Math.sqrt(state[o + 3]); mat.makeScale(r, r, r).setPosition(state[o], state[o + 1], state[o + 2]); dots.setMatrixAt(i, mat) } dots.instanceMatrix.needsUpdate = true
  things.forEach((t, i) => { const o = OBJ + 16 * i, q = state, s = i ? q[o + 12] : 1 / who.len; t.visible = i < state[5]; t.matrix.set(q[o + 3] * s, q[o + 4] * s, q[o + 5] * s, q[o], q[o + 6] * s, q[o + 7] * s, q[o + 8] * s, q[o + 1], q[o + 9] * s, q[o + 10] * s, q[o + 11] * s, q[o + 2], 0, 0, 0, 1); if (i) t.material.color.setRGB(q[o + 13], q[o + 14], q[o + 15], T.SRGBColorSpace) })
  ghost.visible = !!seen.mind && mode < 2; ghost.position.set(state[14], state[15], state[16]); ghost.quaternion.copy(camera.quaternion)
  const c = place(PELVIS, [0, 0, 0]).multiplyScalar(who.len), low = state[2] > 0, k = place(CHEST, [0, .2, 0]).multiplyScalar(who.len); aim.lerp(low ? new T.Vector3((c.x + k.x) / 2, .3, (c.z + k.z) / 2) : new T.Vector3(c.x + .22, Math.max(.35, c.y * .9), c.z + .05), .06); const l = view.far * (seen.near ? .27 : 1) * Math.max(1.12, .98 / camera.aspect)
  if (seen.near) aim.copy(place(16, [.02, .06, 0]).multiplyScalar(who.len)) // close to the face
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
function drawSight() { const s = new Float32Array(w.memory.buffer, w.bin_sight(), 1488), on = s[0] > 0; $('#field').hidden = $('#fovea').hidden = !on; $('#wide').hidden = $('#narrow').hidden = on; $('#newEyes').hidden = !on; $('#oldEyes').hidden = on; $('#eyes').setAttribute('aria-label', on ? 'What the eyes see: a wide field of 200 degrees, and the middle 24 degrees enlarged' : 'What the eyes see: a wide picture of 8 by 6 pixels and a narrow picture of 16 by 12 pixels'); for (const o of $('#sense').options) if (+o.value > 7) o.disabled = !on; if (on) { retina('#field', s, 2.44, s[1], s[2] - .35); retina('#fovea', s, .21, 0, 0); return }
  for (const [id, W, H, at] of eyes) { const g = $(id).getContext('2d'), im = g.createImageData(W, H); for (let k = 0; k < W * H; k++) { const i = SEEN + 2 * (at + k), l = now_[i] / 3 + .33, d = (now_[i + 1] + .4) / 4; im.data.set([l + .4 * d, l - .6 * d, l - .6 * d, 1].map(v => 255 * Math.min(1, Math.max(0, v))), 4 * k) } g.putImageData(im, 0, 0) } }
// The inner sense: rows of joints in the order of rummage/src/d3/body.rs.
const JOINTS = ['trunk bend', 'trunk side', 'trunk turn', 'R arm forward', 'R arm out', 'R arm turn', 'R elbow', 'R forearm turn', 'R wrist bend', 'R wrist side', 'index finger', 'other fingers', 'thumb', 'L arm forward', 'L arm out', 'L arm turn', 'L elbow', 'R hip bend', 'R hip side', 'R hip turn', 'R knee', 'R ankle', 'R foot side', 'L hip bend', 'L hip side', 'L hip turn', 'L knee', 'L ankle', 'L foot side', 'neck bend', 'neck side']
const LIMBS = ['right arm', 'left arm', 'trunk and neck', 'right leg', 'left leg']
function drawInner() {
  if (!$('#inner').open || !w.bin_felt) return
  const f = new Float32Array(w.memory.buffer, w.bin_felt(), 346), g = $('#body').getContext('2d'), H = 31, bar = (x, y, wide, v, c) => { g.fillStyle = '#ffffff18'; g.fillRect(x, y, wide, 10); g.fillStyle = c; g.fillRect(x, y, wide * Math.min(1, Math.max(0, v)), 10) }
  g.clearRect(0, 0, 680, 1000); g.font = '20px system-ui'; g.fillStyle = '#9ae7d8'; for (const [t, x] of [['Angle', 180], ['Length', 350], ['Load', 460], ['Left', 570]]) g.fillText(t, x, 22)
  JOINTS.forEach((n, j) => { const y = 34 + H * j, at = v => 180 + 75 * (1 + Math.min(1, Math.max(-1, v))); g.fillStyle = '#dce9e6'; g.fillText(n, 0, y + 20)
    g.fillStyle = '#ffffff18'; g.fillRect(180, y + 8, 150, 10); g.fillStyle = '#d9583f88'; g.fillRect(180, y + 8, 15, 10); g.fillRect(315, y + 8, 15, 10); g.fillStyle = '#8fa5a2'; g.fillRect(at(f[253 + j]) - 1, y + 4, 3, 18); g.fillStyle = '#ffd23c'; g.fillRect(at(f[2 * j]) - 3, y + 2, 6, 22)
    for (const s of [0, 1]) { const k = 62 + 3 * (2 * j + s), h = y + 2 + 13 * s; g.fillStyle = '#ffffff18'; g.fillRect(350, h, 90, 10); const l = Math.min(45, Math.max(-45, 90 * (f[k] - 1))); g.fillStyle = '#7fb6ff'; g.fillRect(395 + Math.min(0, l), h, Math.max(2, Math.abs(l)), 10); bar(460, h, 90, f[k + 1], '#ff9d6b'); bar(570, h, 100, f[k + 2] / 1.5, f[k + 2] < .5 ? '#d9583f' : '#7ad39b') } })
  const sore = LIMBS.map((n, i) => [n, f[248 + i]]).filter(x => x[1] > .25).sort((a, b) => b[1] - a[1]).map(([n, a]) => `${n}${a > .7 ? ' (strong)' : ''}`)
  $('#ache').textContent = sore.length ? 'Ache: ' + sore.join(', ') + '.' : 'No ache.'
}
const ZONES = ['index finger', 'index tip', 'middle finger', 'middle tip', 'thumb', 'thumb tip', 'palm', 'forearm', 'upper arm', 'trunk or head', 'legs']
let mode = 0, seed = 1, said = ''
function tell() {
  if (odds.open) return
  const s = now_, name = ['Practised', 'Script', 'Reflex only'][mode], what = !s[7] ? 'The calculation failed' : s[2] ? who.name + ' fell' : s[1] ? who.name + (s[OBJ + 1] > s[13] ? ' has it' : ' lifted it, then dropped it') : s[3] ? 'Holding the core' : s[0] >= 11.9 * Math.sqrt(who.len) ? 'Time is up' : s[0] < .4 ? 'Standing' : 'Reaching', feel = ZONES.filter((_, i) => s[TOUCH + i] > .25)
  const left = Math.round(s.slice(FEET + 4, FEET + 8).reduce((a, b) => a + b, 0) / 10) * 10, right = Math.round(s.slice(FEET, FEET + 4).reduce((a, b) => a + b, 0) / 10) * 10, line = `${name} · ${s[0].toFixed(0)} s`
  if (what + line !== said) { said = what + line; says.replaceChildren(what, Object.assign(document.createElement('small'), { textContent: line })) }
  $('#feel').textContent = s[2] ? 'The trial is lost. The arms, chin and knees protect the body by a designed reflex, not by practice.' : `Left foot ${left} N, right foot ${right} N. ` + (feel.length ? `Touch: ${feel.join(', ')}.` : 'No touch on the hand.')
}
const fetchState = () => { const at = w.bin_state(); return new Float32Array(w.memory.buffer, at, 1040).slice() } // the call can move the memory
let owed = 0, last = 0, clock = 0
// Her chances: the cube loads only when it is opened, and the bin waits while it is open.
const odds = { open: false, at: () => [+$('#strength').value, +$('#rim').value, +$('#junk').value], who: () => ['practised', 'script'][mode], show() {}, mark() {} }
async function openOdds() {
  odds.open = !odds.open; $('#odds').setAttribute('aria-pressed', odds.open); $('#cube').hidden = $('#chances').hidden = !odds.open; canvas.hidden = $('#eyes').hidden = odds.open; if (!odds.open) { said = ''; return tell() } if (odds.cube) { odds.cube.paint(); return odds.show() }
  if (odds.busy) return; odds.busy = true; says.textContent = 'Loading her chances'
  try {
    const [{ cube, chart, HARD, EVEN, EASY }, data] = await Promise.all([import('./ana-chances.js?v=2'), fetch('ana-chances.json?v=4').then(r => { if (!r.ok) throw Error(r.status); return r.json() })]), map = odds.map = chart(data), pct = x => Math.round(100 * x) + '%'; if (data.fields[2] === 'held') $('#count').hidden = false; const k = () => odds.held ? 2 : 0
    const choose = (s, h, r) => { $('#strength').value = s; $('#rim').value = h; $('#junk').value = r; show(); fresh(); odds.mark() }
    odds.cube = await cube($('#cube'), map, choose); $('#legend span').style.background = `linear-gradient(90deg,${HARD},${EVEN},${EASY})`
    odds.mark = () => { const w = odds.who(), a = odds.at(); odds.cube.mark(...a); if (!odds.open) return; const set = `strength ${pct(a[0])}, bin ${a[1].toFixed(2)} m, rubbish ${a[2]}`; if (!w) { says.replaceChildren('No map for the reflex alone', Object.assign(document.createElement('small'), { textContent: 'Choose Practised or Script' })); return } const p = map.chance(w, ...a, k()), [lo, hi] = map.range(p)
      says.replaceChildren(`${pct(p)} chance to ${odds.held ? 'still hold it after 3 s' : 'lift it out'}`, Object.assign(document.createElement('small'), { textContent: `95% range ${pct(lo)} to ${pct(hi)} · falls ${pct(map.chance(w, ...a, 1))} · ${set}` })) }
    odds.show = () => { const w = odds.who(); if (w) odds.cube.show(w, k()); odds.mark(); if (!w) return
      $('#how').textContent = `${w === 'script' ? 'Script' : 'Practised network'}: ${data.tries} tries at each of 363 settings, each with a different bin place, core place and noise. The same tries were used at each setting and for both controllers. Between the measured settings the map is calculated.` + (odds.old && w !== 'script' ? ' This map was measured with an earlier network than the one on this page.' : '')
      $('#tables').replaceChildren(...[0, 1, 2].map(r => { const t = document.createElement('table'); t.createCaption().textContent = `Rubbish ${r}: ${odds.held ? 'still held after 3 s' : 'lifted'}, in %, bin height (m) down, strength (%) across`; const row = (h, v) => { const l = t.insertRow(); for (const x of [h, ...v]) { const c = document.createElement(x === h || h === '' ? 'th' : 'td'); c.textContent = x; l.append(c) } }; const n = [...Array(11).keys()]; row('', n.map(i => 50 + 10 * i)); for (const j of n) row((.55 + .025 * j).toFixed(3), n.map(i => Math.round(100 * data[w][i + 11 * j + 121 * r][k()] / data.tries))); return t })) }
    for (const b of document.querySelectorAll('[data-goal]')) b.onclick = () => choose(...map.find(odds.who() ?? 'practised', +b.dataset.goal, k()))
    for (const b of document.querySelectorAll('[data-count]')) b.onclick = () => { odds.held = b.dataset.count === 'held'; for (const c of document.querySelectorAll('[data-count]')) c.setAttribute('aria-pressed', c === b); odds.show() }
    let h = 0xcbf29ce484222325n; for (const x of odds.net) h = (h ^ BigInt(x)) * 0x100000001b3n & 0xffffffffffffffffn; odds.old = h.toString(16).padStart(16, '0') !== data.policy_fnv; $('#oldMap').hidden = !odds.old
    odds.show()
  } catch (e) { console.error(e); says.textContent = 'The map could not load.' } finally { odds.busy = false }
}
$('#odds').onclick = openOdds; $('#play').onclick = () => { openOdds(); seed++; fresh() }
// Her body state (rummage/src/d3/mood.rs): off until the button is pressed, because her chances were measured without it.
const CAUSE = ['something red', 'something that moves fast', 'a push', 'loss of balance', 'pain', 'tired muscles'], NAMES = [[.15, 'at rest'], [.42, 'usual'], [.65, 'alert'], [2, 'in danger']]; let feels = false
const setPlace = () => { const p = +$('#place').value; w.bin_place(feels ? p : -2); $('#place').nextElementSibling.value = p < -.6 ? 'home' : p < -.1 ? 'safe' : p < .1 ? 'neutral' : p < .6 ? 'unsafe' : 'dangerous' }
function drawMood() { const on = new Float32Array(w.memory.buffer, w.bin_sight(), 1)[0] > 0, m = new Float32Array(w.memory.buffer, w.bin_mood(), 4); $('#moodBox').hidden = !on; $('#moodOn').hidden = !m[0]; if (mesh) mesh.userData.signal = m[0] ? { arousal: m[1], danger: Math.max(state[2] > 0 ? .6 : 0, (m[1] - .3) / .7), ...(m[3] > .1 && { busy: 1 }) } : undefined // for the face (../faces/drive.js)
  if (!m[0]) return; $('#level').value = m[1]; $('#levelName').value = NAMES.find(n => m[1] < n[0])[1]; $('#cause').textContent = (m[2] < 0 ? 'Nothing disturbs her now.' : `Cause now: ${CAUSE[m[2]]}.`) }
$('#mood').onclick = e => { feels = !feels; e.currentTarget.setAttribute('aria-pressed', feels); setPlace(); drawMood() }; $('#place').oninput = setPlace
function fresh() { w.bin_inner?.(+$('#dull').value, +$('#tired').value || -1, 0); w.bin_new(mode, seed, +$('#rim').value, +$('#strength').value, +$('#junk').value, +$('#sense').value); setPlace(); was = now_ = state = fetchState(); owed = 0; makeBin(); tell(); drawSight(); drawMood() }
function blend(t) { state = now_.slice(); for (let i = LINKS; i < SEEN; i++) state[i] = mix(was[i], now_[i], t) }
function frame(at) { requestAnimationFrame(frame); if (odds.open) { last = at; return } const dt = Math.min(.1, (at - last) / 1000 || 0); last = at; owed += dt * (seen.slow ? .25 : 1) * 30 / Math.sqrt(who.len); let n = Math.min(3, Math.floor(owed)); owed -= Math.floor(owed); while (n-- > 0) { was = now_; w.bin_step(); now_ = fetchState() } blend(owed); draw(); if ((clock += dt) > .1) { clock = 0; tell(); drawSight(); drawMood(); drawInner() } }
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => { mode = +b.dataset.mode; for (const c of document.querySelectorAll('[data-mode]')) c.setAttribute('aria-pressed', c === b); fresh(); odds.show() }
$('#again').onclick = fresh; $('#next').onclick = () => { seed++; fresh() }; const shove = () => w.bin_push(-Math.cos(view.yaw) * 6, Math.sin(view.yaw) * 6); $('#push').onclick = shove
for (const [id, k] of [['muscles', 'on'], ['mind', 'mind'], ['slow', 'slow'], ['near', 'near']]) $('#' + id).onclick = e => { seen[k] = !seen[k]; e.currentTarget.setAttribute('aria-pressed', seen[k]) }
const show = () => { odds.mark(); $('#rim').nextElementSibling.value = (+$('#rim').value).toFixed(2) + ' m'; $('#strength').nextElementSibling.value = Math.round($('#strength').value * 100) + '%'; $('#junk').nextElementSibling.value = $('#junk').value; const d = +$('#dull').value; $('#dull').nextElementSibling.value = d ? d < .75 ? 'sharp' : d <= 1.25 ? 'usual' : 'dull' : 'exact'; $('#tired').nextElementSibling.value = Math.round(100 * $('#tired').value) + '%' }; show()
$('#dull').oninput = $('#tired').oninput = $('#rim').oninput = $('#junk').oninput = () => { show(); fresh() }; $('#strength').oninput = () => { show(); w.bin_strength(+$('#strength').value) }; $('#sense').onchange = () => w.bin_sense(+$('#sense').value)
// One pointer turns, two zoom.
const touch = new Map(); let gap = 0
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); gap = 0 }
canvas.onpointermove = e => { const p = touch.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; touch.set(e.pointerId, [e.clientX, e.clientY])
  if (touch.size === 1) { view.yaw -= dx * .008; view.pitch = Math.min(1.35, Math.max(-.12, view.pitch + dy * .006)) } else { const [a, b] = [...touch.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) view.far = Math.min(7, Math.max(.6, view.far * gap / g)); gap = g } }
canvas.onpointerup = canvas.onpointercancel = e => { touch.delete(e.pointerId); gap = 0 }
canvas.addEventListener('wheel', e => { e.preventDefault(); view.far = Math.min(7, Math.max(.6, view.far * Math.exp(e.deltaY * .001))) }, { passive: false })
try {
  const OURS = 'people-policy.bin?v=2', // the one network that all twelve practised with
     get = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.arrayBuffer() }, [code, net] = await Promise.all([get('ana.wasm?v=9'), get(OURS)])
  w = (await WebAssembly.instantiate(code, {})).instance.exports; odds.net = new Uint8Array(net); build()
  const nets = { [OURS]: net }, learn = async file => { const b = nets[file] ??= await get(file), room = w.bin_room(b.byteLength); new Uint8Array(w.memory.buffer, room, b.byteLength).set(new Uint8Array(b)); w.bin_learned() }
  const pick = $('#who'), be = async n => { const next = PEOPLE[n]; pick.disabled = true; says.textContent = 'Loading ' + next.name; await learn(OURS); w.bin_who(n); who = next; rest = Array.from({ length: NB }, (_, b) => [0, 1, 2].map(k => w.bin_rest(b, k))); world.scale.setScalar(who.len); canvas.setAttribute('aria-label', who.name + ' stands in front of a bin and reaches for an apple core. Drag to turn the view. Pinch to zoom.'); said = ''; if (odds.open) await openOdds(); $('#odds').hidden = n > 0 // the map was measured with Ana only
    await human(); fresh(); pick.disabled = false }
  pick.append(...PEOPLE.map((p, i) => new Option(`${p.name}, ${p.age} years, ${p.tall.toFixed(2)} m, ${p.mass.toFixed(0)} kg`, i))); const asked = new URLSearchParams(location.search).get('who')?.toLowerCase(); pick.value = Math.max(0, PEOPLE.findIndex(p => p.name.toLowerCase() === asked))
  await be(+pick.value); let turn = Promise.resolve(); pick.onchange = () => { const n = +pick.value; history.replaceState(null, '', '?who=' + PEOPLE[n].name.toLowerCase()); turn = turn.then(() => be(n)).catch(e => { console.error(e); says.textContent = 'This person could not load.'; pick.disabled = false }) }
  window.__ana = { w, view, seen, state: () => now_, mesh: () => mesh, rest: () => rest, who: () => who,
    // the head on the screen, for tests: centre and radius in pixels
    head: () => { const p = place(HEAD, [0, .1, 0]).multiplyScalar(who.len), d = p.distanceTo(camera.position), H = stage.clientHeight; p.project(camera); return [(p.x + 1) / 2 * stage.clientWidth, (1 - p.y) / 2 * H, .13 * H / (2 * d * Math.tan(camera.fov * Math.PI / 360))] } }; requestAnimationFrame(frame)
} catch (e) { console.error(e); says.textContent = 'This page could not start. It needs WebGL and WebAssembly.' }
