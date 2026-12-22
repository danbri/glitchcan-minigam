// The page of the faces: the head of one person, the muscles, the state of the body. The physics is in face.js, the reflexes in drive.js.
import * as T from '../../../../trees/vendor/three.module.min.js'
import { NB, figure, skin } from '../rummage/figure.js?v=2'
import { PEOPLE } from '../rummage/people.js?v=2'
import { wear } from './head.js?v=6'
import { Reflexes, REST } from './drive.js?v=3'
import { Fibres } from './fibres.js?v=2'
import { tongue } from './tongue.js?v=2'
const $ = s => document.querySelector(s), canvas = $('#world'), stage = $('#stage'), says = $('#says'), view = { yaw: .3, pitch: .03, far: .62 }, query = new URLSearchParams(location.search)
const tell = (a, b = '') => { if (says.dataset.t === a + b) return; says.dataset.t = a + b; says.replaceChildren(a, Object.assign(document.createElement('small'), { textContent: b })) }
const DOES = { frontalisInner: 'lifts the inner brow', frontalisOuter: 'lifts the outer brow', corrugator: 'pulls the brows together and down', procerus: 'pulls the skin between the brows down', oculiOrbital: 'lifts the cheek and narrows the eye', oculiLid: 'shuts the lids', levatorPalpebrae: 'lifts the upper lid; half is the tone of an awake person', zygomaticusMajor: 'pulls the mouth corner back and up: the smile', zygomaticusMinor: 'lifts the upper lip to the side', levatorLabii: 'lifts the upper lip', levatorAlaeque: 'lifts the wing of the nose and the lip', levatorAnguli: 'lifts the mouth corner', nasalis: 'narrows the nostril', risorius: 'pulls the mouth corner back', buccinator: 'presses the cheek to the teeth', orisOuter: 'makes the lips round and pushes them forward', orisInner: 'presses the lips together', depressorAnguli: 'pulls the mouth corner down', depressorLabii: 'pulls the lower lip down', mentalis: 'lifts the skin of the chin and the lower lip', platysma: 'pulls the mouth corner and the neck skin down', masseter: 'shuts the jaw', temporalis: 'shuts the jaw', openers: 'open the jaw', pterygoid: 'pulls the jaw forward; one side alone moves the chin to the other side' }
const STARTS = { Rest: {}, Smile: { zygomaticusMajor: .75, oculiOrbital: .4, levatorLabii: .1 }, 'Open smile': { zygomaticusMajor: 1, oculiOrbital: .55, levatorLabii: .35, openers: .22 }, 'One-sided smile': { zygomaticusMajor: [.1, .8], buccinator: [0, .3] }, Frown: { corrugator: .9, procerus: .4, depressorAnguli: .25 }, 'Raised brows': { frontalisInner: .8, frontalisOuter: .8, levatorPalpebrae: .8 }, 'Worried brows': { frontalisInner: .9, corrugator: .6, depressorAnguli: .4 }, 'Wrinkled nose': { levatorAlaeque: .9, levatorLabii: .5, corrugator: .5, procerus: .7, oculiOrbital: .4 }, 'Round lips': { orisOuter: .8, openers: .06 }, 'Pressed lips': { orisInner: .8, mentalis: .3, buccinator: .4 }, 'Pushed-up chin': { mentalis: .9, depressorAnguli: .5 }, 'Tight shut eyes': { oculiLid: 1, oculiOrbital: .9, corrugator: .5 }, Wink: { oculiLid: [1, 0], oculiOrbital: [.6, 0], zygomaticusMajor: [.3, 0] }, 'Wide open mouth': { openers: 1 } }
const SIGNALS = [['danger', 'Safe or in danger', 'home', 'fight'], ['effort', 'Load of the muscles', 'none', 'all they can do'], ['tired', 'Tiredness', 'rested', 'used up'], ['arousal', 'Arousal', 'sleepy', 'excited'], ['vent', 'Need for air', 'low', 'high'], ['dry', 'Dry mouth and eyes', 'wet', 'very dry'], ['busy', 'Attention', 'free', 'fixed on one thing']]
let gl, scene, camera, w, head, mesh, reflex, fibres, gym, who, mode = 'body', chosen = null, busy = false, breath = 0, dot, rest, links, nodding = 0, wind = 0, last = 0, slow = 0, closeUp = true
const calm = matchMedia('(prefers-reduced-motion: reduce)'), LEVEL = query.get('level') ?? (matchMedia('(pointer: coarse)').matches ? 'phone' : 'near'), drive = {}, finger = new T.Vector2(0, 0), aim = new T.Vector3(), ray = new T.Raycaster()

