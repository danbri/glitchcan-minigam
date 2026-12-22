// Draws the state of ../../../rummage/src/ (Rust, as WebAssembly). No physics and no pose is computed here.
const $ = s => document.querySelector(s), canvas = $('canvas'), ctx = canvas.getContext('2d'), query = new URLSearchParams(location.search)
const says = html => { if ($('#says').innerHTML !== html) $('#says').innerHTML = html }
const sliders = ['rim', 'place', 'strength', 'mu', 'junk'], ARM = 6
let wasm, mode = +(query.get('mode') ?? 0), seed = +(query.get('seed') ?? 1), before, now, clock = 0, last = 0, slow = false, zoom = 1, bin
for (const id of sliders) if (query.has(id)) $('#' + id).value = query.get(id)
const value = id => +$('#' + id).value
const shown = { rim: v => Math.round(v * 100) + ' cm', place: v => Math.round(v * 100) + '%', strength: v => Math.round(v * 100) + '%', mu: v => v.toFixed(2), junk: v => v }
function labels() {
  for (const id of sliders) $('#' + id).nextElementSibling.value = shown[id](value(id))
  const out = []
  if (value('rim') < .61 || value('rim') > .71) out.push('bin height')
  if (value('place') < .2 || value('place') > .8) out.push('core place')
  if (value('strength') < .85 || value('strength') > 1.15) out.push('strength')
  if (value('mu') < .6 || value('mu') > 1) out.push('friction')
  if (value('junk') > 3) out.push('rubbish')
  $('#note').textContent = out.length ? 'Outside what it practised: ' + out.join(', ') + '.' : 'Inside the range that it practised.'
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode == mode))
}
const read = p => new Float32Array(wasm.memory.buffer, p, 256).slice()
function start() {
  wasm.start(seed, mode, value('rim'), value('place'), value('strength'), value('mu'), value('junk'))
  bin = [0, 1, 2, 3].map(i => wasm.case(i)); before = now = read(wasm.view()); clock = 0; labels()
  const q = new URLSearchParams({ mode, seed }); for (const id of sliders) q.set(id, value(id)); history.replaceState(null, '', '?' + q)
}
function draw(f) {
  const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio, 2)
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d) }
  const k = Math.min(w / 1.25, h / 1.85) * zoom, X = x => w / 2 + (x - .33) * k, Y = y => h * .97 - y * k
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = '#1b383b'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#29484a'; ctx.fillRect(0, Y(0), w, h)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  const OFF = 41, body = i => { const a = before.subarray(OFF + 4 * i, OFF + 4 * i + 4), b = now.subarray(OFF + 4 * i, OFF + 4 * i + 4), l = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * f), c = Math.cos(l[2]), s = Math.sin(l[2]); return { r: b[3], at: (x, y) => [X(l[0] + c * x - s * y), Y(l[1] + s * x + c * y)] } }
  const line = (pts, r, colour) => { ctx.strokeStyle = colour; ctx.lineWidth = 2 * r * k; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.stroke() }
  const disc = (p, r, colour) => { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(p[0], p[1], r * k, 0, 7); ctx.fill() }
  const [rim, near, width, depth] = bin, floor = rim - depth
  // Pelvis and legs are only drawn. The pelvis is fixed in this first experiment.
  line([[X(-.02), Y(.93)], [X(-.05), Y(.5)], [X(-.06), Y(.05)], [X(.06), Y(.04)]], .06, '#33575a')
  ctx.fillStyle = '#0f2224'; ctx.fillRect(X(near), Y(rim), width * k, rim * k)
  const a = Array.from({ length: now[4] }, (_, i) => body(i))
  const muscle = (m, p, q, thick) => { // a spindle between two points on the bones
    const e = now[8 + m], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len, t = thick * k * (1 + .5 * e), mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2
    ctx.fillStyle = `rgb(${120 + 135 * Math.min(1, e * 1.6)},${88 - 40 * e},${84 - 50 * e})`; ctx.beginPath(); ctx.moveTo(...p); ctx.quadraticCurveTo(mx + nx * t, my + ny * t, ...q); ctx.quadraticCurveTo(mx - nx * t, my - ny * t, ...p); ctx.fill()
  }
  line([a[0].at(-.25, 0), a[0].at(.17, 0)], .085, '#3d6669'); disc(a[0].at(.40, .0), .10, '#c9a184'); line([a[0].at(.24, 0), a[0].at(.34, 0)], .045, '#c9a184')
  muscle(0, [X(-.09), Y(.93)], a[0].at(.15, .07), .06); muscle(1, [X(.08), Y(.93)], a[0].at(.12, -.07), .05)
  line([a[1].at(-.15, 0), a[1].at(.15, 0)], .017, '#e6dcc6'); line([a[2].at(-.13, 0), a[2].at(.13, 0)], .013, '#e6dcc6')
  muscle(2, a[0].at(.24, -.07), a[1].at(-.02, .02), .05); muscle(3, a[0].at(.16, .07), a[1].at(-.02, -.02), .045)
  muscle(4, a[1].at(-.13, .025), a[2].at(-.09, .014), .05); muscle(5, a[1].at(-.12, -.025), a[2].at(-.13, -.025), .045)
  muscle(6, a[2].at(-.11, .02), a[3].at(-.03, .014), .026); muscle(7, a[2].at(-.11, -.02), a[3].at(-.03, -.014), .024)
  line([a[3].at(-.03, 0), a[3].at(.028, 0)], .017, '#d4ad90')
  const kx = .012 + .036 * Math.cos(.6632), ky = .036 * Math.sin(.6632)
  line([a[4].at(-.03, 0), a[4].at(.012, 0), a[4].at(kx, -ky)], .0085, '#e3bd9f'); line([a[5].at(-.03, 0), a[5].at(.012, 0), a[5].at(kx, ky)], .0085, '#e3bd9f')
  for (let i = ARM + 1; i < a.length; i++) { const can = Math.abs(a[i].r - .033) < 1e-4; disc(a[i].at(0, 0), a[i].r, can ? '#8ea7b5' : '#d9d6cc'); line([a[i].at(-a[i].r * .5, 0), a[i].at(a[i].r * .5, 0)], .0025, can ? '#5e7583' : '#a9a598') }
  const c = a[ARM]; line([c.at(-.02, 0), c.at(.02, 0)], .008, '#f3e6b0'); for (const s of [-1, 1]) line([c.at(.021 * s, -.003), c.at(.021 * s, .003)], .014, '#c9433a'); line([c.at(.03, 0), c.at(.042, .004)], .002, '#6b4a2a')
  line([[X(near), Y(rim)], [X(near), Y(0)]], .008, '#7fb0a8'); line([[X(near + width), Y(rim)], [X(near + width), Y(0)]], .008, '#7fb0a8'); line([[X(near), Y(floor)], [X(near + width), Y(floor)]], .008, '#7fb0a8')
  for (let i = 0, o = OFF + 4 * now[4]; i < now[5]; i++, o += 3) disc([X(now[o]), Y(now[o + 1])], .003 + .0012 * Math.sqrt(now[o + 2]), '#ffb35c')
}
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (t - last) / 1000); last = t; clock += dt * 30 * (slow ? .25 : 1)
  while (clock >= 1) { clock -= 1; before = now; now = read(wasm.tick()) }
  draw(Math.min(1, clock))
  const s = (now[0] / 30).toFixed(1) + ' s'
  says(now[2] ? `Got it.<small>${s}</small>` : now[1] ? `Missed.<small>${s}. Press Again or New bin.</small>` : now[3] ? `Holding the core<small>${s}</small>` : `Searching<small>${s}</small>`)
}
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = +b.dataset.mode; start() })
$('#again').onclick = start; $('#next').onclick = () => { seed++; start() }; $('#knock').onclick = () => wasm.knock((seed + now[0]) % 2 ? .7 : -.7, 1.1)
$('#slow').onclick = e => { slow = !slow; e.currentTarget.setAttribute('aria-pressed', slow) }
for (const id of sliders) $('#' + id).oninput = () => { if (id === 'strength' || id === 'mu') { wasm.body(value('strength'), value('mu')); labels() } else start() }
const fingers = new Map(); let gap = 0
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); gap = 0 }
canvas.onpointermove = e => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { const [p, q] = [...fingers.values()], g = Math.hypot(p[0] - q[0], p[1] - q[1]); if (gap) zoom = Math.max(.6, Math.min(3, zoom * g / gap)); gap = g } }
canvas.onpointerup = canvas.onpointercancel = e => { fingers.delete(e.pointerId); gap = 0 }
canvas.onwheel = e => { zoom = Math.max(.6, Math.min(3, zoom * Math.exp(-e.deltaY * .001))) }
try {
  const [{ instance }, brain] = await Promise.all([WebAssembly.instantiateStreaming(fetch('rummage.wasm?v=1')), fetch('policy.bin?v=2').then(r => { if (!r.ok) throw Error('policy ' + r.status); return r.arrayBuffer() })])
  wasm = instance.exports; const p = wasm.alloc(brain.byteLength); new Uint8Array(wasm.memory.buffer, p, brain.byteLength).set(new Uint8Array(brain)); wasm.init(p, brain.byteLength)
  start(); window.__rummage = { wasm, state: () => now, start }; requestAnimationFrame(t => { last = t; frame(t) })
} catch (e) { says('The simulation did not load.<small>' + e.message + '</small>') }
