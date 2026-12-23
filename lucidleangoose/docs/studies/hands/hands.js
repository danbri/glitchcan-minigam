// Both hands of a person, moved by their tendons. Physics: rummage/src/d3 with the feature `hands`, as WebAssembly (rummage/hands-bin). Record: docs/people-body/hands.md
import * as T from '../../../../trees/vendor/three.module.min.js'
import { figure, skin } from '../rummage/figure.js?v=11'
import { FRAMES } from './hand-skin.js?v=7'
import { PEOPLE } from '../rummage/people.js?v=5'
import { orbit } from '../faces/orbit.js?v=4'
import { personLight } from '../faces/light.js?v=4'
import { bodyFace } from '../faces/body.js?v=35'
import { Fibres } from '../faces/fibres.js?v=2'
import { STARTS } from '../faces/expressions.js?v=7'
let cam, drawn = 0, face = null, fibres = null, mood = 'Rest'
const QUIET = new Float32Array(80)
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], says = $('#says'), canvas = $('#world'), stage = $('#stage')
const NB = 49, TOUCH = 588, CORD = 684, ANGLE = 956, THING = 1002, HIT = 1032, LINE = 1193, NT = 34, SIZE = LINE + 68 * 37
// Links of the right and left hand: forearm, palm, then 4 fingers of 3 bones and the thumb.
const LINKS = [[3, 4, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31], [32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48]]
const POSES = ['Relax', 'Fist', 'Point', 'Pinch', 'Spread', 'Hold a ball', 'Hold a cup', 'Open'], SAID = ['relaxed', 'a fist', 'pointing', 'thumb on index finger', 'fingers spread', 'holds a ball', 'holds a cup', 'open']
const FINGERS = ['Index', 'Middle', 'Ring', 'Little', 'Thumb'], PARTS = ['near part', 'middle part', 'tip']
const GROUPS = [['Finger flexors, deep', n => n.startsWith('deep')], ['Finger flexors, upper', n => n.startsWith('superficial')], ['Finger extensors', n => n.startsWith('extensor')], ['Between the fingers', n => n.startsWith('interosseous')], ['Thumb flexors', n => n.endsWith('thumb flexor')], ['Thumb to fingers', n => n === 'opponens' || n === 'short thumb abductor'], ['Thumb to palm', n => n === 'thumb adductor'], ['Thumb open', n => n.endsWith('thumb extensor') || n === 'long thumb abductor'], ['Wrist flexors', n => n.startsWith('wrist flexor')], ['Wrist extensors', n => n.startsWith('wrist extensor')], ['Palm down', n => n === 'pronators'], ['Palm up', n => n.startsWith('supinator')]]
const WRIST = [['Forearm, palm down', -80, 75], ['Wrist, bend', -60, 65], ['Wrist, thumb side', -28, 18]]
let plain = 0, late = 0, faults = 0, busy = false, w, now, rest = [], mesh, world, scene, camera, gl, who = PEOPLE[0], hand = 2, pose = [0, 0], names = [], cords, bones, dots, things = [], owed = 0, last = 0, clock = 0
const view = { kind: 'skin', slow: false }, sides = () => hand === 2 ? [0, 1] : [hand], read = () => { const p = w.hand_state(); return raise(new Float32Array(w.memory.buffer, p, SIZE).slice()) }
/** Picture only: the simulation holds the head bent down to the hands. Here it is upright, so that the face can be seen. */
function raise(s) { s.set([1, 0, 0, 0, 1, 0, 0, 0, 1], 12 * 16 + 3); return s }
const v3 = (a, o) => new T.Vector3(a[o], a[o + 1], a[o + 2]), M4 = (s, b) => { const o = 12 * b; return new T.Matrix4().set(s[o + 3], s[o + 4], s[o + 5], s[o], s[o + 6], s[o + 7], s[o + 8], s[o + 1], s[o + 9], s[o + 10], s[o + 11], s[o + 2], 0, 0, 0, 1) }
/** The 16 bones of each hand for the skin: palm, 12 finger bones, 3 thumb bones. */
const fingers = s => LINKS.map(l => [l[1], ...l.slice(2)].map(b => M4(s, b)))