const slider = (name, value, on, step = .01) => { const i = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: 1, step, value }); i.setAttribute('aria-label', name); i.oninput = () => on(+i.value); return i }
function buildSignals() {
  $('#signals').replaceChildren(...SIGNALS.map(([k, name, lo, hi]) => { const d = document.createElement('div'); d.className = 'pull'; const top = document.createElement('div'); top.className = 'top'; const o = document.createElement('output'), show = v => { o.value = `${Math.round(v * 100)} %` }; top.append(name, o); const i = slider(name, REST[k], v => { reflex.signal[k] = v; show(v); keep() }); i.id = 'sig-' + k; i.show = show; show(REST[k]); const s = document.createElement('small'); s.textContent = `${lo} to ${hi}`; d.append(top, i, s); return d }))
}
function buildMuscles(list) {
  const out = []; let group = ''; for (const m of list) { if (m.group !== group) { group = m.group; out.push(Object.assign(document.createElement('h2'), { textContent: group })) } drive[m.id] = [0, 0]
    const d = document.createElement('div'); d.className = 'pull'; const top = document.createElement('div'); top.className = 'top'; const o = document.createElement('output'); o.id = 'out-' + m.id; top.append(m.name, o); const s = document.createElement('small'); s.textContent = `${DOES[m.id]} · ${m.au}`; d.append(top, s)
    for (const side of [0, 1]) { const l = document.createElement('label'), t = document.createElement('span'); t.textContent = side ? 'Right' : 'Left'; const i = slider(`${m.name}, ${side ? 'right' : 'left'}`, 0, v => { drive[m.id][side] = v; if ($('#link').checked) drive[m.id][1 - side] = v; chosen = m.id; sync(); keep() }); i.id = `m-${m.id}-${side}`; l.append(t, i); d.append(l) } out.push(d) }
  $('#muscles').replaceChildren(...out)
  $('#starts').replaceChildren(...Object.entries(STARTS).map(([name, set]) => { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { chosen = null; apply(set); if (Object.values(set).some(Array.isArray)) $('#link').checked = false; sync(); keep() }; return b }))
}
const apply = set => { for (const k in drive) { const v = set[k] ?? (k === 'levatorPalpebrae' ? .5 : 0); drive[k] = Array.isArray(v) ? [...v] : [v, v] } }
function sync() { const link = $('#link').checked; for (const k in drive) for (const s of [0, 1]) { const i = $(`#m-${k}-${s}`); i.value = drive[k][s]; const l = i.parentElement; l.hidden = link && s; l.firstChild.textContent = link ? 'Both' : s ? 'Right' : 'Left' } }
function keep() { const q = new URLSearchParams({ who: who.name.toLowerCase(), mode }); if (mode === 'pull') { const s = Object.entries(drive).filter(([k, v]) => v[0] !== (k === 'levatorPalpebrae' ? .5 : 0) || v[1] !== (k === 'levatorPalpebrae' ? .5 : 0)).map(([k, v]) => k + ':' + (v[0] === v[1] ? v[0] : v.join('~'))); if (s.length) q.set('set', s.join(',')) } else { const s = SIGNALS.filter(([k]) => reflex.signal[k] !== REST[k]).map(([k]) => k + ':' + reflex.signal[k]); if (s.length) q.set('set', s.join(',')) } if ($('#fibres').getAttribute('aria-pressed') === 'true') q.set('muscles', 1); if ($('#look').value !== 'ahead') q.set('look', $('#look').value); history.replaceState(null, '', '?' + q) }

