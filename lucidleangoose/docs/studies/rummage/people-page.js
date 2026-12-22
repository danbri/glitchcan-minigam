// The twelve bodies side by side in their rest pose: the picture of each person and the contact shapes of the solver. Nothing moves here.
import * as T from '../../../../trees/vendor/three.module.min.js'
import { NB, figure } from './figure.js?v=4'
import { PEOPLE } from './people.js?v=3'
import { wear } from '../faces/head.js?v=10'
const $ = s => document.querySelector(s), canvas = $('#world'), stage = $('#stage'), says = $('#says'), view = { yaw: -.12, pitch: .2, far: 1 }
$('tbody').append(...PEOPLE.map(p => { const r = document.createElement('tr'), a = Object.assign(document.createElement('a'), { href: 'ana.html?who=' + p.name.toLowerCase(), textContent: p.name }); for (const c of [a, p.age, p.tall.toFixed(2) + ' m', p.mass.toFixed(0) + ' kg']) { const d = document.createElement('td'); d.append(c); r.append(d) } return r }))
let gl, scene, camera, dirty = true
const wide = () => stage.clientWidth > stage.clientHeight * 1.5, spots = i => wide() ? [0, 0, (5.5 - i) * .85] : [1.7 - Math.floor(i / 4) * 1.7, 0, (1.5 - i % 4) * .95]
function draw() {
  requestAnimationFrame(draw); const W = stage.clientWidth, H = stage.clientHeight, size = W + 'x' + H; if (canvas.dataset.size !== size) { gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); canvas.dataset.size = size; for (const g of scene.children) if (g.userData.i !== undefined) g.position.set(...spots(g.userData.i)); dirty = true }
  if (!dirty) return; dirty = false; const l = view.far * (wide() ? 11 / camera.aspect / .536 : Math.max(7.5, 4.3 / camera.aspect / .536 + 1.6)), at = new T.Vector3(0, .9, 0)
  camera.position.set(l * Math.cos(view.pitch) * Math.cos(view.yaw), at.y + l * Math.sin(view.pitch), -l * Math.cos(view.pitch) * Math.sin(view.yaw)); camera.lookAt(at); gl.render(scene, camera) }
const touch = new Map(); let gap = 0
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); gap = 0 }
canvas.onpointermove = e => { const p = touch.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; touch.set(e.pointerId, [e.clientX, e.clientY]); dirty = true
  if (touch.size === 1) { view.yaw -= dx * .008; view.pitch = Math.min(1.35, Math.max(0, view.pitch + dy * .006)) } else { const [a, b] = [...touch.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) view.far = Math.min(2, Math.max(.25, view.far * gap / g)); gap = g } }
canvas.onpointerup = canvas.onpointercancel = e => { touch.delete(e.pointerId); gap = 0 }
canvas.addEventListener('wheel', e => { e.preventDefault(); view.far = Math.min(2, Math.max(.25, view.far * Math.exp(e.deltaY * .001))); dirty = true }, { passive: false })
const orange = new T.MeshBasicMaterial({ color: '#ffa53c', wireframe: true, transparent: true, opacity: .5 })
function capsule(a, b, r) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), m = new T.Mesh(new T.CapsuleGeometry(r, d.length(), 4, 10), orange); m.position.copy(A).addScaledVector(d, .5); if (d.length() > 1e-6) m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m }
function label(text) { const c = Object.assign(document.createElement('canvas'), { width: 256, height: 64 }), g = c.getContext('2d'); g.font = '600 44px system-ui'; g.textAlign = 'center'; g.fillStyle = '#edf6f3'; g.fillText(text, 128, 46); const m = new T.Texture(c); m.colorSpace = T.SRGBColorSpace; m.needsUpdate = true; const s = new T.Sprite(new T.SpriteMaterial({ map: m, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(.6, .15, 1); return s }
try {
  gl = new T.WebGLRenderer({ canvas, antialias: true }); gl.toneMapping = T.ACESFilmicToneMapping; scene = new T.Scene(); scene.background = new T.Color('#1b383b'); camera = new T.PerspectiveCamera(30, 1, .05, 60)
  scene.add(new T.HemisphereLight('#dff3ff', '#54463a', 1.7)); const sun = new T.DirectionalLight('#fff0db', 2.6); sun.position.set(3, 4.5, 2.2); scene.add(sun)
  const floor = new T.Mesh(new T.CircleGeometry(30, 64), new T.MeshStandardMaterial({ color: '#4d6f6c', roughness: .95 })); floor.rotation.x = -Math.PI / 2; scene.add(floor); const grid = new T.GridHelper(12, 24, '#a7cfc6', '#7ea59f'); grid.position.y = .001; grid.material.transparent = true; grid.material.opacity = .28; scene.add(grid)
  const r = await fetch('ana.wasm?v=7'); if (!r.ok) throw Error('ana.wasm'); const w = (await WebAssembly.instantiate(await r.arrayBuffer(), {})).instance.exports; requestAnimationFrame(draw); const all = []
  for (const [i, p] of PEOPLE.entries()) { says.textContent = `Loading ${i + 1} of ${PEOPLE.length}`; w.bin_who(i); const rest = Array.from({ length: NB }, (_, b) => [0, 1, 2].map(k => w.bin_rest(b, k))), g = new T.Group(), hard = new T.Group()
    for (let c = 0; c < w.bin_caps(); c++) { const v = Array.from({ length: 8 }, (_, k) => w.bin_cap(c, k)), o = rest[v[0]]; hard.add(capsule([0, 1, 2].map(k => o[k] + v[1 + k]), [0, 1, 2].map(k => o[k] + v[4 + k]), v[7])) } hard.visible = false; all.push(hard)
    g.userData.i = i; g.scale.setScalar(p.len); g.position.set(...spots(i)); const tag = label(p.name); tag.position.y = (p.tall + .1) / p.len; tag.scale.multiplyScalar(1 / p.len); const body = await figure(p, rest); await wear(body, p, rest, { light: true, hair: { level: 'middle', most: 9000 } }).catch(e => console.error(e)); g.add(body, hard, tag); scene.add(g); dirty = true; await new Promise(f => setTimeout(f)) }
  says.textContent = ''; $('#solid').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); for (const h of all) h.visible = on; dirty = true }; window.__people = { view, scene, redraw: () => { dirty = true } }
} catch (e) { console.error(e); says.textContent = 'This page could not start. It needs WebGL and WebAssembly.' }