function build() {
  gl = new T.WebGLRenderer({ canvas, antialias: true });
  scene = new T.Scene(); scene.background = new T.Color('#1b383b'); camera = new T.PerspectiveCamera(34, 1, .02, 20)
  personLight(gl, scene)
  const floor = new T.Mesh(new T.CircleGeometry(16, 64), new T.MeshStandardMaterial({ color: '#4d6f6c', roughness: .95 })); floor.rotation.x = -Math.PI / 2; scene.add(floor); world = new T.Group(); scene.add(world)
  const many = (g, m, n, order) => { const x = new T.InstancedMesh(g, m, n); x.frustumCulled = false; x.renderOrder = order; x.setColorAt(0, new T.Color()); world.add(x); return x }
  cords = many(new T.CylinderGeometry(1, 1, 1, 7), new T.MeshStandardMaterial({ roughness: .5 }), 68 * 11, 1); for (const m of [cords.material]) { m.depthWrite = true }
  // One bone: a shaft with thicker ends, from y = 0 to y = -1.
  const prof = [[0, .02], [.62, .01], [1, -.05], [1, -.10], [.72, -.18], [.56, -.35], [.54, -.55], [.62, -.75], [.86, -.88], [.92, -.94], [.6, -.99], [0, -1]].map(([r, y]) => new T.Vector2(r, y)).reverse()
  bones = many(new T.LatheGeometry(prof, 14), new T.MeshStandardMaterial({ color: '#efe6cf', roughness: .6 }), 64, 1)
  dots = many(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: '#ffa53c', transparent: true, opacity: .85, depthTest: false }), 40, 3)
  const ball = new T.Mesh(new T.IcosahedronGeometry(1, 5), new T.MeshStandardMaterial({ color: '#e2683c', roughness: .7 }))
  things = [0, 1].map(() => { const g = new T.Group(), b = ball.clone(), c = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ color: '#dfe7ea', roughness: .25, side: T.DoubleSide })); g.add(b, c); g.matrixAutoUpdate = false; g.visible = false; g.traverse(m => { m.castShadow = m.receiveShadow = true }); world.add(g); return g })
}
/** Outside of the cup: the contact shape (a cylinder with a round base), open at the top. x is its axis, top toward +x. */
function cup(r, l) { const p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; p.push([Math.sin(a) * r, -l - Math.cos(a) * r]) } p.push([r, l + .4 * r], [r * .93, l + .4 * r]); for (let i = 10; i >= 0; i--) { const a = i / 10 * Math.PI / 2; p.push([Math.sin(a) * r * .93, -l - Math.cos(a) * r * .93]) } return new T.LatheGeometry(p.map(q => new T.Vector2(...q)), 40).rotateZ(-Math.PI / 2) }
const rod = (m, i, a, b, r, c) => { const d = b.clone().sub(a), l = d.length() || 1e-6, q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.multiplyScalar(1 / l)); m.setMatrixAt(i, new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, new T.Vector3(r, l, r))); if (c) m.setColorAt(i, c) }
const bone = (i, a, b, r) => { const d = a.clone().sub(b), l = d.length(); bones.setMatrixAt(i, new T.Matrix4().compose(a, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.multiplyScalar(1 / l)), new T.Vector3(r, l, r))) }
const CALM = new T.Color('#a9747b'), HOT = new T.Color('#ff2f1f')
function draw() {
  const W = stage.clientWidth, H = stage.clientHeight, size = W + 'x' + H + plain; if (canvas.dataset.size !== size) { gl.setPixelRatio([Math.min(2, devicePixelRatio), 1, .7][plain]); gl.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); canvas.dataset.size = size }
  const s = now, h = fingers(s), k = (rest[17][1] - rest[18][1]) / FRAMES[0].long; skin(mesh, s.subarray(0, 12 * NB), rest, h)
  const see = view.kind !== 'skin'; for (const m of mesh.material) { if (m.transparent !== see) { m.transparent = see; m.needsUpdate = true } m.opacity = see ? view.kind === 'bones' ? .28 : .34 : 1; m.userData.cut ??= m.alphaTest; m.alphaTest = m.userData.cut * m.opacity; m.depthWrite = !see } mesh.castShadow = !see
  if (face) { const { skin: hide, lash, hair, hard } = face.head, m = hide.material, red = view.kind === 'muscles'; if (hide.userData.see !== view.kind) { hide.userData.see = view.kind; Object.assign(m, { transparent: see, opacity: see ? .34 : 1, side: see ? T.FrontSide : T.DoubleSide, needsUpdate: true }); hide.renderOrder = see ? 3 : 0; lash.visible = !see; hard.visible = true; if (hair) hair.mesh.visible = hair.short.visible = !see; fibres.group.visible = red } }
  cords.visible = view.kind === 'muscles'; bones.visible = see
  if (cords.visible) { let n = 0; const c = new T.Color(); for (let i = 0; i < 68; i++) { const o = LINE + 37 * i, m = s[o], act = s[CORD + 4 * i]; c.lerpColors(CALM, HOT, Math.min(1, Math.sqrt(act))); const belly = m > 1 && s[CORD + 4 * i + 1] >= 0; for (let j = 0; j + 1 < m; j++) rod(cords, n++, v3(s, o + 1 + 3 * j), v3(s, o + 4 + 3 * j), (j === 0 && belly ? 3.4 : 1.15) * .001 * (1 + .5 * act), c) } cords.count = n; cords.instanceMatrix.needsUpdate = cords.instanceColor.needsUpdate = true }
  if (bones.visible) { let n = 0; for (const t of [0, 1]) { const [fore, palm] = LINKS[t], F = M4(s, fore), P = h[t][0], at = (m, x, y, z) => new T.Vector3(x, y, t ? -z : z).applyMatrix4(m), wr = rest[palm], el = rest[fore], y1 = wr[1] - el[1]
    // Forearm: the radius turns about the ulna. The elbow ends stay with the upper arm.
    const turn = s[ANGLE + 23 * t] * Math.PI / 180, back = (x, z) => [x * Math.cos(turn) + z * Math.sin(turn), -x * Math.sin(turn) + z * Math.cos(turn)], e = [[.016, 0], [-.012, 0]].map(q => back(...q).map(c => c * k))
    bone(n++, at(F, e[0][0], -.02, e[0][1]), at(F, .010 * k, y1 + .004, 0), .0085 * k); bone(n++, at(F, e[1][0], .004, e[1][1]), at(F, -.016 * k, y1 + .008, 0), .0080 * k)
    for (const [x, y, r] of [[.014, -.008, .0085], [.001, -.009, .0085], [-.013, -.010, .0075], [.018, -.020, .0070], [.007, -.022, .0065], [-.003, -.022, .0080], [-.016, -.021, .0080]]) { const c = at(P, x * k, y * k, 0), m = new T.Matrix4().makeScale(r * k, 2 * r * k, r * k); m.setPosition(c.x, c.y + r * k, c.z); bones.setMatrixAt(n++, m) }
    for (let f = 0; f < 5; f++) for (let i = f < 4 ? -1 : 0; i < 3; i++) { const q = FRAMES[3 * f + Math.max(0, i)], r = q.thick * k * [.62, .58, .55, .52][i + 1]; if (i < 0) { bone(n++, at(P, q.at[0] * k * .62, -.028 * k, q.at[2] * k), at(P, q.at[0] * k, q.at[1] * k * .965, q.at[2] * k), r); continue } const m = h[t][1 + 3 * f + i]; bone(n++, at(m, 0, -.001, 0), at(m, 0, -q.long * k * (i === 2 ? .86 : .96), 0), r) } }
    bones.count = n; bones.instanceMatrix.needsUpdate = true }
  let n = 0; for (; n < s[HIT]; n++) { const o = HIT + 1 + 4 * n, r = Math.min(.007, .0016 + .0011 * Math.sqrt(s[o + 3])); dots.setMatrixAt(n, new T.Matrix4().makeScale(r, r, r).setPosition(s[o], s[o + 1], s[o + 2])) } dots.count = view.kind === 'skin' ? 0 : n; dots.instanceMatrix.needsUpdate = true
  things.forEach((g, i) => { const o = THING + 15 * i, kind = s[o]; g.visible = kind > 0; if (!kind) return; const [b, c] = g.children, r = s[o + 13], l = s[o + 14]; b.visible = kind === 5; c.visible = kind === 6; b.scale.setScalar(r); if (c.visible && c.userData.r !== r) { c.userData.r = r; c.geometry.dispose(); c.geometry = cup(r, l) } g.matrix.set(s[o + 4], s[o + 5], s[o + 6], s[o + 1], s[o + 7], s[o + 8], s[o + 9], s[o + 2], s[o + 10], s[o + 11], s[o + 12], s[o + 3], 0, 0, 0, 1); g.matrixWorldNeedsUpdate = true })
  const at = performance.now(); const dt = Math.min(.1, (at - drawn) / 1000); cam.draw(dt, W, H); drawn = at; if (face) { face.live(dt * (view.slow ? .2 : 1), s.subarray(0, 12 * NB), { act: QUIET, look: [0, 0], pop: 0, down: false }); if (fibres.group.visible) fibres.update(null) } gl.render(scene, camera)
}
// Touch map: the pad side and the back of one hand.
const ink = $('#map').getContext('2d'), heat = f => f < .1 ? '#ffffff1c' : `hsl(${Math.max(0, 48 - 16 * Math.log2(1 + f))} 95% ${Math.min(62, 40 + 6 * Math.log2(1 + f))}%)`
function map() {
  const t = hand === 1 ? 1 : 0; ink.clearRect(0, 0, 344, 244); ink.fillStyle = '#0c1d1fcc'; ink.beginPath(); ink.roundRect(0, 0, 344, 244, 16); ink.fill(); ink.font = '22px system-ui'; ink.textAlign = 'center'
  for (const back of [0, 1]) { const x0 = 86 + 172 * back, dir = (back ? -1 : 1) * (t ? -1 : 1), f = p => now[TOUCH + 48 * t + 3 * p + back], box = (x, y, w, h, p) => { ink.fillStyle = heat(f(p)); ink.beginPath(); ink.roundRect(x - w / 2, y, w, h, 6); ink.fill(); const side = now[TOUCH + 48 * t + 3 * p + 2]; if (side > .1) { ink.strokeStyle = '#7fd4ff'; ink.lineWidth = Math.min(6, 1 + side); ink.stroke() } }
    ink.fillStyle = '#c4d6d2'; ink.fillText((t ? 'Left' : 'Right') + (back ? ' back' : ' pads'), x0, 232)
    for (let i = 0; i < 4; i++) { const x = x0 - dir * (30 - 20 * i) * -1, top = [28, 18, 26, 46][i]; box(x, top + 66, 17, 30, 3 * i); box(x, top + 36, 16, 27, 3 * i + 1); box(x, top + 6, 15, 27, 3 * i + 2) }
    box(x0, 140, 78, 62, 15); for (let i = 0; i < 3; i++) box(x0 + dir * (50 + 6 * i), 158 - 30 * i, 15, 26, 12 + i) }
}
function tell() {
  map(); const s = now, touches = []; for (const t of sides()) for (let p = 0; p < 16; p++) for (const b of [0, 1]) { const f = s[TOUCH + 48 * t + 3 * p + b]; if (f > .1) touches.push([f, `${hand === 2 ? ['right ', 'left '][t] : ''}${p === 15 ? 'palm' : `${FINGERS[Math.floor(p / 3)].toLowerCase()} ${PARTS[p % 3]}`}${b ? ', back' : ''}`]) }
  touches.sort((a, b) => b[0] - a[0]); const what = t => `${['Right', 'Left'][t]} hand: ${SAID[pose[t]]}`, line = hand === 2 ? pose[0] === pose[1] ? `Both hands: ${SAID[pose[0]].replace('holds', 'hold')}` : what(0) + ' · ' + what(1) : what(hand)
  const small = document.createElement('small'); small.textContent = touches.length ? 'Touch: ' + touches.slice(0, 2).map(([f, n]) => `${n} ${f.toFixed(1)} N`).join(', ') : 'No touch'; if (says.dataset.t !== line + small.textContent) { says.dataset.t = line + small.textContent; says.replaceChildren(line, small) }
  const t = hand === 1 ? 1 : 0, a = ANGLE + 23 * t; all('#angles tr').forEach((r, f) => [...r.querySelectorAll('td')].forEach((d, i) => { d.textContent = Math.round(s[a + 3 + 4 * f + i]) || 0 }))
  all('#wrist input').forEach((e, i) => { e.nextElementSibling.value = Math.round(s[a + i]) + '°'; if (!e.dataset.mine) e.value = s[a + i] })
  const left = names.map((n, i) => [1 - s[CORD + 4 * (i + NT * t) + 2], n]).sort((a, b) => a[0] - b[0]); $('#tired').textContent = left[0][0] > .995 ? 'All muscles are fresh.' : `Force left, ${['right', 'left'][t]} hand: ` + left.slice(0, 3).map(([v, n]) => `${n} ${Math.round(100 * v)} %`).join('; ') + '.'
}
/** A slow machine gets fewer pixels, then no shadows. The hands get slower before the page does. */
function ease(ms) { late = .9 * late + .1 * Math.min(ms, 400); if (late > 90 && plain < 2) { plain++; late = 0; if (plain === 2) { gl.shadowMap.enabled = false; scene.traverse(o => { for (const m of [o.material ?? []].flat()) m.needsUpdate = true }) } } }
/** After a fault in the simulation: a new start with the same person, relaxed. After three faults the page stops and says so. */
function again(e) { console.warn('The hands start again.', e); faults++; busy = faults > 3; if (busy) { says.textContent = 'The simulation stopped. Load the page again.'; return } pose = [0, 0]; owed = 0; person(PEOPLE.indexOf(who)); w.hand_tire(tire); zero(); marks() }
function frame(at) {
  requestAnimationFrame(frame); if (busy) { last = at; return } const gone = at - last, dt = Math.min(.1, gone / 1000 || 0); last = at; if (gone < 1000) ease(gone)
  try {
    const step = w.hand_dt(); owed += dt * (view.slow ? .2 : 1); let n = Math.min(24, Math.floor(owed / step)); owed -= Math.floor(owed / step) * step
    const end = performance.now() + 22; while (n-- > 0 && performance.now() < end) w.hand_step(1)
    now = read(); if (!w.hand_ok() || !now.every(Number.isFinite)) throw Error('the simulation is not sound'); draw(); if ((clock += dt) > .15) { clock = 0; tell() }
  } catch (e) { again(e) }
}
const press = (list, on) => list.forEach(b => b.setAttribute('aria-pressed', on(b)))
function take(p) { for (const t of sides()) { pose[t] = p; w.hand_pose(t, p) } all('#wrist input').forEach(e => { delete e.dataset.mine }); marks() }
const marks = () => { const s = sides(); press(all('[data-pose]'), b => s.every(t => pose[t] === +b.dataset.pose)); press(all('[data-hand]'), b => +b.dataset.hand === hand); press(all('[data-view]'), b => b.dataset.view === view.kind) }
function person(n) { w.hand_who(n); who = PEOPLE[n]; rest = Array.from({ length: NB }, (_, b) => [0, 1, 2].map(k => w.hand_rest(b, k))); now = read() }
/** The muscle-driven face of ../faces/ on this body. An expression only sets muscle activation; the reflexes (lids, breath, gaze) go on. */
function feel(name) { mood = name; if (face) face.reflex.extra = { ...STARTS[name] }; press(all('[data-mood]'), b => b.dataset.mood === name) }
async function dress() { const m = await figure(who, rest, true), f = await bodyFace(m, who, rest).catch(e => { console.error(e); return null }); face = f; fibres = f && new Fibres(f.head); feel(mood); if (mesh) { world.remove(mesh); mesh.geometry.dispose() } mesh = m; world.add(m); world.scale.setScalar(who.len) }

