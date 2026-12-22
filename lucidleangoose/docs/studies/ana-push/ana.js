// Ana in 3D: the physics is rummage/src/d3 as WebAssembly; the picture is her existing dressed mesh, moved by the solved links.
// Record: docs/people-body/ana-push.md
import * as T from '../../../../trees/vendor/three.module.min.js'
import { NB, figure, skin } from '../rummage/figure.js?v=4'
import { PEOPLE } from '../rummage/people.js?v=3'
import { bodyFace } from '../faces/body.js?v=10'
const $ = s => document.querySelector(s), says = $('#says'), canvas = $('canvas'), stage = $('#stage')
const NM = 62
const [PELVIS, CHEST, UPPER, FORE, PALM, LUPPER, LFORE, RTHIGH, LTHIGH, HEAD] = [0, 1, 2, 3, 4, 8, 9, 10, 13, 16]
// The solver works in the units of the body; `world` holds what it moves, and its scale is the size of the person.
let who = PEOPLE[0], world, w, state, mesh, muscles, dots, scene, camera, gl, rest = []
const view = { yaw: .75, pitch: .1, far: 3.5 }
let face = null, faceAt = 0
async function human() { const m = await figure(who, rest), f = await bodyFace(m, who, rest).catch(e => { console.error(e); return null }); face = f; if (mesh) { world.remove(mesh); mesh.geometry.dispose() } mesh = m; world.add(mesh) }
const read = p => { state = new Float32Array(w.memory.buffer, p, 512) }
const place = (b, p) => { const o = 4 + 12 * b; return new T.Vector3(...[0, 1, 2].map(i => state[o + i] + state[o + 3 + 3 * i] * p[0] + state[o + 4 + 3 * i] * p[1] + state[o + 5 + 3 * i] * p[2])) }
// Joint of each of the 31 pairs (order of `hinge` in body.rs), its segment in the link frame, and where the pair of lines sits.
const PAIRS = [...Array(3).fill([CHEST, .26]), ...Array(3).fill([UPPER, -.24]), [FORE - 0, -.2], [FORE, -.2], [PALM, -.07], [PALM, -.07], [5, -.05], [6, -.05], [7, -.04], ...Array(3).fill([LUPPER, -.24]), [LFORE, -.2], ...Array(3).fill([RTHIGH, -.38]), [RTHIGH + 1, -.33], ...Array(2).fill([RTHIGH + 2, -.05]), ...Array(3).fill([LTHIGH, -.38]), [LTHIGH + 1, -.33], ...Array(2).fill([LTHIGH + 2, -.05]), [HEAD, .13], [HEAD, .13]]
const axisY = new T.Vector3(0, 1, 0), seen = {}
function drawMuscles() {
  muscles.visible = !!seen.on; if (!seen.on) return; const count = {}; let k = 0
  PAIRS.forEach(([b, l], j) => { const c = count[b] = (count[b] ?? -1) + 1, big = Math.abs(l) > .15 ? .034 : .014
    for (const s of [0, 1]) { const u = Math.min(1, state[4 + 12 * NB + 2 * j + s]), a = c * 1.05 + s * Math.PI, off = [Math.cos(a) * big, 0, Math.sin(a) * big], A = place(b, [off[0], l * .08, off[2]]), B = place(b, [off[0], l * .95, off[2]]), m = muscles.children[k++], d = B.clone().sub(A)
      m.position.copy(A).addScaledVector(d, .5); m.scale.set(.002 + .011 * u, d.length(), .002 + .011 * u); m.quaternion.setFromUnitVectors(axisY, d.normalize()); m.material.opacity = .35 + .65 * u } })
}
function build() {
  gl = new T.WebGLRenderer({ canvas, antialias: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.ACESFilmicToneMapping
  scene = new T.Scene(); scene.background = new T.Color('#1b383b'); scene.fog = new T.Fog('#1b383b', 6, 16); camera = new T.PerspectiveCamera(34, 1, .05, 40)
  scene.add(new T.HemisphereLight('#e9f1f4', '#a08b7c', 2.1)); const sun = new T.DirectionalLight('#fff0db', 2.7); sun.position.set(2.2, 4.5, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: .5, far: 10 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(sun)
  const floor = new T.Mesh(new T.CircleGeometry(16, 64), new T.MeshStandardMaterial({ color: '#4d6f6c', roughness: .95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); const grid = new T.GridHelper(12, 24, '#a7cfc6', '#7ea59f'); grid.position.y = .001; grid.material.transparent = true; grid.material.opacity = .28; scene.add(grid)
  world = new T.Group(); scene.add(world); muscles = new T.Group(); const rod = new T.CylinderGeometry(1, 1, 1, 8); for (let i = 0; i < NM; i++) { const m = new T.Mesh(rod, new T.MeshBasicMaterial({ color: i % 2 ? '#62b8ff' : '#ff5d4d', transparent: true, depthTest: false })); m.renderOrder = 2; muscles.add(m) } world.add(muscles)
  dots = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: '#ffa53c', depthTest: false, transparent: true, opacity: .85 }), 48); ball = new T.Mesh(new T.SphereGeometry(.11, 24, 16), new T.MeshStandardMaterial({ color: '#c81f14', roughness: .5 })); ball.castShadow = true; ball.visible = false; world.add(ball); dots.frustumCulled = false; dots.renderOrder = 3; world.add(dots)
}
// The face: designed reflexes in ../faces/drive.js, from the drives of the muscles and from the push.
function drawFace() { if (!face) return; const at = performance.now(), dt = Math.min(.1, (at - faceAt) / 1000) * (seen.slow ? .25 : 1); faceAt = at; face.see(!!seen.on); face.live(dt, state.subarray(4, 4 + 12 * NB), { act: state.subarray(4 + 12 * NB, 4 + 12 * NB + NM), look: null, pop: 0, down: state[1] > 0 }) }
const aim = new T.Vector3(0, .9, 0), mat = new T.Matrix4()
function draw() {
  const W = stage.clientWidth, H = stage.clientHeight; if (gl.domElement.dataset.size !== W + 'x' + H) { gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); gl.domElement.dataset.size = W + 'x' + H }
  skin(mesh, state.subarray(4, 4 + 12 * NB), rest); drawFace(); drawMuscles(); for (const m of mesh.material) { m.transparent = !!seen.on; m.opacity = seen.on ? .45 : 1 }
  const n = state[2]; dots.count = n; for (let i = 0; i < n; i++) { const o = 4 + 12 * NB + NM + 4 * i, r = .004 + .0011 * Math.sqrt(state[o + 3]); mat.makeScale(r, r, r).setPosition(state[o], state[o + 1], state[o + 2]); dots.setMatrixAt(i, mat) } dots.instanceMatrix.needsUpdate = true
  const c = place(PELVIS, [0, 0, 0]).multiplyScalar(who.len); aim.lerp(new T.Vector3(c.x, Math.max(.35, c.y * .94), c.z), .08); const fit = Math.max(1, .62 / camera.aspect), l = view.far * fit * (seen.near ? .27 : 1)
  if (seen.near) aim.copy(place(16, [.02, .06, 0]).multiplyScalar(who.len)) // close to the face
  camera.position.set(aim.x + l * Math.cos(view.pitch) * Math.cos(view.yaw), Math.max(.08, aim.y + l * Math.sin(view.pitch)), aim.z + l * Math.cos(view.pitch) * Math.sin(view.yaw)); camera.lookAt(aim); gl.render(scene, camera)
}
// Her senses, as `ana_sense` in rummage/ana-page gives them.
const NAMES = ['Lower back, bend', 'Lower back, side', 'Lower back, twist', 'Right shoulder, lift', 'Right shoulder, side', 'Right shoulder, turn', 'Right elbow', 'Right forearm, turn', 'Right wrist, bend', 'Right wrist, side', 'Index finger', 'Middle finger', 'Thumb', 'Left shoulder, lift', 'Left shoulder, side', 'Left shoulder, turn', 'Left elbow', 'Right hip, lift', 'Right hip, side', 'Right hip, turn', 'Right knee', 'Right ankle, bend', 'Right ankle, side', 'Left hip, lift', 'Left hip, side', 'Left hip, turn', 'Left knee', 'Left ankle, bend', 'Left ankle, side', 'Neck, bend', 'Neck, turn']
const ZONES = ['index finger', 'index tip', 'middle finger', 'middle tip', 'thumb', 'thumb tip', 'palm', 'right forearm', 'right upper arm', 'trunk or head', 'legs']
let felt, ball, feeling = false, drawn = 0
const fitted = (c, h) => { const W = c.clientWidth, r = Math.min(2, devicePixelRatio); if (c.width !== Math.round(W * r)) { c.width = Math.round(W * r); c.height = Math.round(h * r); } const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, h); return [g, W] }
function drawSenses() {
  const f = felt, sight = $('#sight').getContext('2d'), im = sight.createImageData(25, 9)
  for (let v = 0; v < 2; v++) for (let y = 0; y < 9; y++) for (let x = 0; x < 12; x++) { const i = 210 + 2 * (v * 108 + y * 12 + x), l = f[i] / 3 + .33, d = Math.max(0, (f[i + 1] + .4) / 4), o = 4 * (y * 25 + x + 13 * v); im.data.set([255 * Math.min(1, 1.3 * l + .6 * d), 255 * Math.max(0, 1.3 * l - .5 * d), 255 * Math.max(0, 1.3 * l - .5 * d), 255].map(k => Math.max(0, Math.min(255, k))), o) }
  sight.putImageData(im, 0, 0)
  let [g, W] = fitted($('#feet'), 130), m = W * .3; g.font = '12px system-ui'; g.textAlign = 'center'
  // Seen from above, toes up: left foot, right foot. Points 0..3 right, 4..7 left; heel first, inner or outer side by sign.
  for (let k = 0; k < 8; k++) { const left = k > 3, toe = k % 4 > 1, s = (left ? -1 : 1) * (k % 2 ? 1 : -1), x = m + (left ? -34 : 34) + s * 13, y = toe ? 34 : 88; g.beginPath(); g.arc(x, y, 3 + Math.sqrt(Math.max(0, f[k])) * .85, 0, 7); g.fillStyle = f[k] > 1 ? '#ffa53c' : '#ffffff40'; g.fill() }
  g.fillStyle = '#c4d6d2'; g.fillText('left', m - 34, 124); g.fillText('right', m + 34, 124)
  const cx = W * .77, cy = 60, lim = v => Math.max(-48, Math.min(48, v * 1.6)); g.strokeStyle = '#ffffff40'; for (const r of [16, 32, 48]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke() } g.beginPath(); g.arc(cx + lim(f[20]), cy - lim(f[19]), 7, 0, 7); g.fillStyle = '#9ae7d8'; g.fill(); g.fillStyle = '#c4d6d2'; g.fillText('lean of the trunk', cx, 124)
  const sum = (a, b) => Math.round(f.slice(a, b).reduce((x, y) => x + y, 0) / 10) * 10
  $('#feet-says').textContent = `Left foot ${sum(4, 8)} N, right foot ${sum(0, 4)} N. ${Math.max(Math.abs(f[19]), Math.abs(f[20])) > 60 ? 'Lying down.' : `Trunk ${Math.abs(f[19]).toFixed(0)}° ${f[19] < 0 ? 'back' : 'forward'}, ${Math.abs(f[20]).toFixed(0)}° to the ${f[20] < 0 ? 'left' : 'right'}. Rings are 10°, 20° and 30°.`}`
  const on = ZONES.map((z, i) => [z, f[8 + i]]).filter(z => z[1] > 2); $('#skin-says').textContent = on.length ? 'Touch: ' + on.map(([z, v]) => `${z} ${Math.round(v)} N`).join(', ') + '.' : 'No touch, except under the feet.'
  const H = 19; [g, W] = fitted($('#pull'), 31 * H); const a = W * .44, b = W - a - 6, mid = a + b / 2; g.font = '12px system-ui'
  NAMES.forEach((n, j) => { const y = j * H; g.fillStyle = '#c4d6d2'; g.textAlign = 'left'; g.fillText(n, 0, y + 13); g.fillStyle = '#ffffff30'; g.fillRect(mid, y + 2, 1, H - 3)
    for (const s of [0, 1]) { g.fillStyle = s ? '#62b8ff' : '#ff5d4d'; g.fillRect(a, y + 3 + 7 * s, b * Math.min(1, Math.max(0, f[148 + 2 * j + s])), 6); g.fillStyle = '#fff'; g.fillRect(Math.max(a, Math.min(W - 2, mid + (f[24 + 2 * j + s] - 1) * b)), y + 3 + 7 * s, 2, 6) } })
}
function sense(now) {
  felt = new Float32Array(w.memory.buffer, w.ana_sense(), 700); ball.visible = felt[642] > 0; ball.position.set(felt[643], felt[644], felt[645]); ball.scale.setScalar(1 / who.len); if (feeling && now - drawn > 90) { drawn = now; drawSenses() }
}
for (const t of ['act', 'feel']) $('#tab-' + t).onclick = () => { feeling = t === 'feel'; for (const k of ['act', 'feel']) { $('#' + k).hidden = k !== t; $('#tab-' + k).setAttribute('aria-pressed', k === t) } $('#panel').scrollTop = 0 }
$('#ball').onclick = () => w?.ana_ball()
let can = true, off = false, hit = 0, held = null
const tell = () => { const s = !state[3] ? 'The calculation failed' : off ? 'Muscles off' : state[1] ? who.name + ' fell' : w.ana_phase() === 1 ? 'Stepping' : w.ana_phase() > 1 ? 'Getting the feet together' : hit > 0 ? 'Catching the balance' : 'Standing'; const f = Array.from({ length: state[2] }, (_, i) => state[4 + 12 * NB + NM + 4 * i + 3]).reduce((a, b) => a + b, 0); const t = s + '|' + `ground force ${Math.round(f / 10) * 10} N · weight ${Math.round(who.mass * 9.81)} N`; if (t !== held) { held = t; const [a, b] = t.split('|'); says.replaceChildren(a, Object.assign(document.createElement('small'), { textContent: b })) } }
const stand = () => { off = false; hit = 0; w.ana_stand(+$('#strength').value); w.ana_steps(can ? 1 : 0); read(w.ana_tick(0)) }
const shove = () => { const s = +$('#size').value; w.ana_push(-Math.cos(view.yaw) * s, -Math.sin(view.yaw) * s); hit = 1.6; face?.push(Math.min(1, s / +$('#size').max * 1.2)) }
$('#push').onclick = shove; $('#again').onclick = stand; $('#limp').onclick = () => { off = true; w.ana_limp(1) }
$('#steps').onclick = e => { can = !can; e.currentTarget.setAttribute('aria-pressed', can) }
for (const [id, k] of [['muscles', 'on'], ['slow', 'slow'], ['near', 'near']]) $('#' + id).onclick = e => { seen[k] = !seen[k]; e.currentTarget.setAttribute('aria-pressed', seen[k]) }
const show = () => { $('#size').nextElementSibling.value = $('#size').value + ' N·s'; $('#strength').nextElementSibling.value = Math.round($('#strength').value * 100) + '%' }
$('#size').oninput = show; $('#strength').oninput = () => { show(); w?.ana_strength(+$('#strength').value) }; show()
// One pointer turns, two zoom, a tap on the person pushes.
const touch = new Map(); let moved = 0, gap = 0
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 1) moved = 0; else { moved = 99; gap = 0 } }
canvas.onpointermove = e => { const p = touch.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; touch.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy)
  if (touch.size === 1) { view.yaw += dx * .008; view.pitch = Math.min(1.35, Math.max(-.12, view.pitch + dy * .006)) } else { const [a, b] = [...touch.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) view.far = Math.min(7, Math.max(.9, view.far * gap / g)); gap = g } }
