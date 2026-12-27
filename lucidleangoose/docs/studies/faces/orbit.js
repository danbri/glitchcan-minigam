// The camera of a page with one figure. The gestures, their limits and speeds are the shared ones of Moglob (src/engine/nav-rules.js);
// the definition is the skill camera-gestures (skills/camera-gestures/SKILL.md). Change a rule there and in nav-rules.js, not in a page.
//
// const cam = orbit(T, canvas, camera, { yaw, pitch, far, near, most, fit, up, home, body, head, headSize, face, pick, tap, one, floor, reach })
//   body(), head()  Vector3 in the world: the points that the view can follow.   pick() the meshes for a double tap
//   fit(aspect)     factor on the distance for a narrow picture                  up  pixels by which the middle is moved up
//   home            'face' to start with the face                                face  distance of the face view
//   tap(x, y)       a single tap (waits until it cannot be a double tap)         one() false: one finger is used by the page
// cam.draw(dt, W, H) once for each picture.   cam.show('face' | 'all').   cam.on = function called when the followed part changes
import { NAV, angleDiff, clamp, decayStep, twoOf, wheelKind } from '../../../src/engine/nav-rules.js'

export function orbit(T, canvas, camera, o) {
  const start = { yaw: o.yaw, pitch: o.pitch, far: o.far }, view = { ...start, on: 'body' }, home = o.home ?? 'all', slide = new T.Vector3(), to = new T.Vector3(), base = new T.Vector3(), pivot = new T.Vector3(), right = new T.Vector3(), upward = new T.Vector3(), ray = new T.Raycaster()
  if (home === 'face') Object.assign(view, { on: 'head', far: o.face ?? .75 }); const goal = { yaw: view.yaw, pitch: view.pitch, far: view.far }
  const near = o.near ?? .16, most = o.most ?? 9, up = o.up ?? 0, floor = o.floor ?? .05, calm = matchMedia('(prefers-reduced-motion: reduce)')
  let W = 1, H = 1, fresh = true, l = o.far, easing = 0
  const fit = () => o.fit?.(W / H) ?? 1
  // The face view always shows the whole head and all of the hair: 0.29 m above the head point and 0.24 m to each side, in any shape of picture.
  const faceFar = () => Math.max(o.face ?? .75, Math.max(.29 / Math.max(.2, 1 - 2 * up / H), .24 * H / W) / Math.tan(camera.fov * Math.PI / 360) / fit())
  const turn = (yaw, pitch) => { goal.yaw = view.yaw += yaw; goal.pitch = view.pitch = clamp(view.pitch + pitch, -1.3, 1.5); easing = 0 }
  const metre = () => 2 * view.far * fit() * Math.tan(camera.fov * Math.PI / 360) / H // world size of one pixel at the pivot
  const hold = () => { slide.clampLength(0, o.reach ?? 2.5); to.copy(slide); goal.far = view.far; easing = 0 }
  const move = (dx, dy) => { const m = metre(); slide.addScaledVector(right, -dx * m).addScaledVector(upward, dy * m); hold() }
  // Zoom so that the point under the fingers stays there.
  const zoom = (k, x, y) => { const was = view.far; view.far = clamp(was * k, near, most); k = view.far / was; const r = canvas.getBoundingClientRect(), m = metre() / k; const dx = x === undefined ? 0 : x - r.left - r.width / 2, dy = y === undefined ? 0 : y - r.top - r.height / 2 + up; slide.addScaledVector(right, dx * m * (1 - k)).addScaledVector(upward, -dy * m * (1 - k)); hold() }
  const follow = on => { if (view.on !== on) { view.on = on; api.on?.(on) } }
  const target = () => view.on === 'head' ? o.head() : o.body()
  function show(what) { glide = null; const eye = pivot.clone(); follow(what === 'face' && o.head ? 'head' : 'body'); base.copy(target()); slide.copy(eye).sub(base); to.set(0, 0, 0); Object.assign(goal, what === 'face' ? { yaw: view.yaw, pitch: clamp(view.pitch, -.15, .25), far: faceFar() } : { ...start, yaw: start.yaw + 2 * Math.PI * Math.round((view.yaw - start.yaw) / (2 * Math.PI)) }); easing = 1 }
  function centre(x, y) {
    const r = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), camera)
    const list = o.pick?.().filter(Boolean) ?? []; for (const m of list) { m.geometry?.computeBoundingSphere?.() } const hit = ray.intersectObjects(list, false)[0]; let p = hit?.point; const h = o.head?.(), size = o.headSize ?? .2
    if (h && (!p || p.distanceTo(h) > size)) { const q = ray.ray.closestPointToPoint(h, new T.Vector3()); if (q.distanceTo(h) < .14 && (!p || q.distanceTo(camera.position) < p.distanceTo(camera.position))) p = q } // hair and face can be separate meshes
    if (!p) return show(home); const eye = pivot.clone(); follow(h && p.distanceTo(h) < size ? 'head' : 'body'); base.copy(target()); slide.copy(eye).sub(base); to.copy(p).sub(base); Object.assign(goal, { yaw: view.yaw, pitch: view.pitch, far: Math.min(view.far, view.on === 'head' ? faceFar() : 1.6) }); easing = 1
  }

  // ---- Gestures: the table in skills/camera-gestures.
  const touch = new Map(); let g = null, last = null, wait = 0, glide = null, wheel = { t: -1e9 }
  const at = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX, y: e.clientY, r } }, stop = () => { glide = null }
  const note = (t, k, x, y = 0) => { g.samples.push({ t, k, x, y }); if (g.samples.length > 40) g.samples.shift() }
  // The speed of the last 80 ms goes on and dies away. A finger that stopped first leaves nothing.
  function release(t) { const all = g.samples, end = all.at(-1); if (calm.matches || all.length < 2 || t - end.t > NAV.STOPPED_MS) return; const now = all.filter(s => s.t >= end.t - NAV.SAMPLE_MS), span = Math.max(16, end.t - now[0].t + 16) / 1000, v = { turn: [0, 0], move: [0, 0], zoom: [0, 0], twist: [0, 0], t: 0 }; for (const s of now) { v[s.k][0] += s.x / span; v[s.k][1] += s.y / span } const cap = (k, least, most) => { const n = Math.hypot(...v[k]); v[k] = n < least ? [0, 0] : v[k].map(c => c * Math.min(1, most / n)) }; cap('turn', .3, 5); cap('move', 60, 2400); cap('zoom', .4, 3); cap('twist', .3, 4); v.at = [g.x, g.y]; glide = v }
  function two() { const [a, b] = [...touch.values()], t = twoOf(a, b); g = { mode: 'two', t, first: t, d: t.d, a: t.a, zoom: false, twist: false, samples: [] } }
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button > 2) return; stop(); easing = 0; goal.yaw = view.yaw; canvas.setPointerCapture(e.pointerId); const p = at(e); touch.set(e.pointerId, { x: p.x, y: p.y, x0: p.x, y0: p.y, t: e.timeStamp, slides: e.pointerType === 'mouse' && (e.button > 0 || e.shiftKey || e.ctrlKey) })
    if (touch.size === 1) g = { mode: 'wait', samples: [] }; else if (touch.size === 2) two()
  })
  canvas.addEventListener('pointermove', e => {
    const p = touch.get(e.pointerId); if (!p || !g) return; let dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY
    if (g.mode === 'wait') { if (Math.hypot(p.x - p.x0, p.y - p.y0) < NAV.TAP_PX) return; g.mode = p.slides ? 'move' : e.pointerType === 'mouse' || (o.one?.() ?? true) ? 'turn' : 'page'; dx = p.x - p.x0; dy = p.y - p.y0 }
    if (g.mode === 'turn') { turn(-dx * NAV.ROT, dy * NAV.ROT); note(e.timeStamp, 'turn', -dx * NAV.ROT, dy * NAV.ROT) } else if (g.mode === 'move') { move(dx, dy); note(e.timeStamp, 'move', dx, dy) }
    if (g.mode !== 'two' || touch.size !== 2) return
    // Two fingers slide. Pinch and twist start only past a limit, then with the full amount so far.
    const [a, b] = [...touch.values()], t = twoOf(a, b); move(t.x - g.t.x, t.y - g.t.y); note(e.timeStamp, 'move', t.x - g.t.x, t.y - g.t.y)
    if (Math.abs(Math.log(Math.max(1, t.d) / Math.max(1, g.first.d))) > NAV.PINCH_ON) g.zoom = true; if (Math.abs(angleDiff(t.a, g.first.a)) > NAV.TWIST_ON) g.twist = true
    if (g.zoom) { const k = g.d / Math.max(1, t.d); zoom(k, t.x, t.y); note(e.timeStamp, 'zoom', Math.log(k)); g.d = t.d } if (g.twist) { const k = angleDiff(t.a, g.a); turn(k, 0); note(e.timeStamp, 'twist', k); g.a = t.a }
    g.t = t; g.x = t.x; g.y = t.y
  })
  const end = e => {
    const p = touch.get(e.pointerId); if (!p) return; touch.delete(e.pointerId); if (!g) return
    if (touch.size) { if (g.mode === 'two') { release(e.timeStamp); g.kept = glide; glide = null; g.mode = 'done'; g.t1 = e.timeStamp } return } // the last finger does nothing more
    const was = g; g = null; if (e.type !== 'pointerup') return
    if (was.mode === 'done') { if (e.timeStamp - was.t1 < 120) glide = was.kept ?? null; return } if (was.mode === 'turn' || was.mode === 'move') { g = was; release(e.timeStamp); g = null; return }
    if (was.mode !== 'wait' || e.button > 0 || e.timeStamp - p.t > NAV.HOLD_MS) { last = null; return }
    const x = e.clientX, y = e.clientY; if (last && e.timeStamp - last.t < NAV.DOUBLE_MS && Math.hypot(x - last.x, y - last.y) < NAV.DOUBLE_PX) { clearTimeout(wait); last = null; centre(x, y) } else { last = { t: e.timeStamp, x, y }; if (o.tap) { clearTimeout(wait); wait = setTimeout(() => o.tap(x, y), NAV.DOUBLE_MS + 10) } }
  }
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('contextmenu', e => e.preventDefault())
  canvas.addEventListener('wheel', e => {
    e.preventDefault(); stop(); const now = performance.now(), u = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1; if (now - wheel.t > NAV.WHEEL_GAP_MS) wheel.kind = wheelKind(e); else if (e.ctrlKey) wheel.kind = 'pinch'; wheel.t = now
    if (wheel.kind === 'pan') move(-e.deltaX * u, -e.deltaY * u); else zoom(Math.exp(clamp(e.deltaY * u * (wheel.kind === 'pinch' ? NAV.PINCH_WHEEL : NAV.WHEEL), -.4, .4)), e.clientX, e.clientY)
  }, { passive: false })
  let pull = null // Safari on a Mac: trackpad pinch and twist
  canvas.addEventListener('gesturestart', e => { e.preventDefault(); if (!touch.size) pull = { k: 1, a: 0 } }); canvas.addEventListener('gesturechange', e => { e.preventDefault(); if (!pull || touch.size) return; zoom(pull.k / Math.max(.01, e.scale), e.clientX, e.clientY); turn((e.rotation - pull.a) * Math.PI / 180, 0); pull = { k: e.scale, a: e.rotation } }); canvas.addEventListener('gestureend', () => { pull = null })
  canvas.tabIndex = 0
  canvas.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, go = { ArrowUp: [0, 1], w: [0, 1], ArrowDown: [0, -1], s: [0, -1], ArrowLeft: [1, 0], a: [1, 0], ArrowRight: [-1, 0], d: [-1, 0] }[k]; stop()
    if (go && e.shiftKey) turn(go[0] * NAV.KEY_TURN * 2, go[1] * NAV.KEY_TURN * 2); else if (go) move(go[0] * NAV.KEY_PX, go[1] * NAV.KEY_PX); else if (k === 'q' || k === 'e') turn((k === 'q' ? 1 : -1) * NAV.KEY_TURN * 2, 0); else if (k === '+' || k === '=') zoom(1 / NAV.KEY_ZOOM); else if (k === '-' || k === '_') zoom(NAV.KEY_ZOOM); else if (k === '0') show(home); else if (k === 'f' && o.head) show('face'); else if (k === 'Escape') { easing = 0; return canvas.blur() } else return
    e.preventDefault()
  })

  function draw(dt, w, h) {
    W = w; H = h; const t = target(), s = fresh ? 1 : 1 - Math.exp(-dt * (view.on === 'head' ? 9 : 4)); base.lerp(t, s); fresh = false
    if (glide) { const { k, e } = decayStep(dt), v = glide; turn((v.turn[0] + v.twist[0]) * k, v.turn[1] * k); if (v.move[0] || v.move[1]) move(v.move[0] * k, v.move[1] * k); if (v.zoom[0]) zoom(Math.exp(v.zoom[0] * k), ...v.at); for (const n of ['turn', 'move', 'zoom', 'twist']) v[n] = v[n].map(c => c * e); if ((v.t += dt) > 1.6) glide = null }
    if (easing) { const k = calm.matches ? 1 : 1 - Math.exp(-dt * 7); slide.lerp(to, k); for (const n of ['yaw', 'pitch', 'far']) view[n] += (goal[n] - view[n]) * k; if (slide.distanceTo(to) < .001 && Math.abs(goal.far - view.far) < .001) { slide.copy(to); easing = 0 } }
    pivot.copy(base).add(slide); pivot.y = Math.max(.02, pivot.y); l = view.far * fit(); const c = Math.cos(view.pitch)
    camera.position.set(pivot.x + l * c * Math.cos(view.yaw), pivot.y + l * Math.sin(view.pitch), pivot.z - l * c * Math.sin(view.yaw)); if (camera.position.y < floor) camera.position.y = floor
    camera.lookAt(pivot); if (up) camera.setViewOffset(W, H, 0, up, W, H); camera.updateMatrixWorld(); right.setFromMatrixColumn(camera.matrixWorld, 0); upward.setFromMatrixColumn(camera.matrixWorld, 1)
  }
  const api = { view, draw, show, pivot, setView({ yaw, pitch, far }) { glide = null; easing = 0; follow("body"); slide.set(0, 0, 0); to.set(0, 0, 0); Object.assign(goal, { yaw, pitch, far }); Object.assign(view, goal); fresh = true }, get many() { return touch.size > 1 }, again() { fresh = true } }; return api
}

/** The two buttons of a page: each one moves the view. The pressed one is the part that the view follows. */
export function buttons(cam, face, all) { const tell = on => { face?.setAttribute('aria-pressed', on === 'head'); all?.setAttribute('aria-pressed', on === 'body') }; cam.on = tell; if (face) face.onclick = () => cam.show('face'); if (all) all.onclick = () => cam.show('all'); tell(cam.view.on) }