async function person(p) {
  if (busy) return; busy = true; $('#who').disabled = true; tell('Loading ' + p.name); const old = reflex?.signal
  w.bin_who(PEOPLE.indexOf(p)); rest = Array.from({ length: NB }, (_, b) => [0, 1, 2].map(k => w.bin_rest(b, k))); const next = await figure(p, rest), h = await wear(next, p, rest, { hair: { level: LEVEL } })
  if (mesh) { scene.remove(mesh); mesh.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose() } }) } mesh = next; head = h; who = p; scene.add(mesh); reflex = new Reflexes(h.face, p.age); if (old) Object.assign(reflex.signal, old, { mouth: null, gaze: null }); h.strands($('#strands').getAttribute('aria-pressed') === 'true'); links = Float64Array.from(rest.flatMap(r => [...r, 1, 0, 0, 0, 1, 0, 0, 0, 1])); fibres = new Fibres(h); see($('#fibres').getAttribute('aria-pressed') === 'true'); if (!Object.keys(drive).length) { buildMuscles(h.face.common.muscles); apply({}); sync() }
  $('#who').value = p.name; $('#who').disabled = false; busy = false; tell(p.name, `${p.age} years`)
}
function see(on) { $('#fibres').setAttribute('aria-pressed', on); fibres.group.visible = on; for (const m of [head.skin.material, ...[mesh.material].flat()]) { m.transparent = on; m.opacity = on ? (m === head.skin.material ? .34 : .12) : 1; m.depthWrite = !on || m === head.skin.material; m.needsUpdate = true } head.skin.material.side = on ? T.FrontSide : T.DoubleSide; head.skin.renderOrder = on ? 3 : 0; head.lash.visible = !on; if (head.hair) { head.hair.short.visible = !on; head.hair.mesh.visible = !on } }
function look() {
  const f = head.face, [L, R] = f.eyes, mid = [(L.at[0] + R.at[0]) / 2, (L.at[1] + R.at[1]) / 2, (L.at[2] + R.at[2]) / 2], how = $('#look').value; dot.visible = how === 'dot'
  if (how === 'ahead') return null; if (how === 'camera') return camera.position.toArray(); if (how === 'dot') { const t = last / 1000, p = [mid[0] + .30, mid[1] + .10 * Math.sin(t * .9), mid[2] + .15 * Math.sin(t * .53)]; dot.position.set(...p); return p }
  ray.setFromCamera(finger, camera); const n = new T.Vector3(1, 0, 0), k = (mid[0] + .22 - ray.ray.origin.x) / ray.ray.direction.x; return k > 0 ? ray.ray.origin.clone().addScaledVector(ray.ray.direction, k).toArray() : camera.position.toArray()
}
function step(dt) {
  const f = head.face, s = reflex.signal; s.gaze = look(); if (mode === 'pull') s.mouth = null
  const rate = .22 + .55 * s.vent + .1 * s.effort; breath += dt * rate * 2 * Math.PI; s.breath = Math.sin(breath) * (.25 + .75 * s.vent)
  if (mode === 'body') { s.mouth = gym?.speaking ? gym.step(dt) : null; reflex.step(dt) } else { f.jaw.held = null; f.gaze = s.gaze; f.drive.fill(0); for (const k in drive) { f.set(k, drive[k][0], 0); f.set(k, drive[k][1], 1) } }
  f.step(dt); reflex.look(head.u); comb(dt)
}
/** The head turns and nods on the still body, so that the hair has something to follow. The wind comes from the front and one side. */
let turnTime = 0, turned = 0
function comb(dt) {
  const on = $('#turn').getAttribute('aria-pressed') === 'true'; turned += ((on ? 1 : 0) - turned) * Math.min(1, dt * 3); if (turned > .002 || nodding) { turnTime += dt * (calm.matches ? .35 : 1); nodding = turned > .002 ? 1 : 0; const y = turned * .62 * Math.sin(turnTime * 2.1), z = turned * .20 * Math.sin(turnTime * 1.3), a = Math.cos(y), b = Math.sin(y), c = Math.cos(z), d = Math.sin(z); links.set([a * c, -a * d, b, d, c, 0, -b * c, b * d, a], 12 * 16 + 3); skin(mesh, links, rest); head.follow(links) }
  if (!on) turnTime *= Math.exp(-dt); head.comb(dt, { wind: [-wind * 7, 0, wind * 3.5], calm: calm.matches ? 1 : 0 })
}
function render() {
  const W = stage.clientWidth, H = stage.clientHeight, size = W + 'x' + H; if (canvas.dataset.size !== size) { gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); canvas.dataset.size = size }
  const e = head.face.eyes, y = (e[0].at[1] + e[1].at[1]) / 2, z = (e[0].at[2] + e[1].at[2]) / 2, fit = Math.max(1, .8 / camera.aspect), far = closeUp ? view.far * fit : 4.2 * view.far / .62 * Math.max(1, .5 / camera.aspect); aim.set(closeUp ? .02 : 0, closeUp ? y - .035 : y * .52, z); camera.position.set(aim.x + far * Math.cos(view.pitch) * Math.cos(view.yaw), Math.max(.05, aim.y + far * Math.sin(view.pitch)), aim.z - far * Math.cos(view.pitch) * Math.sin(view.yaw)); camera.lookAt(aim); head.draw(); if (fibres.group.visible) fibres.update(chosen); gl.render(scene, camera)
}
function report() {
  const f = head.face; if (mode === 'pull') { for (const m of f.common.muscles) { const o = $('#out-' + m.id), a = f.sense(m.id, 0), b = f.sense(m.id, 1), t = `${Math.round(50 * (a.active + b.active))} %` + (a.force + b.force > .05 ? ` · ${((a.force + b.force) / 2).toFixed(1)} N` : ''); if (o.value !== t) o.value = t } return }
  const top = Object.entries(reflex.drives).map(([k, v]) => [k, Array.isArray(v) ? Math.max(...v) : v]).filter(([k, v]) => v > .08 && k !== 'levatorPalpebrae').sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => f.common.muscles.find(m => m.id === k).name.toLowerCase()); const t = `${top.length ? 'Most active now: ' + top.join('; ') + '.' : 'Almost all muscles rest.'} Blinks: about ${reflex.rate} in a minute.`; if ($('#tells').textContent !== t) $('#tells').textContent = t
}
function frame(t) { requestAnimationFrame(frame); if (!head || document.hidden || window.__faces?.hold) { last = t; return } const dt = Math.min(.05, (t - last) / 1000); last = t; step(dt); render(); if (t - slow > 250) { slow = t; report() } }