canvas.onpointerup = canvas.onpointercancel = e => { touch.delete(e.pointerId); gap = 0; if (e.type === 'pointerup' && moved < 8 && mesh) { const r = canvas.getBoundingClientRect(), ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera); mesh.geometry.computeBoundingSphere(); if (ray.intersectObject(mesh).length) shove() } }
canvas.addEventListener('wheel', e => { e.preventDefault(); view.far = Math.min(7, Math.max(.9, view.far * Math.exp(e.deltaY * .001))) }, { passive: false })
let last = 0, owed = 0, clock = 0
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; owed += dt * (seen.slow ? .25 : 1) * 240 / Math.sqrt(who.len); const n = Math.floor(owed); owed -= n; if (n) hit -= n / 240; w.ana_steps(can ? 1 : 0); read(w.ana_tick(n)); sense(now); draw(); if ((clock += dt) > .2) { clock = 0; tell() } }
try {
  const code = await (await fetch('ana.wasm?v=8')).arrayBuffer(); w = (await WebAssembly.instantiate(code, {})).instance.exports; build()
  const pick = $('#who'), be = async n => { pick.disabled = true; says.textContent = 'Loading ' + PEOPLE[n].name; w.ana_who(n); who = PEOPLE[n]; stand(); rest = Array.from({ length: NB }, (_, b) => [0, 1, 2].map(k => w.ana_rest(b, k))); world.scale.setScalar(who.len); canvas.setAttribute('aria-label', who.name + ' stands in 3D. Drag to turn the view. Pinch to zoom. Tap the person to push them away from you.'); held = null; await human(); pick.disabled = false }
  pick.append(...PEOPLE.map((p, i) => new Option(`${p.name}, ${p.age} years, ${p.tall.toFixed(2)} m, ${p.mass.toFixed(0)} kg`, i))); const asked = new URLSearchParams(location.search).get('who')?.toLowerCase(); pick.value = Math.max(0, PEOPLE.findIndex(p => p.name.toLowerCase() === asked))
  await be(+pick.value); let turn = Promise.resolve(); pick.onchange = () => { const n = +pick.value; history.replaceState(null, '', '?who=' + PEOPLE[n].name.toLowerCase()); turn = turn.then(() => be(n)).catch(e => { console.error(e); says.textContent = 'This person could not load.'; pick.disabled = false }) }
  window.__ana = { w, view, state: () => state, face: () => face }; requestAnimationFrame(frame)
} catch (e) { console.error(e); says.textContent = 'This page could not start. It needs WebGL and WebAssembly.' }
