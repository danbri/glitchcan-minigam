// The face on a moving body (the bin, the push). It reads the solved body and gives the signals of drive.js. Another part of the body can write
// mesh.userData.signal (any of the fields in drive.js); what it writes there wins over the estimates here.
import { wear } from './head.js?v=33'
import { RESTING } from './expressions.js?v=7'
import { Reflexes } from './drive.js?v=13'
const still = matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export async function bodyFace(mesh, who, rest, options) {
  let viewer = null, turn = 0, follows = false; const head = await wear(mesh, who, rest, options), reflex = new Reflexes(head.face, (who.skinAge ?? who.age)), s = (reflex.resting = RESTING[who.name] ?? {}, reflex.signal), e = head.face.eyes, mid = [0, 1, 2].map(k => (e[0].at[k] + e[1].at[k]) / 2); const was = [0, 0, 0], fast = [0, 0, 0]; let first = 2; const feel = (dt, L) => { const R = L.subarray?.(195, 204) ?? L.slice(195, 204), a = [0, 1, 2].map(k => { const v = (L[192 + k] - was[k]) / dt, p = (v - fast[k]) / dt; was[k] = L[192 + k]; fast[k] = v; return p }); if (first) { first--; return } head.wobble.move(dt, [0, 1, 2].map(k => R[k] * a[0] + R[3 + k] * a[1] + R[6 + k] * a[2])) } // acceleration of the head, turned into its frame
  // With no task for the eyes she looks at the person who looks at her, and now and then somewhere else.
  const old = head.skin.onBeforeRender; head.skin.onBeforeRender = function (gl, scene, camera, ...more) { old?.call(this, gl, scene, camera, ...more); const m = camera.matrixWorld.elements, p = head.skin.worldToLocal(camera.position.clone().set(m[12], m[13], m[14])); viewer = [p.x, p.y, p.z] }
  let aside = 0; const meet = (h, b) => { turn += h; if (turn > 9) { turn -= 9; aside = 1 - aside } if (b.look || !viewer || (turn > 7 && !follows)) return null; const x = viewer[0] - mid[0], y = viewer[1] - mid[1], z = viewer[2] - mid[2], d = Math.hypot(x, y, z); return x > (follows ? .82 : .906) * d && Math.abs(y) < (follows ? .5 : .34) * d ? { gaze: turn > 7 ? [viewer[0], viewer[1] - .10 * d, viewer[2] + (aside < .5 ? -.13 : .13) * d] : viewer, free: false } : null } // away: 8 degrees beside the viewer and a little down
  let owed = 0, breath = 0, tired = 0, vent = .1, clear = false, shown = null
  return { head, reflex,
    /** Where the viewer is, in the frame of head.group; for a renderer other than three.js. head: the head turns to the viewer too, so the eyes may go to 35 degrees for a moment; else 25 to the side and 20 up or down. */
    seenFrom(p, head = false) { viewer = p; follows = head },
    /** dt in seconds. links: 12 numbers for each link. b: { act: activation of the body muscles, look: [yaw to the right, down] in rad or null, pop: strength of a red pop, down: lies on the floor } */
    live(dt, links, b) { head.follow(links); head.comb(dt, { wind: mesh.userData.wind, calm: still.matches ? 1 : 0 }); owed += dt; if (owed < 1 / 32) return; const h = Math.min(.1, owed); owed = 0
      let q = 0; for (const a of b.act) q += a * a; const effort = clamp((Math.sqrt(q / b.act.length) - .12) / .5) // choice: root mean square of the drives; 0.12 is quiet standing
      vent += (.1 + .9 * effort - vent) * (1 - Math.exp(-h / 12)); tired = clamp(tired + h * (effort * (1 - tired) / 60 - (1 - effort) * tired / 90)) // choice: minutes, as for whole-body work
      const g = b.look ?? [0, .12], cy = Math.cos(g[0]), sy = Math.sin(g[0]); Object.assign(s, { free: !b.look, effort, vent, tired: .45 * tired, busy: b.pop > 0 ? 1 : .35 * clamp(effort * 2), arousal: .3 + .4 * effort + .2 * clamp(b.pop ?? 0), danger: b.down ? .6 : 0, gaze: [mid[0] + .7 * cy * Math.cos(g[1]), mid[1] - .7 * Math.sin(g[1]), mid[2] + .7 * sy * Math.cos(g[1])] }, meet(h, b), mesh.userData.signal)
      breath += h * (.2 + .55 * s.vent) * 6.283; s.breath = Math.sin(breath) * (.25 + .75 * s.vent); const n = Math.ceil(h * 60); for (let i = 0; i < n; i++) { reflex.step(h / n); head.face.step(h / n) } reflex.look(head.u); feel(h, links); const f = head.face, now = [...f.act, f.jaw.open, ...f.eyes.flatMap(e => [e.yaw * 3, e.pitch * 3, e.up, e.low])]; if (!shown || now.some((v, i) => Math.abs(v - shown[i]) > .008)) { shown = now; head.draw() } }, // no new picture when nothing moved enough to see
    push(size) { reflex.push(size) },
    see(on) { if (clear === on) return; clear = on; const m = head.skin.material; m.transparent = on; m.opacity = on ? .8 : 1; m.needsUpdate = true; head.hard.visible = !on; if (head.hair) head.hair.mesh.visible = head.hair.short.visible = !on } } // a clearer skin shows eyeballs and teeth and looks frightening
}