const touch = new Map(); let gap = 0, mid0
const point = e => { const r = canvas.getBoundingClientRect(); finger.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2) }
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; mid0 = null; if ($('#look').value === 'finger') point(e) }
const turn = (dx, dy) => { view.yaw -= dx * .008; view.pitch = Math.min(1.2, Math.max(-.9, view.pitch + dy * .006)) }
canvas.onpointermove = e => { const p = touch.get(e.pointerId), follow = $('#look').value === 'finger'; if (follow && touch.size < 2) point(e); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; touch.set(e.pointerId, [e.clientX, e.clientY])
  if (touch.size === 1) { if (!follow || e.pointerType === 'mouse') turn(dx, dy) } else { const [a, b] = [...touch.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (gap) zoom(gap / g); if (follow && mid0) turn(m[0] - mid0[0], m[1] - mid0[1]); gap = g; mid0 = m } }
canvas.onpointerup = canvas.onpointercancel = e => { touch.delete(e.pointerId); gap = 0; mid0 = null }
const zoom = k => { view.far = Math.min(1.6, Math.max(.22, view.far * k)) }
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)) }, { passive: false })
canvas.onkeydown = e => { const k = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key]; if (k) turn(...k); else if (e.key === '+' || e.key === '=') zoom(.9); else if (e.key === '-') zoom(1.1); else return; e.preventDefault() }

