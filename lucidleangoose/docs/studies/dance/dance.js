// A person dances to live sound. The body, the ears, the sense of the beat, the network and the band are Rust (rummage/dance-page) as WebAssembly, the
// same code as in practice. This file plays sound, gives the raw samples to the ears at the moment when they can be heard, and draws. Record: docs/people-body/dance.md
import * as T from '../../../../trees/vendor/three.module.min.js'
import { NB, figure, skin } from '../rummage/figure.js?v=10'
import { PEOPLE } from '../rummage/people.js?v=5'
import { personLight } from '../faces/light.js?v=4'
import { bodyFace } from '../faces/body.js?v=35'
import { RESTING } from '../faces/expressions.js?v=7'
import { orbit, buttons } from '../faces/orbit.js?v=4'
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], says = $('#says'), canvas = $('#world'), stage = $('#stage')
const LINKS = 24, ACT = 228, HITS = 290, STYLE = 450, SIZE = 460, NM = 62
const LIKES = ['bounce', 'sway of the body', 'turn of the hips', 'twist of the chest', 'bend to the side', 'arms', 'head', 'knees and heels']
let w, who = PEOPLE[0], rest = [], state, was, now_, mesh, world, muscles, ring, gl, scene, camera, code
let face = null, faceAt = 0
let cam
const seen = {}
const get = async u => { const r = await fetch(u); if (!r.ok) throw Error(u); return r.arrayBuffer() }
const fetchState = () => { const at = w.d_state(); return new Float32Array(w.memory.buffer, at, SIZE).slice() } // the call can move the memory

// ---- Sound. `heard` holds blocks of sound with their time; the ears get a block when the loudspeaker plays it, not when it is made.
let ctx, tap, gain, from = 'band', on = false, blocks = [], source, stream, made = 0, truth = [], music = 1, seed = 1, late = 0, lag = 0, speaker = 0, busy = false
/** The time (audio clock) of the sound that leaves the loudspeaker now. */
function audible() { if (!ctx) return 0; const t = ctx.getOutputTimestamp?.(), guess = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0); if (from === 'mic') return ctx.currentTime
  let a = guess; if (t && t.contextTime > 0 && t.performanceTime > 0) { const b = t.contextTime + (performance.now() - t.performanceTime) / 1000; if (Math.abs(b - ctx.currentTime) < .6) a = Math.min(b, ctx.currentTime) } speaker += (ctx.currentTime - a - speaker) * .05; return a }
async function audio() {
  if (ctx) return ctx.resume(); ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); await Promise.race([ctx.resume(), new Promise(f => setTimeout(f, 500))]); await ctx.audioWorklet.addModule('tap.js?v=2')
  tap = new AudioWorkletNode(ctx, 'tap', { outputChannelCount: [2] }); gain = ctx.createGain(); tap.connect(gain).connect(ctx.destination); tap.port.onmessage = e => { if (on) blocks.push(e.data) }; w.d_ears(ctx.sampleRate); loud() }
const loud = () => { const v = $('#volume').value / 100; if (gain) gain.gain.setTargetAtTime(from === 'mic' ? 0 : v * v * 1.6, ctx.currentTime, .02) }
function newBand(keep) { const bpm = w.b_new(ctx?.sampleRate ?? 48000, FAMILIES[music % FAMILIES.length], 700 + music); if (keep) w.b_set(0, +$('#tempo').value); else { $('#tempo').value = Math.round(bpm); $('#swing').value = 0 } w.b_set(1, $('#swing').value / 300); wild(); show() }
/** Surprises: events at the bars, and a tempo that drifts. Without them the tempo is exactly the number of the slider. */
const wild = () => { w.b_set(2, seen.wild ? .3 : 0); w.b_set(5, seen.wild ? .008 : 0) }
const FAMILIES = [0, 6, 3, 1, 4, 7, 2, 5, 9, 10, 8, 11, 12]
function playBand() { if (from !== 'band' || !on) return; made = Math.max(made, ctx.currentTime + .05); while (made < ctx.currentTime + Math.min(2, Math.max(.45, 2 * longest))) { const n = 2048, t = { at: made, beat: w.b_truth(0), bps: w.b_truth(1) / 60, on: w.b_truth(3) }, p = w.b_play(n), b = ctx.createBuffer(1, n, ctx.sampleRate); b.copyToChannel(new Float32Array(w.memory.buffer, p, n), 0)
  const s = ctx.createBufferSource(); s.buffer = b; s.connect(tap); s.start(made); s.onended = () => s.disconnect(); truth.push(t); made += n / ctx.sampleRate } if (truth.length > 200) truth.splice(0, 100) }