$('#poses').append(...[0, 7, 1, 2, 3, 4, 5, 6].map(i => { const b = Object.assign(document.createElement('button'), { textContent: POSES[i], onclick: () => take(i) }); b.dataset.pose = i; return b }))
$('#moods').append(...Object.keys(STARTS).map(k => { const b = Object.assign(document.createElement('button'), { textContent: k, onclick: () => feel(k) }); b.dataset.mood = k; return b })); $('#see').onclick = () => { cam.show('face'); Object.assign(cam.view, { yaw: .35, pitch: 0 }) }
const slider = (name, lo, hi, step, value) => { const l = document.createElement('label'), i = Object.assign(document.createElement('input'), { type: 'range', min: lo, max: hi, step, value }); l.append(name, i, document.createElement('output')); return [l, i] }
WRIST.forEach(([name, lo, hi], k) => { const [l, i] = slider(name, lo, hi, 1, 0); i.oninput = () => { i.dataset.mine = 1; for (const t of sides()) w.hand_wrist(t, k, +i.value) }; $('#wrist').append(l) })
GROUPS.forEach(([name, is]) => { const [l, i] = slider(name, 0, 100, 1, 0), show = () => { i.nextElementSibling.value = i.value + ' %' }; show(); i.oninput = () => { show(); names.forEach((n, m) => { if (is(n)) for (const t of sides()) w.hand_drive(t, m, i.value / 100) }) }; $('#groups').append(l) })
const zero = () => { all('#groups input').forEach(i => { i.value = 0; i.nextElementSibling.value = '0 %' }); for (let t = 0; t < 2; t++) for (let m = 0; m < NT; m++) w.hand_drive(t, m, 0) }; $('#zero').onclick = zero
$('#angles').append(...FINGERS.map(n => { const r = document.createElement('tr'), h = Object.assign(document.createElement('th'), { scope: 'row', textContent: n }); r.append(h, ...Array.from({ length: 4 }, () => document.createElement('td'))); return r }))
all('[data-hand]').forEach(b => { b.onclick = () => { hand = +b.dataset.hand; all('#wrist input').forEach(e => { delete e.dataset.mine }); marks() } }); all('[data-view]').forEach(b => { b.onclick = () => { view.kind = b.dataset.view; marks() } })
let tire = 0; all('[data-tire]').forEach(b => { b.onclick = () => { tire = +b.dataset.tire; w.hand_tire(tire); press(all('[data-tire]'), c => c === b) } }); $('#slow').onclick = e => { view.slow = !view.slow; e.currentTarget.setAttribute('aria-pressed', view.slow) }
$('#who').append(...PEOPLE.map((p, i) => new Option(`${p.name}, ${p.age} years, ${p.tall.toFixed(2)} m`, i))); $('#who').parentElement.hidden = PEOPLE.length < 2
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); busy = true; says.textContent = 'The picture stopped. It starts again when the device gives the graphics back.' }); canvas.addEventListener('webglcontextrestored', () => { busy = false; delete says.dataset.t })
/** Largest distance (mm) of the visible skin of the fingers from the contact shapes, for the check. Points in the web and at the joints are left out. */
function gaps() { const s = now, h = fingers(s), k = (rest[17][1] - rest[18][1]) / FRAMES[0].long, u = mesh.userData, P = mesh.geometry.attributes.position.array, o = { out: 0, in: 0, n: 0, mean: 0 }, inv = h.map(l => l.map(m => m.clone().invert())), v = new T.Vector3()
  for (let i = 0; i < u.n; i++) { for (let j = 0; j < 6; j++) { const b = u.bone[6 * i + j] - 45; if (b < 0 || b > 63 || u.wt[6 * i + j] < .9) continue; const t = b >> 5, q = b & 31; if (q < 1 || q > 15 || q === 13) continue; const f = FRAMES[q - 1]; let d = 1e9; for (const [m, g] of [[q, f]]) { v.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]).applyMatrix4(inv[t][m]); const y = Math.min(0, Math.max(-(g.long - (q % 3 === 0 ? g.thick : 0)) * k, v.y)); d = Math.hypot(v.x, v.y - y, v.z) - g.thick * k } d *= 1000 * who.len; o.n++; o.mean += Math.abs(d); if (d > o.out) { o.out = d; o.at = q } if (d < o.in) { o.in = d; o.atIn = q } } } o.mean /= o.n; return o }
