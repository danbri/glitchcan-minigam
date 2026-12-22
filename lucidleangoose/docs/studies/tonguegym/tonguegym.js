// Draws and sounds the state of ../../../tonguegym/src/ (Rust, as WebAssembly). No physics and no pose is computed here.
import { pick } from './synth.js?v=1'
const $ = s => document.querySelector(s), canvas = $('#view'), ctx = canvas.getContext('2d'), pairs = $('#pairs'), px = pairs.getContext('2d'), query = new URLSearchParams(location.search)
const VOWELS = [['IY', 'ee', 'beet'], ['IH', 'i', 'bit'], ['EH', 'e', 'bet'], ['AE', 'a', 'bat'], ['AA', 'ah', 'father'], ['AO', 'aw', 'caught'], ['UH', 'oo', 'book'], ['UW', 'oo', 'boot']], STOPS = ['b', 'd', 'g']
const TARGET = [[343, 2323, 3005], [429, 2034, 2687], [588, 1803, 2604], [591, 1930, 2595], [756, 1309, 2535], [656, 1023, 2521], [469, 1123, 2435], [380, 992, 2355]], TOL = [.10, .10, .14]
const PAIRS = [[0, 1, 'root forward', 'body back, down'], [3, 2, 'body up, back', 'front down'], [4, 5, 'tip up', 'tip down'], [6, 7, 'narrow', 'flat'], [8, 9, 'jaw shut', 'jaw open'], [10, 11, 'lips shut', 'lips open'], [12, 13, 'hyoid up', 'hyoid down'], [14, 15, 'breath in', 'breath out'], [17, 16, 'folds shut', 'folds open'], [18, 19, 'pitch up', 'pitch down'], [20, 21, 'velum up', 'velum down']]
const NS = 11, NR = 4, NZ = 3, NODE = 136, PUSH = NODE + 396, id = (i, r, z) => (i * NR + r) * NZ + z, HINGE = [-.6, 3.6]
for (const [e, l] of [['#v1', VOWELS], ['#v2', VOWELS]]) l.forEach((v, i) => $(e).add(new Option(`${v[1]} (${v[2]})`, i)))
STOPS.forEach((c, i) => $('#c').add(new Option(c, i)))
let held = false, w, wall, strands, s, clock = 0, last = 0, slow = false, zoom = 1, yaw = .5, mode = +(query.get('mode') ?? 0), trace = [], said = null, tries = 0, muted = false, audio, node, out = []
for (const k of ['v1', 'c', 'v2', 'wet', 'strength', 'lump']) $('#' + k).value = query.get(k) ?? { v1: 4, c: 1, v2: 0, wet: 1, strength: 1, lump: 0 }[k]
if (query.get('block') == 1) $('#block').setAttribute('aria-pressed', true)
const val = k => +$('#' + k).value, read = (p, n) => new Float32Array(w.memory.buffer, p, n).slice(), blocked = () => $('#block').getAttribute('aria-pressed') === 'true'
const says = h => { if ($('#says').innerHTML !== h) $('#says').innerHTML = h }
function body() {
  w.body(val('strength'), val('lump'), blocked() ? .18 : 0); const x = val('wet')
  const shown = { wet: x < .15 ? 'very dry' : x < .75 ? 'dry' : x <= 1.25 ? 'normal' : 'flooded', strength: Math.round(val('strength') * 100) + '%', lump: val('lump') === 0 ? 'normal' : (val('lump') > 0 ? 'lower ' : 'higher ') + Math.abs(val('lump') * 10).toFixed(1) + ' mm' }
  for (const k in shown) $('#' + k).nextElementSibling.value = shown[k]
  const o = []; if (x < .8 || x > 1.2) o.push('wetness'); if (Math.abs(val('strength') - 1) > .121) o.push('strength'); if (Math.abs(val('lump')) > .101) o.push('palate'); if (blocked()) o.push('blocked jaw'); if ([(2 * val('v1') + 3) % 8, (2 * val('v1') + 6) % 8].includes(val('v2'))) o.push('this pair of vowels')
  $('#note').textContent = o.length ? 'Outside what it practised: ' + o.join(', ') + '.' : 'Inside the range that it practised.'
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode == mode))
  const q = new URLSearchParams({ mode }); for (const k of ['v1', 'c', 'v2', 'wet', 'strength', 'lump']) q.set(k, val(k)); if (blocked()) q.set('block', 1); history.replaceState(null, '', '?' + q)
}
async function sound() { // only from a tap
  if (muted) return; if (audio) { audio.resume(); return }
  audio = new AudioContext({ latencyHint: 'interactive' }); await audio.audioWorklet.addModule('voice.js?v=1'); node = new AudioWorkletNode(audio, 'tongue-voice', { numberOfInputs: 0, outputChannelCount: [1] }); const g = audio.createGain(); g.gain.value = 1.2; node.connect(g).connect(audio.destination)
}
function say(again) { const same = said && said.join() === [val('v1'), val('c'), val('v2')].join(); tries = again && same ? Math.min(tries + 1, 9) : 0; said = [val('v1'), val('c'), val('v2')]; w.say(...said, mode, 14, tries ? 0 : 1); trace = []; body() }
const word = () => VOWELS[said[0]][1] + STOPS[said[1]] + VOWELS[said[2]][1]
function tick() {
  s = read(w.tick(), 600); if (node && !muted) out.push(pick(s))
  if (said && trace.length < 92) trace.push([s[10], s[11], s[12], s[9], s[30], s[1]])
  if (said && s[1]) says(s[2] ? `“${word()}” is correct<small>Both vowels and the closure are inside the limits.</small>` : `“${word()}” is not correct<small>Missed: ${[s[3] ? '' : 'first vowel', s[4] ? '' : 'closure', s[5] ? '' : 'second vowel'].filter(Boolean).join(', ')}</small>`)
  else if (said) says(`“${word()}”<small>Attempt ${tries + 1} · ${['practised', 'script', 'reflexes only'][mode]}</small>`)
  else says('Quiet breathing<small>Tap “Say it” to hear it</small>')
}
// ---- drawing: the far half of the head, cut along the middle, seen a little from the front
let W, H, K, OX, OY, CY, SY
const P = (x, y, z = 0) => [OX + (x * CY + z * SY) * K, OY - (y - z * .10) * K]
const poly = (pts, fill, stroke, lw = 1) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill() } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke() } }
const blob = (x, y, rx, ry, fill, stroke) => { const p = P(x, y); ctx.beginPath(); ctx.ellipse(p[0], p[1], rx * K, ry * K, 0, 0, 7); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke() } }
const mix = (a, b, k) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * Math.min(1, Math.max(0, k)))).join()})`
function draw() {
  const cw = canvas.clientWidth, ch = canvas.clientHeight, d = Math.min(devicePixelRatio, 2); if (canvas.width !== Math.round(cw * d) || canvas.height !== Math.round(ch * d)) { canvas.width = Math.round(cw * d); canvas.height = Math.round(ch * d) }
  W = cw; H = ch; const graph = Math.min(110, H * .26), area = H - graph; CY = Math.cos(yaw); SY = Math.sin(yaw); K = Math.min(W / 13, area / 13.5) * zoom; OX = W * .5 - 3.6 * CY * K; OY = 44 + (area - 44) * .5 - 1.9 * K
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.lineJoin = ctx.lineCap = 'round'; ctx.fillStyle = '#1b383b'; ctx.fillRect(0, 0, W, H)
  const n = wall[0], lump = val('lump'), L = i => wall.subarray(1 + 5 * i, 6 + 5 * i), at = (i, q, off = 0) => { const a = L(i), b = L(Math.min(n - 1, i + 1)), c = L(Math.max(0, i - 1)); const dx = b[0] - c[0], dy = b[1] - c[1], l = Math.hypot(dx, dy) || 1, e = a[2] * q * q + lump * a[4] - off; return [a[0] + dy / l * e, a[1] - dx / l * e, a[3] * q] }
  const end = (() => { for (let i = 0; i < n; i++) if (L(i)[0] > 6.35) return i; return n })()
  const X = i => s[NODE + 3 * i], node3 = i => [X(i), s[NODE + 3 * i + 1], s[NODE + 3 * i + 2]], jaw = s[14], cj = Math.cos(jaw), sj = Math.sin(jaw), J = (x, y, z = 0) => { const a = x - HINGE[0], b = y - HINGE[1]; return P(cj * a + sj * b + HINGE[0], cj * b - sj * a + HINGE[1], z) }
  const wet = Math.min(1, s[32]), hx = 2.2 + s[15], hy = -5.4 + s[16]
  // head behind the cut
  const skin = (pts, fill) => { ctx.beginPath(); const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; ctx.moveTo(...m(pts[n - 1], pts[0])); pts.forEach((p, i) => ctx.quadraticCurveTo(...p, ...m(p, pts[(i + 1) % n]))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill() }
  const lipU = [7.55 + .6 * s[19], .1 + s[17]], lipL = [7.45 + .6 * s[19] + .9 * sj * 0, lipU[1] - s[20]]
  skin([P(-1.4, -9.5), P(-1.4, -8.6), P(-1.5, 0), P(-1.8, 3.4), P(1, 5.4), P(6.6, 5.2), P(7.8, 4.2), P(9.4, 2.5), P(9.2, 1.9), P(8, 1.6), P(6.6, .6), J(6.4, -1.8), J(7.6, -2.6), J(7.5, -3.6), J(6, -4.3), P(4.2, -5.6), P(3.8, -8.6), P(3.8, -9.5)], '#4b3a3b')
  poly([J(-.4, 3.2, 3), J(.9, -1.6, 3), J(5.4, -3.2, 1.6), J(6.9, -3.1, 0), J(6.9, -1.4, 0), J(5.4, -1.2, 1.7), J(1.7, -.2, 2.6), J(.6, 3.2, 3)], '#5d5148')
  // nose passage and the velum port
  const port = Math.min(1, Math.max(0, s[28]) / .5); poly([P(.25, 1.1), P(1.3, 2.35), P(3.5, 2.95), P(7.2, 2.6), P(8.1, 1.95), P(7.4, 1.75), P(4, 2.4), P(1.7, 1.95), P(.75, .9)], '#201718'); if (port > .03) { ctx.save(); poly([P(.05, .4), P(.5, 1.2)], null, '#201718', K * .55 * port); ctx.restore() }
  // roof and back wall of the far half
  for (let i = 0; i < end - 2; i += 3) for (let q = 3; q >= 0; q--) { const a = at(i, q / 4), b = at(Math.min(end, i + 3), q / 4), c = at(Math.min(end, i + 3), (q + 1) / 4), e = at(i, (q + 1) / 4); poly([P(...a), P(...b), P(...c), P(...e)], mix([176, 98, 98], [92, 48, 54], q / 4), null) }
  // flesh and bone above the cut line
  { const up = [], down = []; for (let i = 0; i <= end; i += 2) { up.push(P(...at(i, 0, .45).slice(0, 2))); down.push(P(...at(i, 0).slice(0, 2))) } poly([...down, ...up.reverse()], '#c98a83'); poly(down, null, mix([190, 160, 150], [255, 214, 208], wet), 1.5) }
  poly([P(6.35, .75), P(6.75, .85), P(6.95, -.05), P(6.72, -.12)], '#f2ecdc', '#0004')
  // lower jaw
  poly([J(5.55, -3.15), J(6.6, -3.35), J(7.05, -2.7), J(6.85, -1.45), J(6.35, -1.4), J(5.75, -2.2)], '#d8cfb6', '#0004'); poly([J(6.45, -1.5), J(6.8, -1.5), J(6.72, -.25), J(6.5, -.25)], '#f2ecdc', '#0004')
  // tongue: upper surface of the far half, tip side, then the cut face
  const quad = (a, b, c, e, fill) => { const q = [a, b, c, e].map(i => P(...node3(i))); poly(q, fill, fill, .7) }
  for (let z = NZ - 2; z >= 0; z--) for (let i = 0; i < NS - 1; i++) { const a = node3(id(i, 3, z)), b = node3(id(i + 1, 3, z)), c = node3(id(i, 3, z + 1)), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...nn) || 1, k = Math.abs(nn[1] * .7 + nn[0] * .5) / l; quad(id(i, 3, z), id(i + 1, 3, z), id(i + 1, 3, z + 1), id(i, 3, z + 1), mix([150, 62, 70], [236, 138, 138], k)) }
  for (let z = NZ - 2; z >= 0; z--) for (let r = 0; r < NR - 1; r++) quad(id(NS - 1, r, z), id(NS - 1, r + 1, z), id(NS - 1, r + 1, z + 1), id(NS - 1, r, z + 1), '#d87f80')
  const rim = []; for (let i = 0; i < NS; i++) rim.push(P(...node3(id(i, 3, 0)))); for (let r = 2; r >= 0; r--) rim.push(P(...node3(id(NS - 1, r, 0)))); for (let i = NS - 2; i >= 0; i--) rim.push(P(...node3(id(i, 0, 0)))); poly(rim, '#a8434d', '#ffc4be', 1.5)
  // muscle strands on the cut face and in the far half: thin at rest, bright with activation
  for (let q = 0; q < strands[0]; q++) { const [k, x, y, z, b, m] = strands.subarray(1 + 6 * q, 7 + 6 * q), e = s[48 + m]; const far = k === 0 ? x % NZ : z > .5 ? 2 : 0; if (m === 6) continue; const p = k === 0 ? P(...node3(x)) : k === 1 ? J(x, y, z) : k === 3 ? P(x + s[15], y + s[16], z) : P(x, y, z); ctx.globalAlpha = (far ? .25 : .5) + .5 * Math.min(1, e * 2); poly([p, P(...node3(b))], null, mix([110, 38, 46], [255, 206, 92], e * 2.2), .7 + 3 * e) } ctx.globalAlpha = 1
  // lips
  { const [x, y] = lipU, [u, v] = lipL; skin([P(6.75, 1), P(7.4, 2), P(9.4, 1.75), P(8.5, 1.35), P(x + .55, y + .8), P(x + .75, y + .1), P(x - .1, y - .12), P(6.95, y + .35)], '#a8766c'); skin([P(x - .35, y + .45), P(x + .3, y + .75), P(x + .8, y + .3), P(x + .3, y - .1), P(x - .4, y - .02)], '#d98079')
    skin([J(6.95, -1.2), P(u - .25, v), P(u + .7, v + .05), P(u + .6, v - .9), J(7.7, -2.1), J(8, -3.2), J(7.1, -4), J(6.4, -3.6), J(7.05, -2.6)], '#a8766c'); skin([P(u - .4, v + .02), P(u + .25, v + .1), P(u + .75, v - .3), P(u + .3, v - .8), P(u - .35, v - .5)], '#d98079') }
  // hyoid bone, larynx and the gap between the folds
  poly([P(hx - .6, hy - .3), P(hx + .5, hy - .3), P(hx + .1, hy - 2.9), P(hx - 1.6, hy - 2.9)], '#6d5a55'); blob(hx, hy, .38, .2, '#e6dcc6', '#0004')
  { const g = Math.min(1, Math.max(0, s[27]) / .5), a = P(hx - .75, hy - 1.8), r = .55 * K; ctx.fillStyle = '#171011'; ctx.beginPath(); ctx.ellipse(a[0], a[1], r, r * .55, 0, 0, 7); ctx.fill(); ctx.strokeStyle = s[30] ? '#ffce5c' : '#f0b7ae'; ctx.lineWidth = Math.max(2, r * .3); for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(a[0] - r, a[1]); ctx.lineTo(a[0] + r * .9, a[1] + k * r * .5 * g); ctx.stroke() } }
  // contact
  for (let i = 0; i < NS; i++) for (let z = 0; z < NZ; z++) { const f = s[PUSH + i * NZ + z] / 1e5; if (Math.abs(f) > .02) { const p = P(...node3(id(i, 3, z))); ctx.fillStyle = f > 0 ? '#ffb347' : '#7fd4ff'; ctx.beginPath(); ctx.arc(p[0], p[1], 2.5 + 2 * Math.sqrt(Math.abs(f)), 0, 7); ctx.fill() } }
  if (s[21] > 2e3) { const p = P(lipU[0], lipU[1]); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(...p, 5, 0, 7); ctx.fill() }
  // lungs and pressure, small
  { const x = W - 38, y = area - 92, r = 10 + 13 * (s[22] - 2000) / 2500; ctx.fillStyle = '#c98a83'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + k * r * .62, y, r * .52, r, 0, 0, 7); ctx.fill() } ctx.fillStyle = '#edf6f3'; ctx.font = '11px system-ui'; ctx.textAlign = 'right'; [`lungs ${(s[22] / 1000).toFixed(1)} L`, `pressure ${Math.round(s[23]) + 0} cm`, `in mouth ${Math.round(s[24]) + 0} cm`, s[30] ? `voice ${s[31].toFixed(0)} Hz` : s[23] < -.2 ? 'air in' : s[25] + s[26] > 30 ? 'air out' : ''].forEach((q, i) => ctx.fillText(q, W - 10, y + 38 + 14 * i)) }
  // graph
  const gx = 34, gw = W - gx - 8, gy = area, gh = graph - 14, T = t => gx + t / 80 * gw, F = f => gy + gh - Math.log(f / 250) / Math.log(3600 / 250) * gh; ctx.fillStyle = '#102526'; ctx.fillRect(0, gy - 6, W, graph + 6); ctx.fillStyle = '#9fb8b3'; ctx.font = '10px system-ui'; ctx.textAlign = 'right'; for (const f of [300, 1000, 3000]) { ctx.fillText(f, gx - 4, F(f) + 3); ctx.fillStyle = '#ffffff14'; ctx.fillRect(gx, F(f), gw, 1); ctx.fillStyle = '#9fb8b3' }
  if (said) { const [a, b, c] = [s[6], s[7], s[8]]; ctx.fillStyle = '#00000066'; ctx.fillRect(T(b - 3), gy, T(6) - T(0), gh); for (const [t, v] of [[a, said[0]], [c, said[2]]]) for (let i = 0; i < 3; i++) { ctx.fillStyle = '#9ae7d855'; const y1 = F(TARGET[v][i] * Math.exp(TOL[i])), y2 = F(TARGET[v][i] * Math.exp(-TOL[i])); ctx.fillRect(T(t - 2.5), y1, T(5) - T(0), y2 - y1) }
    for (let i = 0; i < 3; i++) { ctx.strokeStyle = ['#ffbe79', '#ffe08a', '#f5a3a3'][i]; ctx.lineWidth = 2; ctx.beginPath(); let on = false; trace.forEach((q, t) => { if (t > 80) return; if (q[3] <= .05) { on = false; return } on ? ctx.lineTo(T(t), F(q[i])) : ctx.moveTo(T(t), F(q[i])); on = true }); ctx.stroke() } ctx.fillStyle = '#ffb347'; trace.forEach((q, t) => { if (q[3] <= .05 && t <= 80) ctx.fillRect(T(t), gy + gh - 3, gw / 80 + .5, 4) }) }
  else { ctx.textAlign = 'center'; ctx.font = '13px system-ui'; ctx.fillText('The formants (Hz) of the word appear here.', gx + gw / 2, gy + gh / 2) }
}
function drawPairs() { const cw = pairs.clientWidth, ch = pairs.clientHeight, d = Math.min(devicePixelRatio, 2); if (!cw) return; if (pairs.width !== Math.round(cw * d)) { pairs.width = Math.round(cw * d); pairs.height = Math.round(ch * d) } px.setTransform(d, 0, 0, d, 0, 0); px.clearRect(0, 0, cw, ch); const h = ch / PAIRS.length, m = cw / 2; px.font = '12px system-ui'; PAIRS.forEach(([a, b, p, q], i) => { const y = i * h, u = x => Math.min(1, s[48 + x] * 1.6) * (m - 4); px.fillStyle = '#ffffff0d'; px.fillRect(0, y + 2, cw, h - 4); px.fillStyle = '#e0694f'; px.fillRect(m - 1 - u(a), y + 2, u(a), h - 4); px.fillStyle = '#4fa3c9'; px.fillRect(m + 1, y + 2, u(b), h - 4); px.fillStyle = '#edf6f3'; px.textAlign = 'left'; px.fillText(p, 6, y + h / 2 + 4); px.textAlign = 'right'; px.fillText(q, cw - 6, y + h / 2 + 4) }) }
function frame(t) {
  requestAnimationFrame(frame); if (held) return; clock += Math.min(.08, (t - last) / 1000) * 100 * (slow ? .2 : 1); last = t; while (clock >= 1) { clock--; tick() }
  if (out.length) { node.port.postMessage(out); out = [] } draw(); drawPairs()
}
// ---- controls
$('#say').onclick = () => { sound(); say(false) }; $('#again').onclick = () => { sound(); say(true) }
for (const k of ['v1', 'c', 'v2']) $('#' + k).onchange = body
for (const k of ['strength', 'lump']) $('#' + k).oninput = body
$('#wet').oninput = () => { w.wet(val('wet')); body() }
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => { mode = +b.dataset.mode; body() }
$('#block').onclick = e => { e.currentTarget.setAttribute('aria-pressed', !blocked()); body() }
$('#slow').onclick = e => { slow = !slow; e.currentTarget.setAttribute('aria-pressed', slow) }
$('#mute').onclick = e => { muted = !muted; e.currentTarget.setAttribute('aria-pressed', muted); if (audio) muted ? audio.suspend() : audio.resume() }
$('#swallow').onclick = () => { w.swallow(); let n = 0; const t = setInterval(() => { $('#wet').value = s[32]; body(); if (++n > 12) clearInterval(t) }, 100) }
const fingers = new Map(); let spread = 0
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); spread = 0 })
canvas.addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; const old = fingers.get(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) yaw = Math.min(1.1, Math.max(-.3, yaw + (e.clientX - old[0]) * .006)); else if (fingers.size === 2) { const [a, b] = [...fingers.values()], r = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) zoom = Math.min(3, Math.max(.7, zoom * r / spread)); spread = r } })
for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => { fingers.delete(e.pointerId); spread = 0 })
try {
  const get = async f => { const r = await fetch(f); return r.ok ? r.arrayBuffer() : null }, [code, policy] = await Promise.all([get('tonguegym.wasm?v=3'), get('policy.bin?v=3')])
  w = (await WebAssembly.instantiate(code, {})).instance.exports
  if (policy) { const p = w.alloc(policy.byteLength); new Uint8Array(w.memory.buffer).set(new Uint8Array(policy), p); w.init(p, policy.byteLength) } else { w.init(0, 0); $('[data-mode="0"]').disabled = true; if (!mode) mode = 1; $('[data-mode="0"]').textContent = 'Practised: soon' }
  let p = w.shape(), n = read(p, 1)[0]; wall = read(p, 1 + 5 * n); p = w.strands(); n = read(p, 1)[0]; strands = read(p, 1 + 6 * n)
  w.wet(val('wet')); body(); for (let i = 0; i < 60; i++) s = read(w.tick(), 600)
  window.__tonguegym = { state: () => s, say: () => say(false), trace: () => trace, hold: () => { held = true }, step: k => { for (let i = 0; i < k; i++) tick(); draw(); drawPairs() }, yaw: y => yaw = y }
  requestAnimationFrame(t => { last = t; frame(t) })
} catch (e) { says('This page did not start<small>' + String(e.message).replace(/[<&]/g, '') + '</small>'); throw e }