const drums = []; function drum(k) { if (!on) return; if (!drums[k]) { const n = Math.floor(ctx.sampleRate * .4), p = w.b_drum(ctx.sampleRate, k, n); (drums[k] = ctx.createBuffer(1, n, ctx.sampleRate)).copyToChannel(new Float32Array(w.memory.buffer, p, n), 0) } const s = ctx.createBufferSource(); s.buffer = drums[k]; s.connect(tap); s.start(); s.onended = () => s.disconnect() }
function quiet() { on = false; try { source?.stop?.() } catch {} source?.disconnect(); source = null; stream?.getTracks().forEach(t => t.stop()); stream = null; blocks = []; truth = []; made = 0; if (ctx?.state === 'running') ctx.suspend(); $('#play').textContent = 'Start sound'; $('#note').textContent = '' }
let song
async function start() {
  if (busy) return; busy = true; $('#note').textContent = ''
  try { await audio(); w.d_ears(ctx.sampleRate); hist.length = 0
    if (from === 'mic') { if (!navigator.mediaDevices?.getUserMedia) throw Error('This browser gives no microphone to this page.'); stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).catch(e => { throw Error(e.name === 'NotAllowedError' ? 'The browser did not allow the microphone.' : 'No microphone was found.') }); late = (stream.getAudioTracks()[0].getSettings().latency || .02) + (ctx.baseLatency || 0); source = ctx.createMediaStreamSource(stream); source.connect(tap) } else late = 0
    if (from === 'file') { if (!song) throw Error('Choose a sound file first.'); source = ctx.createBufferSource(); source.buffer = song; source.loop = true; source.connect(tap); source.start(ctx.currentTime + .05) }
    if (from === 'band') { newBand(true) } blocks = []; on = true; loud(); $('#play').textContent = 'Stop sound'; if (from === 'pad') $('#note').textContent = 'Tap the drums. The dancer needs about four even taps to find a beat.'
  } catch (e) { quiet(); $('#note').textContent = e.message } finally { busy = false } }
/** Give the ears all sound that can be heard now. The picture appears about one frame after this. */
function listen() { if (!on) return; playBand(); const a = audible(), room = 1 / 60; let end = 0; while (blocks.length && blocks[0].at + blocks[0].sound.length / ctx.sampleRate <= a + room) { const { at, sound } = blocks.shift(), p = w.d_in(sound.length); new Float32Array(w.memory.buffer, p, sound.length).set(sound); w.d_hear(sound.length); end = at + sound.length / ctx.sampleRate; note(end) }
  if (end) { lag += (Math.max(-.02, a + room - end) - lag) * .03; w.d_late(lag + late) } }