try {
  build(); cam = orbit(T, canvas, camera, { yaw: .25, pitch: .42, far: .44, near: .1, face: .52, headSize: .13, fit: a => (hand === 2 ? 1.55 : 1) * Math.max(1, .82 / a), pick: () => [mesh], head: () => new T.Vector3(.02, .06, 0).applyMatrix4(M4(now, 16)).multiplyScalar(who.len), body: () => { const k = (rest[17][1] - rest[18][1]) / FRAMES[0].long, h = fingers(now), p = new T.Vector3(); for (const t of sides()) p.add(new T.Vector3(0, -.08 * k, 0).applyMatrix4(h[t][0])); return p.multiplyScalar(who.len / sides().length) } }); $('#whole').onclick = () => cam.show('all'); const r = await fetch('hands.wasm?v=4'); if (!r.ok) throw Error('hands.wasm'); w = (await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports
  const ask = new URLSearchParams(location.search), first = Math.max(0, PEOPLE.findIndex(p => p.name.toLowerCase() === ask.get('who'))); person(first); $('#who').value = first
  { const p = w.hand_names(), n = w.hand_names_len(); names = new TextDecoder().decode(new Uint8Array(w.memory.buffer, p, n)).split('\n') } await dress()
  $('#who').onchange = async e => { const n = +e.target.value; e.target.disabled = true; says.textContent = 'Loading ' + PEOPLE[n].name; delete says.dataset.t; const keep = [...pose]; const old = who; try { const next = PEOPLE[n]; busy = true; person(n); await dress(); busy = false; keep.forEach((p, t) => w.hand_pose(t, p)); w.hand_tire(tire); zero() } catch (x) { console.warn(x); person(PEOPLE.indexOf(old)); await dress().catch(() => {}); e.target.value = PEOPLE.indexOf(old); w.hand_tire(tire); zero(); keep.forEach((p, t) => w.hand_pose(t, p)) } finally { busy = false; e.target.disabled = false } }
  if (ask.get('view')) view.kind = ask.get('view'); if (ask.get('hand')) hand = { right: 0, left: 1 }[ask.get('hand')] ?? 2; const p = +ask.get('pose'); if (p) take(p); if (STARTS[ask.get('face')]) feel(ask.get('face')); marks()
  window.__hands = { get face() { return face }, feel, draw, cam, again, get plain() { return plain }, w, view, gaps, state: () => now, take, names }; requestAnimationFrame(frame)
} catch (e) { console.error(e); says.textContent = 'This page could not start. It needs WebGL and WebAssembly.' }
