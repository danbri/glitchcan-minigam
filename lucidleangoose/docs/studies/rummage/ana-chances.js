// Her chance of a win over strength x bin height x rubbish: a cube with three maps, coloured and with lines of equal chance, as on a
// weather map. three.js r180 with TSL (WebGPU, or WebGL 2 where there is no WebGPU). Method: docs/people-body/ana-chances.md
import * as T from '../../../../third_party/three/three.webgpu.min.js'
const { texture, uv, float, vec3, vec4, color, mix, smoothstep, fract, fwidth, abs, floor, step, uniform } = T.TSL
const FINE = 81, TALL = 1.25, clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const HARD = '#e8644f', EVEN = '#5a6463', EASY = '#3f93f0'

/// Counts -> chance. Cubic (Catmull-Rom) between the measured points; rubbish is a whole number.
export function chart(data) {
  const [S, H] = [data.strength, data.rim], cell = (who, k, i, j, r) => data[who][clamp(i, 0, S[2] - 1) + S[2] * clamp(j, 0, H[2] - 1) + S[2] * H[2] * r][k] / data.tries
  const w = t => [-.5 * t + t * t - .5 * t ** 3, 1 - 2.5 * t * t + 1.5 * t ** 3, .5 * t + 2 * t * t - 1.5 * t ** 3, -.5 * t * t + .5 * t ** 3]
  const at = (who, u, v, r, k = 0) => { const x = u * (S[2] - 1), y = v * (H[2] - 1), i = Math.min(S[2] - 2, Math.floor(x)), j = Math.min(H[2] - 2, Math.floor(y)), a = w(x - i), b = w(y - j); let s = 0; for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) s += a[m] * b[n] * cell(who, k, i + m - 1, j + n - 1, r); return clamp(s, 0, 1) }
  const unit = (s, h) => [clamp((s - S[0]) / (S[1] - S[0]), 0, 1), clamp((h - H[0]) / (H[1] - H[0]), 0, 1)]
  const chance = (who, s, h, r, k = 0) => at(who, ...unit(s, h), r, k)
  // 95 % interval (Wilson) for the number of tries of one point.
  const range = p => { const n = data.tries, z = 1.96, d = 1 + z * z / n, m = (p + z * z / (2 * n)) / d, e = z / d * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [m - e, m + e] }
  // The setting of the sliders whose chance is nearest to a goal; of equal ones, the one with fewer falls and nearer to normal strength.
  const find = (who, goal, k = 0) => { let best = [9]; for (let r = 0; r < 3; r++) for (let i = 0; i <= 20; i++) for (let j = 0; j <= 25; j++) { const s = +(.5 + .05 * i).toFixed(2), h = +(.55 + .01 * j).toFixed(2), d = Math.abs(chance(who, s, h, r, k) - goal) + .1 * chance(who, s, h, r, 1) + .02 * Math.abs(s - 1); if (d < best[0]) best = [d, s, h, r] } return best.slice(1) }
  return { at, unit, chance, range, find, data }
}

function label(text, size, ink = '#edf6f3', back = '') {
  const c = document.createElement('canvas'), g = c.getContext('2d'), font = '600 44px system-ui,sans-serif'; g.font = font; c.width = Math.ceil(g.measureText(text).width) + 24; c.height = 60; g.font = font
  if (back) { g.fillStyle = back; g.beginPath(); g.roundRect(0, 0, c.width, 60, 16); g.fill() } g.fillStyle = ink; g.textBaseline = 'middle'; g.fillText(text, 12, 32)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); s.scale.set(size * c.width / 60, size, 1); s.renderOrder = 9; return s
}