// ---- The strip: hearing, and where she expects the beat.
const hist = []; function note(at) { const s = fetchState(); hist.push([at, s[8], s[9], s[10], Math.max(s[11], s[12], s[13]), s[4], s[5], s[6]]); if (hist.length > 700) hist.splice(0, 200) }
function strip(a) {
  const c = $('#heard'), r = Math.min(2, devicePixelRatio), W = Math.round(c.clientWidth * r), H = Math.round(c.clientHeight * r); if (c.width !== W || c.height !== H) { c.width = W; c.height = H } const g = c.getContext('2d'), k = W / 4, x = t => (t - a + 3) * k; g.clearRect(0, 0, W, H); if (!hist.length) { g.fillStyle = '#c4d6d2'; g.font = `${14 * r}px system-ui`; g.fillText('Silence. Start the sound.', 10 * r, H / 2 + 5 * r); return }
  ['#4fb7ff', '#9ae7d8', '#f3e9a0'].forEach((col, b) => { const y0 = H * (.97 - .29 * b); g.fillStyle = col; for (let i = 1; i < hist.length; i++) { const h = hist[i], X = x(hist[i - 1][0]); if (X < -9 || h[0] - hist[i - 1][0] > .1) continue; const y = Math.min(1, h[1 + b]) * H * .26; g.globalAlpha = .55 + .45 * Math.min(1, h[4]); g.fillRect(X, y0 - y, x(h[0]) - X + .6, y) } }); g.globalAlpha = 1
  g.strokeStyle = '#ffa53c'; g.lineWidth = 2 * r; const mark = (t, s) => { t += lag + late; g.globalAlpha = .15 + .85 * s; g.beginPath(); g.moveTo(x(t), H * .12); g.lineTo(x(t), H); g.stroke() }
  for (let i = 1; i < hist.length; i++) { const p = hist[i - 1], h = hist[i]; if (Math.floor(h[5]) > Math.floor(p[5]) && h[7] > .15 && x(h[0]) > 0) mark(h[0], h[7]) } const l = hist.at(-1); if (l[7] > .15) for (let n = Math.floor(l[5]) + 1; ; n++) { const t = l[0] + (n - l[5]) / l[6]; if (t > a + 1) break; mark(t, l[7]) } g.globalAlpha = 1
  g.fillStyle = '#fff'; if (from === 'band') for (const t of truth) if (t.on) for (let n = Math.ceil(t.beat); n < t.beat + t.bps * 2048 / ctx.sampleRate; n++) { const X = x(t.at + (n - t.beat) / t.bps); if (X > 0 && X < W) { g.beginPath(); g.arc(X, 4 * r, 3 * r, 0, 7); g.fill() } }
  g.fillStyle = '#fff'; g.fillRect(x(a) - r / 2, 0, r, H) }

// ---- Picture.
const place = (b, p) => { const o = LINKS + 12 * b; return new T.Vector3(...[0, 1, 2].map(i => state[o + i] + state[o + 3 + 3 * i] * p[0] + state[o + 4 + 3 * i] * p[1] + state[o + 5 + 3 * i] * p[2])) }
const PAIRS = [...Array(3).fill([1, .26]), ...Array(3).fill([2, -.24]), [3, -.2], [3, -.2], [4, -.07], [4, -.07], [5, -.05], [6, -.05], [7, -.04], ...Array(3).fill([8, -.24]), [9, -.2], ...Array(3).fill([10, -.38]), [11, -.33], ...Array(2).fill([12, -.05]), ...Array(3).fill([13, -.38]), [14, -.33], ...Array(2).fill([15, -.05]), [16, .13], [16, .13]], axisY = new T.Vector3(0, 1, 0)
function drawMuscles() { muscles.visible = !!seen.on; if (!seen.on) return; const count = {}; let k = 0; PAIRS.forEach(([b, l], j) => { const c = count[b] = (count[b] ?? -1) + 1, big = Math.abs(l) > .15 ? .034 : .014
  for (const s of [0, 1]) { const u = Math.min(1, state[ACT + 2 * j + s]), a = c * 1.05 + s * Math.PI, off = [Math.cos(a) * big, 0, Math.sin(a) * big], A = place(b, [off[0], l * .08, off[2]]), d = place(b, [off[0], l * .95, off[2]]).sub(A), m = muscles.children[k++]; m.position.copy(A).addScaledVector(d, .5); m.scale.set(.002 + .011 * u, d.length(), .002 + .011 * u); m.quaternion.setFromUnitVectors(axisY, d.normalize()); m.material.opacity = .35 + .65 * u } }) }