function choose(m) { mode = m; for (const k of ['body', 'pull']) { $('#' + k).hidden = k !== m; $('#tab-' + k).setAttribute('aria-pressed', k === m) } chosen = null }
for (const k of ['body', 'pull']) $('#tab-' + k).onclick = () => { choose(k); keep() }
$('#who').append(...PEOPLE.map(p => new Option(`${p.name}, ${p.age}`, p.name))); $('#who').onchange = async e => { await person(PEOPLE.find(p => p.name === e.target.value)); keep() }
$('#fibres').onclick = () => { if (!head) return; see($('#fibres').getAttribute('aria-pressed') !== 'true'); keep() }
$('#strands').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); head?.strands(on) }
$('#turn').onclick = e => e.currentTarget.setAttribute('aria-pressed', e.currentTarget.getAttribute('aria-pressed') !== 'true')
$('#wind').oninput = e => { wind = +e.target.value }
$('#away').onclick = e => { closeUp = !closeUp; e.currentTarget.setAttribute('aria-pressed', !closeUp); view.far = .62 }
$('#link').onchange = () => { if ($('#link').checked) for (const k in drive) drive[k] = [drive[k][0], drive[k][0]]; sync(); keep() }
$('#zero').onclick = () => { for (const k in drive) drive[k] = [0, 0]; chosen = null; sync(); keep() }
$('#look').onchange = () => keep()
$('#push').onclick = () => reflex?.push(.9); $('#blink').onclick = () => reflex?.blink(); $('#calm').onclick = () => { for (const [k] of SIGNALS) { reflex.signal[k] = REST[k]; const i = $('#sig-' + k); i.value = REST[k]; i.show(REST[k]) } keep() }
$('#say').onclick = async e => { const b = e.currentTarget; if (gym?.speaking) return; try { if (!gym) { b.disabled = true; tell('Loading the tongue gym'); gym = await tongue() } gym.say(4, 0, 4); tell(who.name, 'says “aba”, without sound'); setTimeout(() => tell(who.name, `${who.age} years`), 1600) } catch (x) { console.error(x); tell('The tongue gym could not start') } b.disabled = false }
const controls = () => document.querySelectorAll('#panel button, #panel input, #panel select'); for (const c of controls()) c.disabled = true // until the first face is there
try {
  gl = new T.WebGLRenderer({ canvas, antialias: true }); gl.toneMapping = T.ACESFilmicToneMapping; scene = new T.Scene(); scene.background = new T.Color('#1b383b'); camera = new T.PerspectiveCamera(24, 1, .03, 40)
  scene.add(new T.HemisphereLight('#dff3ff', '#54463a', 1.5)); const sun = new T.DirectionalLight('#fff0db', 2.7); sun.position.set(2.4, 2.5, 1.6); scene.add(sun); const rim = new T.DirectionalLight('#bfe4ff', .7); rim.position.set(-1.6, 1.2, -2.4); scene.add(rim); dot = new T.Mesh(new T.SphereGeometry(.006, 16, 12), new T.MeshBasicMaterial({ color: '#ff5d4d' })); dot.visible = false; scene.add(dot)
  const r = await fetch('../rummage/ana.wasm?v=7'); if (!r.ok) throw Error('ana.wasm'); w = (await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports; buildSignals(); for (const c of controls()) c.disabled = true; if (query.get('hair') === 'old') $('#strands').setAttribute('aria-pressed', false); if (query.get('muscles')) $('#fibres').setAttribute('aria-pressed', true); if (['ahead', 'camera', 'dot', 'finger'].includes(query.get('look'))) $('#look').value = query.get('look')
  await person(PEOPLE.find(p => p.name.toLowerCase() === query.get('who')) ?? PEOPLE[0]); if (query.get('mode') === 'pull') choose('pull')
  const set = Object.fromEntries((query.get('set') ?? '').split(',').filter(Boolean).map(t => { const [k, v] = t.split(':'), n = (v ?? '').split('~').map(x => Math.min(1, Math.max(0, +x || 0))); return [k, n.length > 1 ? n.slice(0, 2) : n[0]] }))
  if (mode === 'pull') { apply(set); if (Object.values(set).some(Array.isArray)) $('#link').checked = false; sync() } else for (const [k] of SIGNALS) if (k in set) { const v = [set[k]].flat()[0]; reflex.signal[k] = v; const i = $('#sig-' + k); i.value = v; i.show(v) }
  for (const c of controls()) c.disabled = false
  window.__faces = { view, get scene() { return scene }, get camera() { return camera }, get gl() { return gl }, get head() { return head }, get reflex() { return reflex }, run: (sec, dt = 1 / 60) => { for (let i = 0; i < sec / dt; i++) step(dt); render() } }; requestAnimationFrame(t => { last = t; frame(t) })
} catch (e) { console.error(e); tell('This page could not start', 'It needs WebGL and WebAssembly.') }