/// canvas: where to draw. onPick(strength, rim, rubbish): she taps a place on a map.
export async function cube(canvas, map, onPick) {
  const gl = new T.WebGPURenderer({ canvas, antialias: true, alpha: true }); await gl.init(); gl.setClearColor(0, 0)
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 20), view = { yaw: -.62, pitch: .56, far: 1 }, Y = r => (r - 1) * TALL / 2
  const maps = [0, 1, 2].map(r => {
    const tex = new T.DataTexture(new Uint16Array(FINE * FINE), FINE, FINE, T.RedFormat, T.HalfFloatType); tex.magFilter = tex.minFilter = T.LinearFilter
    const lit = uniform(1), m = new T.MeshBasicNodeMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false })
    const p = texture(tex, uv()).r, tens = p.mul(10), band = floor(tens.clamp(0, 9.999)).add(.5).div(10) // colour in steps of 10 points
    const tint = mix(mix(color(HARD), color(EVEN), band.mul(2).clamp(0, 1)), color(EASY), band.mul(2).sub(1).clamp(0, 1))
    const px = fwidth(tens).max(1e-4), near = abs(fract(tens.sub(.5)).sub(.5)).div(px), thin = float(1).sub(smoothstep(.5, 1.4, near)).mul(step(.5, tens)).mul(step(tens, 9.5))
    const half = float(1).sub(smoothstep(1.2, 2.4, abs(tens.sub(5)).div(px))), line = thin.mul(.62).max(half)
    m.colorNode = vec4(mix(tint, vec3(1), line), mix(float(.80), float(1), line).mul(lit))
    const mesh = new T.Mesh(new T.PlaneGeometry(1, 1), m); mesh.rotation.x = -Math.PI / 2; mesh.position.y = Y(r); mesh.renderOrder = r; mesh.userData = { r, tex, lit }; scene.add(mesh); return mesh })
  const frame = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1, TALL, 1)), new T.LineBasicMaterial({ color: '#9fc2bb', transparent: true, opacity: .55 })); scene.add(frame)
  // Marks along the edges: strength in front, bin height at the right side, rubbish up the corner.
  const ends = new T.Group(); scene.add(ends); const put = (t, x, y, z, s = .062) => { const l = label(t, s, '#c4d6d2'); l.position.set(x, y, z); ends.add(l) }, low = -TALL / 2, ticks = []
  for (const s of [.5, .75, 1, 1.25, 1.5]) { put(Math.round(s * 100) + '%', s - 1, low - .03, .59); ticks.push(s - 1, low, .5, s - 1, low, .54) }
  for (const h of [.55, .6, .65, .7, .75, .8]) { const z = .5 - (h - .55) / .25; put(h.toFixed(2), .61, low - .02, z); ticks.push(.5, low, z, .54, low, z) }
  for (const r of [0, 1, 2]) { put(String(r), -.57, Y(r), .5, .075) } put('strength', 0, low - .1, .72, .075); put('bin height (m)', .8, low - .17, 0, .075); put('rubbish', -.5, TALL / 2 + .2, .5, .075)
  const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(ticks, 3)); scene.add(new T.LineSegments(tg, new T.LineBasicMaterial({ color: '#c4d6d2' })))
  const LINES = [.5, .3, .7, .1, .9], numbers = maps.map(() => LINES.map(q => { const l = label(Math.round(q * 100) + '%', .058, '#fff', '#102526cc'); l.visible = false; scene.add(l); return l }))
  const pin = new T.Mesh(new T.SphereGeometry(.024, 20, 14), new T.MeshBasicMaterial({ color: '#ffd08a', depthTest: false, transparent: true })); pin.renderOrder = 8; const rays = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#ffd08a', depthTest: false, transparent: true, opacity: .9 })); rays.geometry.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(18), 3)); rays.renderOrder = 7; scene.add(pin, rays); rays.frustumCulled = false
  let due = false; const paint = () => { if (!due) { due = true; requestAnimationFrame(() => { due = false; draw() }) } }
  function draw() {
    const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return; const key = W + 'x' + H; if (canvas.dataset.size !== key) { canvas.dataset.size = key; gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix() }
    const l = view.far * 3.75 * Math.max(1, .98 / cam.aspect); cam.position.set(l * Math.cos(view.pitch) * Math.sin(-view.yaw), l * Math.sin(view.pitch), l * Math.cos(view.pitch) * Math.cos(view.yaw)); cam.lookAt(0, -.05, 0); gl.render(scene, cam)
  }
  function show(who, k = 0) {
    for (const m of maps) { const { r, tex } = m.userData, d = tex.image.data, v = new Float32Array(FINE * FINE); for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) d[j * FINE + i] = T.DataUtils.toHalfFloat(v[j * FINE + i] = map.at(who, i / (FINE - 1), j / (FINE - 1), r, k)); tex.needsUpdate = true
      // One number on each line of 10, 30, 50, 70 and 90 %, where the line crosses open space.
      const used = []; LINES.forEach((q, n) => { let best = null; for (let j = 5; j < FINE - 5; j++) for (let i = 5; i < FINE - 6; i++) { const a = v[j * FINE + i], b = v[j * FINE + i + 1]; if ((a - q) * (b - q) > 0 || a === b) continue; const room = Math.min(.3, ...used.map(u => Math.hypot(u[0] - i, u[1] - j) / FINE)) - .15 * Math.abs(j / FINE - .3); if (room > .02 && (!best || room > best[0])) best = [room, i, j] }
        const l = numbers[r][n]; l.visible = !!best; if (best) { used.push(best.slice(1)); l.position.set(best[1] / (FINE - 1) - .5, Y(r) + .004, .5 - best[2] / (FINE - 1)) } }) }
    paint()
  }
  function mark(s, h, r) {
    const [u, v] = map.unit(s, h), x = u - .5, z = .5 - v, y = Y(r); pin.position.set(x, y, z); const p = rays.geometry.attributes.position; p.array.set([x, y, z, x, y, .5, x, y, z, .5, y, z, x, low, z, x, -low, z]); p.needsUpdate = true
    for (const m of maps) m.userData.lit.value = m.userData.r === r ? 1 : .72; paint()
  }
  const touch = new Map(); let gap = 0, moved = 0
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); if (!touch.size) moved = 0; touch.set(e.pointerId, [e.clientX, e.clientY]); gap = 0; if (touch.size > 1) moved = 99 })
  canvas.addEventListener('pointermove', e => { const p = touch.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.hypot(dx, dy); touch.set(e.pointerId, [e.clientX, e.clientY])
    if (touch.size === 1) { if (moved > 8) { view.yaw += dx * .008; view.pitch = clamp(view.pitch + dy * .006, .08, 1.5) } } else { const [a, b] = [...touch.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) view.far = clamp(view.far * gap / g, .45, 1.8); gap = g } paint() })
  const aim = new T.Raycaster(); canvas.addEventListener('pointerup', e => { const tap = touch.size === 1 && moved <= 8; touch.delete(e.pointerId); gap = 0; if (!tap) return
    const b = canvas.getBoundingClientRect(); aim.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), cam); const hit = aim.intersectObjects(maps)[0]; if (hit) onPick(+(.5 + Math.round(hit.uv.x * 20) * .05).toFixed(2), +(.55 + Math.round(hit.uv.y * 25) * .01).toFixed(2), hit.object.userData.r) })
  canvas.addEventListener('pointercancel', e => { touch.delete(e.pointerId); gap = 0 }); canvas.addEventListener('wheel', e => { e.preventDefault(); view.far = clamp(view.far * Math.exp(e.deltaY * .001), .45, 1.8); paint() }, { passive: false }); new ResizeObserver(paint).observe(canvas)
  return { show, mark, paint, view, backend: gl.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2' }
}