function build() {
  gl = new T.WebGLRenderer({ canvas, antialias: true });; scene = new T.Scene(); scene.background = new T.Color('#1b383b'); scene.fog = new T.Fog('#1b383b', 6, 16); camera = new T.PerspectiveCamera(32, 1, .05, 40)
  personLight(gl, scene)
  const floor = new T.Mesh(new T.CircleGeometry(16, 64), new T.MeshStandardMaterial({ color: '#4d6f6c', roughness: .95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor); const grid = new T.GridHelper(12, 24, '#a7cfc6', '#7ea59f'); grid.position.y = .001; grid.material.transparent = true; grid.material.opacity = .22; scene.add(grid)
  world = new T.Group(); scene.add(world); muscles = new T.Group(); const rod = new T.CylinderGeometry(1, 1, 1, 8); for (let i = 0; i < NM; i++) { const m = new T.Mesh(rod, new T.MeshBasicMaterial({ color: i % 2 ? '#62b8ff' : '#ff5d4d', transparent: true, depthTest: false })); m.renderOrder = 2; muscles.add(m) } world.add(muscles)
  ring = new T.Mesh(new T.RingGeometry(.5, .53, 64), new T.MeshBasicMaterial({ color: '#ffa53c', transparent: true, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = .004; world.add(ring) }
let drawn = 0
// The same face, skin and hair as in the bin page: designed reflexes in ../faces/drive.js, from the drives of her muscles.
// Designed by hand, not learned: a small smile while the beat is sure, attention (brows, fewer blinks) while there is sound and no beat yet. The muscles of the face make it.
let glad = 0, heed = 0
function answer(dt) { const s = state, heard = on && !replay && !s[1], sure = heard ? Math.min(1, Math.max(0, (s[6] - .35) / .45)) : 0, p = sure * (.55 + .45 * Math.min(1, s[7])), a = heard && s[7] > .12 ? 1 - sure : 0; glad += (p - glad) * (1 - Math.exp(-dt / 1.2)); heed += (a - heed) * (1 - Math.exp(-dt / .6))
  const own = RESTING[who.name] ?? {}, more = { zygomaticusMajor: .62 * glad, oculiOrbital: .1 * glad, levatorLabii: .08 * glad, frontalisInner: .16 * heed, frontalisOuter: .12 * heed }, sum = { ...own }; for (const k in more) sum[k] = Array.isArray(own[k]) ? own[k].map(v => v + more[k]) : (own[k] ?? 0) + more[k]
  face.reflex.resting = sum; mesh.userData.signal = { busy: .55 * heed + .1 * glad } }
function drawFace() { if (!face) return; const at = performance.now(), dt = Math.min(.1, (at - faceAt) / 1000) * (replay ? .25 : 1); faceAt = at; answer(dt); face.see(!!seen.on); face.live(dt, state.subarray(LINKS, ACT), { act: state.subarray(ACT, ACT + NM), look: null, pop: 0, down: state[1] > 0 }) }
function draw() {
  const W = stage.clientWidth, H = stage.clientHeight; if (canvas.dataset.size !== W + 'x' + H) { gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); canvas.dataset.size = W + 'x' + H }
  skin(mesh, state.subarray(LINKS, ACT), rest, undefined, 0); drawFace(); drawMuscles(); for (const m of mesh.material) { if (m.transparent !== !!seen.on) { m.transparent = !!seen.on; m.needsUpdate = true } m.opacity = seen.on ? .45 : 1 }
  const beat = state[4] - Math.floor(state[4]), glow = Math.exp(-5 * beat) * state[6]; ring.material.opacity = .1 + .8 * glow; ring.scale.setScalar(1 + .06 * glow)
  const at = performance.now(); cam.draw(Math.min(.1, (at - drawn) / 1000), W, H); drawn = at; gl.render(scene, camera) }
let said = '', held = 0, liked = ''; function tell() { { const v = String(LIKES.map((_, i) => w.d_liked(i).toFixed(2))); if (v !== liked) { liked = v; likes() } } // a new phrase of the music gives a new style
  // the slider follows the real tempo after a jump or a drift
  if (from === 'band' && on && performance.now() - held > 1500) { const t = String(Math.round(w.b_truth(1))); if (t !== $('#tempo').value) { $('#tempo').value = t; show() } }
  const s = now_, sure = s[6], what = !s[3] ? 'The calculation failed' : s[1] ? who.name + ' fell' : replay ? 'Slow replay' : !on ? who.name + ' waits for sound' : sure > .35 ? who.name + ' dances' : s[7] > .12 ? who.name + ' listens for a beat' : who.name + ' hears silence', line = on && sure > .35 && !replay ? `expects ${Math.round(60 * s[5])} beats a minute, ${Math.round(100 * Math.min(1, sure))}% sure` : ''
  if (what + line !== said) { said = what + line; says.replaceChildren(what, Object.assign(document.createElement('small'), { textContent: line })) }
  if (ctx) $('#delay').textContent = `On this device the sound leaves the loudspeaker about ${Math.round(1000 * speaker)} ms after the page makes it. The dancer gets each sound at the moment when you can hear it` + (lag + late > .004 ? `, and looks ahead ${Math.round(1000 * (lag + late))} ms more to correct the rest.` : '.') + ' A wireless loudspeaker can have more delay than the browser reports.' }
function likes() { const v = LIKES.map((n, i) => [w.d_liked(i), n]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]), f = w.d_liked(8), h = w.d_liked(9); $('#likes').textContent = `Style: ${v.join(', ')}. ${f > .6 ? 'Quick' : f < .4 ? 'Slow' : 'Medium'} motion, ${h > .6 ? 'high' : h < .4 ? 'low' : 'medium'} arms.` }

// ---- Time.
let longest = 0, owed = 0, last = 0, clock = 0, replay = null; const tape = []
function step() { was = now_; w.d_step(0); now_ = fetchState(); tape.push(now_); if (tape.length > 240) tape.shift() }
function blend(a, b, t) { state = b.slice(); for (let i = LINKS; i < HITS; i++) state[i] = a[i] + (b[i] - a[i]) * t }
function frame(at) { requestAnimationFrame(frame); if (document.hidden || !mesh) return; longest = Math.max(longest * .98, (at - last) / 1000 || 0); const dt = Math.min(.1, (at - last) / 1000 || 0); last = at; // a slow page makes its music further ahead, or the sound has breaks and she loses the beat
  const rate = 30 / Math.sqrt(who.len)
  if (replay) { replay.at += dt * rate * .25; const i = Math.floor(replay.at); if (i + 1 >= replay.tape.length) endReplay(); else blend(replay.tape[i], replay.tape[i + 1], replay.at - i) }
  if (!replay) { listen(); owed += dt * rate; let n = Math.min(4, Math.floor(owed)); owed -= Math.floor(owed); while (n-- > 0) step(); blend(was, now_, owed) }
  draw(); if (!replay) strip(on ? audible() : hist.at(-1)?.[0] ?? 0); if ((clock += dt) > .15) { clock = 0; tell() } }
function endReplay() { replay = null; $('#slow').setAttribute('aria-pressed', false); if (on) { blocks = []; made = 0; truth = []; ctx.resume() } }
$('#slow').onclick = () => { if (replay) return endReplay(); if (tape.length < 20) return; replay = { tape: tape.slice(-180), at: 0 }; $('#slow').setAttribute('aria-pressed', true); if (on) ctx.suspend() }
document.addEventListener('visibilitychange', () => { if (!on || replay) return; if (document.hidden) { if (from === 'mic') quiet(); else ctx.suspend() } else { blocks = []; made = 0; truth = []; ctx.resume() } })
function fresh() { w.d_new(seed++); was = now_ = state = fetchState(); owed = 0; tape.length = 0; tell() }

// ---- Controls.
$('#play').onclick = () => { if (replay) endReplay(); on ? quiet() : start() }; $('#push').onclick = () => { if (!replay) w.d_push(-Math.cos(cam.view.yaw) * 14, Math.sin(cam.view.yaw) * 14) }; $('#style').onclick = () => { w.d_style(Math.floor(Math.random() * 1e9)); likes() }; $('#again').onclick = fresh
for (const b of $$('[data-from]')) b.onclick = () => { quiet(); from = b.dataset.from; for (const c of $$('[data-from]')) c.setAttribute('aria-pressed', c === b); for (const [id, k] of [['band', 'band'], ['mic', 'mic'], ['file', 'file'], ['pads', 'pad']]) $('#' + id).hidden = from !== k }
const show = () => { $('#tempo').nextElementSibling.value = $('#tempo').value; $('#swing').nextElementSibling.value = $('#swing').value + '%'; $('#volume').nextElementSibling.value = $('#volume').value + '%' }
$('#tempo').oninput = () => { held = performance.now(); show(); w.b_set(0, +$('#tempo').value) }; $('#swing').oninput = () => { show(); w.b_set(1, $('#swing').value / 300) }; $('#volume').oninput = () => { show(); if (ctx) loud() }
$('#track').onclick = () => { music++; newBand() }; $('#wild').onclick = e => { seen.wild = !seen.wild; e.currentTarget.setAttribute('aria-pressed', seen.wild); wild() }
for (const b of $$('[data-event]')) b.onclick = () => { w.b_event(+b.dataset.event); if (b.dataset.event === '0') setTimeout(() => { $('#tempo').value = Math.round(w.b_truth(1)); show() }, 50) }
$('#muscles').onclick = e => { seen.on = !seen.on; e.currentTarget.setAttribute('aria-pressed', seen.on) }
for (const b of $$('[data-pad]')) { const hit = () => { drum(+b.dataset.pad); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 90) }; let by = 0; b.onpointerdown = () => { by = performance.now(); hit() }; b.onclick = () => { if (performance.now() - by > 700 || !by) hit(); by = 0 } }
$('#pick').onchange = async e => { const f = e.target.files[0]; if (!f) return; quiet(); $('#note').textContent = 'Reading the file'; try { await audio(); song = await ctx.decodeAudioData(await f.arrayBuffer()); ctx.suspend(); $('#note').textContent = 'Ready. Press Start.' } catch { song = null; $('#note').textContent = 'This browser cannot read this file.' } }

try {
  const [c, net] = await Promise.all([get('dance.wasm?v=5'), get('dance-policy.bin?v=6')]); code = c; w = (await WebAssembly.instantiate(code, {})).instance.exports; build(); cam = orbit(T, canvas, camera, { yaw: .3, pitch: .1, far: 4, up: 42, face: 1, fit: a => Math.max(.915 / Math.max(.4, 1 - 84 / stage.clientHeight), .72 / a), pick: () => [mesh], head: () => place(16, [.02, .06, 0]).multiplyScalar(who.len), body: () => { const c = place(0, [0, 0, 0]).multiplyScalar(who.len); return c.set(c.x * .5, state[1] > 0 ? .35 : .84 * who.tall / 1.8, c.z * .5) } }); buttons(cam, $('#face'), $('#whole')); { const room = w.d_room(net.byteLength); new Uint8Array(w.memory.buffer, room, net.byteLength).set(new Uint8Array(net)) } if (!w.d_learned()) throw Error('The network does not fit the body.')
  const pick = $('#who'), be = async n => { const next = PEOPLE[n]; pick.disabled = true; says.textContent = 'Loading ' + next.name; w.d_who(n); const r = Array.from({ length: NB }, (_, b) => [0, 1, 2].map(k => w.d_rest(b, k))), keep = mesh; mesh = null; face = null; if (keep) { world.remove(keep); keep.geometry.dispose() } who = next; rest = r; world.scale.setScalar(who.len); w.d_new(seed); fresh(); const m = await figure(who, rest), f = await bodyFace(m, who, rest).catch(e => { console.error(e); return null }); face = f; world.add(m); mesh = m; said = ''; canvas.setAttribute('aria-label', who.name + ' dances on the spot. Drag to turn, two fingers to slide and zoom, double tap to centre.'); pick.disabled = false }
  pick.append(...PEOPLE.map((p, i) => new Option(`${p.name}, ${p.age} years, ${p.tall.toFixed(2)} m`, i))); const asked = new URLSearchParams(location.search).get('who')?.toLowerCase(); pick.value = Math.max(0, PEOPLE.findIndex(p => p.name.toLowerCase() === asked)); await be(+pick.value); likes(); newBand(); $('#play').disabled = false
  let turn = Promise.resolve(); pick.onchange = () => { const n = +pick.value; history.replaceState(null, '', '?who=' + PEOPLE[n].name.toLowerCase()); turn = turn.then(() => be(n)).catch(e => { console.error(e); says.textContent = 'This person could not load.'; pick.disabled = false }) }
  /** For tests: `run` gives seconds of the band to the ears without a loudspeaker, one control step at a time. */
  window.__dance = { w, cam, face: () => face, answer: (dt, s) => { state = s; const was = on; on = true; answer(dt); on = was; return [glad, heed] }, view: cam.view, seen, state: () => now_, hist, truth, sound: () => ({ on, lag, late, speaker, queue: blocks.length, rate: ctx?.sampleRate, state: ctx?.state }), draw: () => { state = now_; draw() }, run(secs, band = true) { for (let t = 0; t < secs; t += Math.sqrt(who.len) / 30) { if (band) { const n = Math.round(48000 * Math.sqrt(who.len) / 30), p = w.b_play(n), s = new Float32Array(w.memory.buffer, p, n).slice(), q = w.d_in(n); new Float32Array(w.memory.buffer, q, n).set(s); w.d_hear(n) } step() } return [w.b_truth(0), now_[4], now_[5], now_[6], now_[1]] } }
  requestAnimationFrame(frame)
} catch (e) { console.error(e); says.textContent = 'This page could not start. It needs WebGL and WebAssembly.' }
