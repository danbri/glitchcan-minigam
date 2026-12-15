// Headless check of the long press on characters (docs/navigation-20261215.md, "Long press on a character"): a
// real touch held on each anatomy provider (Crumble, the Parkie unit, the nearest crowd person, the jellyfish)
// and on a cab gives a card that names it, with the Anatomy button for a provider; the bug was a card for the
// building behind Crumble. Each character is aimed at the centre of its drawn field (the box of the regions the
// GPU draws, engine/field-pick.js fieldTargets); a character off screen in the default view gets the camera put
// 4 m from it first. Also: the pick's cost (navigation stats.fieldMs) and a press on a building still naming
// the building. 390 x 844, WebGPU on SwiftShader.
//   node scripts/pick-characters-browser.mjs [--dist <built app>]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLACED, placedLink } from '../src/engine/placed-scenes.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const arg = (n) => {
  const i = process.argv.indexOf('--' + n)
  return i > 0 ? process.argv[i + 1] : null
}
function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM
  const base = '/opt/pw-browsers'
  for (const d of fs.readdirSync(base).sort().reverse()) {
    const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell')
    if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f
  }
}
let dist = arg('dist')
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-pick-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
let failed = 0
const check = (name, ok, detail) => {
  if (!ok) failed++
  console.error((ok ? 'ok   ' : 'FAIL ') + name + ' ' + JSON.stringify(detail ?? null))
}
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message)))
await page.route('**/*', (r) => {
  const u = new URL(r.request().url())
  const p = decodeURIComponent(u.pathname)
  let file = null
  if ((u.hostname === 'danbri.github.io' || u.hostname === 'goose.test') && p.startsWith('/londat/')) file = path.join(londat, p.slice('/londat/'.length))
  else if (u.hostname === 'goose.test') file = path.join(dist, p === '/' ? 'index.html' : p)
  else if (u.hostname === 'moglob.github.io') file = path.join(moglob, p)
  if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' })
  return r.fulfill({ path: file })
})
const cdp = await context.newCDPSession(page)
const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })

// The aim point of a character in the page, world frame: for a provider, the mean of its anatomy (joints, bone
// mid-points, volumes: the overlay's frame, provider.object); the crowd's provider when nobody is near: the
// nearest person of world.characterSystem; a cab: the nearest drawn cab's field box centre.
// { x, y, on, distance } on the screen; with aim, the camera is first put a few body heights from it.
const locate = (want, aim, stillAfter = false) =>
  page.evaluate(
    async ([want, aim, stillAfter]) => {
      const w = window.player.world
      const cam = window.player.camera
      const V = cam.position.constructor
      const providers = new Map([...(w.anatomy ?? new Map())])
      const sub = w.moglob?.placed?.focus?.()?.sub
      for (const [k, p] of sub?.anatomy ?? []) providers.set(k, p)
      const p = providers.get(want)
      function point(ref = cam.position) {
        if (p) {
          const s = p.read()
          if (want === 'crowd' && /^No person/.test(s.note ?? '') && w.characterSystem) {
            // nobody near enough to be drawn in full: the person nearest the camera (street-crowd.js characters():
            // world, 1.6 m up), to put the camera by
            // a person drawn now (not hidden, not indoors), in the crowd's frame (the provider frame's parent)
            const root = p.object.parent
            root.updateWorldMatrix(true, false)
            let best = null
            for (const q of w.characterSystem.system.people) {
              if (q.lod === 'hidden' || q.indoors) continue
              const v = new V(q.x, q.y + 1, q.z).applyMatrix4(root.matrixWorld)
              if (!best || v.distanceTo(cam.position) < best.distanceTo(cam.position)) best = v
            }
            // 2.2 m away: large enough on screen for the near level (110 px on a desktop tier)
            return best && { c: best, size: 1.0 * new V().setFromMatrixScale(root.matrixWorld).x }
          }
          const pts = []
          for (const j of s.joints ?? []) if (j.at) pts.push(j.at)
          for (const b of s.bones ?? []) if (b.a && b.b) pts.push([(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2, (b.a[2] + b.b[2]) / 2])
          // a body of volumes (the jellyfish's bell): their middle, not the tentacles' joints below it
          const vols = (s.volumes ?? []).map((v) => v.c ?? v.at).filter(Boolean)
          if (vols.length) pts.splice(0, pts.length, ...vols)
          p.object.updateWorldMatrix(true, false)
          const scale = new V().setFromMatrixScale(p.object.matrixWorld).x
          // no parts with a place (a jellyfish's state): the frame's origin
          if (!pts.length) return { c: new V().applyMatrix4(p.object.matrixWorld), size: (p.height ?? 1.7) * scale }
          const c = new V()
          for (const q of pts) c.add(new V(...q))
          c.divideScalar(pts.length)
          p.object.updateWorldMatrix(true, false)
          return { c: c.applyMatrix4(p.object.matrixWorld), size: (p.height ?? 1.7) * new V().setFromMatrixScale(p.object.matrixWorld).x }
        }
        const out = []
        w.scene.traverse((o) => {
          if (!/^Cabs · SDF near$/.test(o.name) || !o.fieldFleet?.count) return
          const g = o.program.visibleGroups ?? o.program.groups
          const lo = new V(Infinity, Infinity, Infinity),
            hi = new V(-Infinity, -Infinity, -Infinity)
          for (const x of g) {
            lo.min(x.min)
            hi.max(x.max)
          }
          const c = lo.clone().add(hi).multiplyScalar(0.5)
          for (const m of o.fieldFleet.matrices.slice(0, o.fieldFleet.count)) out.push({ c: c.clone().applyMatrix4(m), size: lo.distanceTo(hi) * new V().setFromMatrixScale(m).x })
        })
        // no live cab: the nearest baked one (the far level, instanced), to put the camera by
        if (!out.length)
          w.scene.traverse((o) => {
            if (o.name !== 'Cabs · baked body' || !o.count) return
            o.updateWorldMatrix(true, false)
            const m = new cam.matrixWorld.constructor()
            for (let i = 0; i < o.count; i++) {
              o.getMatrixAt(i, m)
              out.push({ c: new V(0, 0.9, 0).applyMatrix4(m).applyMatrix4(o.matrixWorld), size: 5 * new V().setFromMatrixScale(o.matrixWorld).x })
            }
          })
        out.sort((a, b) => a.c.distanceTo(ref) - b.c.distanceTo(ref))
        return out[0] ?? null
      }
      let t = point()
      if (!t) return { on: false, why: 'nothing to aim at for ' + want }
      if (aim) {
        // a free camera: the street view follows Crumble (navigation's own release of a follow)
        window.player.followHeld = true
        const k = Math.max(t.size * 2.2, 0.2)
        // from the side the camera is on and a little above (over a kerb, a bollard, a person in front)
        const away = cam.position.clone().sub(t.c).setY(0).normalize().setY(0.35).normalize().multiplyScalar(k)
        cam.position.copy(t.c).add(away)
        window.player.controls.target.copy(t.c)
        cam.lookAt(t.c)
        window.player.controls.update?.()
        cam.updateMatrixWorld()
        await new Promise((r) => setTimeout(r, 2500))
        if (stillAfter) window.player.paused = true
        // where it is now (a cab drives on), pressed at once
        t = point(t.c) ?? t
      }
      // a paused page may not draw: the camera's matrices from its pose now
      cam.updateMatrixWorld()
      const s = t.c.clone().project(cam)
      return { x: ((s.x + 1) / 2) * innerWidth, y: ((1 - s.y) / 2) * innerHeight, on: Math.abs(s.x) < 0.9 && Math.abs(s.y) < 0.9 && s.z < 1, distance: +t.c.distanceTo(cam.position).toFixed(2) }
    },
    [want, aim, stillAfter],
  )

// The fields' cost of one ray at (x, y): the median and the worst of 15 picks (navigation stats.fieldMs). One
// press's own timing is not used: SwiftShader's threads take the CPU from the page at random (spikes of 10-25 ms
// with no march at all).
const cost = (x, y) =>
  page.evaluate(([x, y]) => {
    const nav = window.lucidGoose.navigation
    const ms = []
    for (let i = 0; i < 15; i++) {
      nav.pickAt(x, y)
      ms.push(nav.stats.fieldMs)
    }
    ms.sort((a, b) => a - b)
    return { median: ms[7], worst: ms[14] }
  }, [x, y])

async function press(x, y) {
  await page.evaluate(() => {
    window.lucidGoose.navigation.holdMs = 550
    window.lucidGoose.navigation.stats.fieldMs = -1
  })
  await touch('touchStart', [[x, y]])
  await page.waitForTimeout(1200)
  await touch('touchEnd', [])
  await page.waitForFunction(() => window.lucidGoose.navigation.card?.[0] && window.lucidGoose.navigation.card[0] !== '…', null, { timeout: 15000, polling: 200 }).catch(() => null)
  const out = await page.evaluate(() => ({ card: window.lucidGoose.navigation.card, ms: window.lucidGoose.navigation.stats.fieldMs, holdMs: window.lucidGoose.navigation.stats.holdFieldMs }))
  await touch('touchStart', [[20, 830]])
  await touch('touchEnd', [])
  await page.evaluate(() => (window.lucidGoose.navigation.holdMs = 4000))
  return out
}

async function open(hash) {
  await page.goto('https://goose.test/?offscreen' + hash)
  await page.waitForFunction(() => window.ready && window.player?.world && window.lucidGoose?.navigation, null, { timeout: 300000, polling: 500 })
  await page.waitForTimeout(12000)
}
async function character(name, want, expect, anatomy, still = false) {
  // still while aimed and pressed (a cab drives 1 m in the time a press takes here): the pick's geometry, not the
  // timing (a character that walks off the spot during a press is the press-time pick's case, navigation.js
  // holdPick, which the walking Crumble checks)
  if (still === true) await page.evaluate(() => (window.player.paused = true))
  let at = await locate(want, false)
  // 'after': still once the camera is there (a person's level of detail follows the camera only while running)
  if (!at.on) at = await locate(want, true, still === 'after')
  else if (still === 'after') await page.evaluate(() => (window.player.paused = true))
  if (!at.on) {
    if (still) await page.evaluate(() => (window.player.paused = false))
    return check(name + ': on screen', false, at)
  }
  const got = await press(at.x, at.y)
  got.cost = await cost(at.x, at.y)
  if (still) await page.evaluate(() => (window.player.paused = false))
  const ok = got.card && expect.test(got.card[0]) && (!anatomy || got.card.includes('Anatomy'))
  check(name + ': the card names it' + (anatomy ? ' and offers Anatomy' : ''), ok, { at, ...got })
  return got
}

// 1. The default street: Crumble (the reported case), the Parkie unit, the nearest person, a cab.
await open('#moglob')
const costs = {}
const first = await character('Crumble in the default #moglob view', 'crumble', /^Crumble$/, true)
costs.crumble = first?.cost?.median
// a cab: still, the first cab of the street (live or baked) that is on screen and not hidden behind something.
// Visibility is the app's own pick at that point (pickAt); the check is the long press's card.
{
  await page.evaluate(() => (window.player.paused = true))
  const at = await page.evaluate(() => {
    const w = window.player.world
    const cam = window.player.camera
    const V = cam.position.constructor
    const M = cam.matrixWorld.constructor
    const nav = window.lucidGoose.navigation
    const isCab = (o) => {
      for (let x = o; x; x = x.parent) if (x.userData?.cardName === 'Cab') return true
      return false
    }
    const out = []
    w.scene.traverse((o) => {
      if (/^Cabs · SDF (near|mid)$/.test(o.name) && o.fieldFleet?.count) {
        const g = o.program.visibleGroups ?? o.program.groups
        const lo = new V(Infinity, Infinity, Infinity),
          hi = new V(-Infinity, -Infinity, -Infinity)
        for (const x of g) {
          lo.min(x.min)
          hi.max(x.max)
        }
        const c = lo.add(hi).multiplyScalar(0.5)
        for (const m of o.fieldFleet.matrices.slice(0, o.fieldFleet.count)) out.push(c.clone().applyMatrix4(m))
      }
      if (o.name === 'Cabs · baked body' && o.count) {
        o.updateWorldMatrix(true, false)
        const m = new M()
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, m)
          out.push(new V(0, 0.9, 0).applyMatrix4(m).applyMatrix4(o.matrixWorld))
        }
      }
    })
    const seen = (c) => {
      cam.updateMatrixWorld()
      const s = c.clone().project(cam)
      const x = ((s.x + 1) / 2) * innerWidth,
        y = ((1 - s.y) / 2) * innerHeight
      return Math.abs(s.x) < 0.9 && Math.abs(s.y) < 0.9 && s.z < 1 && isCab(nav.pickAt(x, y)?.object) ? { x, y, on: true, cabs: out.length } : null
    }
    for (const c of out) {
      const r = seen(c)
      if (r) return r
    }
    // none in view: the camera 11 m from each in turn, a little above, until one is in plain sight
    window.player.followHeld = true
    for (const c of out) {
      const away = cam.position.clone().sub(c).setY(0).normalize().setY(0.35).normalize().multiplyScalar(1.1)
      cam.position.copy(c).add(away)
      window.player.controls.target.copy(c)
      cam.lookAt(c)
      const r = seen(c)
      if (r) return { ...r, moved: true }
    }
    return { on: false, cabs: out.length }
  })
  if (!at.on) check('cab: one on screen in the street view', false, at)
  else {
    const got = await press(at.x, at.y)
    got.cost = await cost(at.x, at.y)
    costs.cab = got.cost.median
    check('cab: the card names it', got.card?.[0] === 'Cab' && !got.card.includes('Anatomy'), { at, ...got })
  }
  await page.evaluate(() => (window.player.paused = false))
}
costs.parkie = ((await character('Parkie unit', 'parkie-17', /^Parkie 17$/, true))?.cost?.median)
costs.crowd = ((await character('nearest crowd person', 'crowd', /^Nearest person$/, true, 'after'))?.cost?.median)
// a building, with no character in front: the map's answer as before (Canary Wharf from 900 m)
{
  await open('#moglob?view=aerial&lon=-0.0195&lat=51.5049&range=900&heading=110&pitch=25')
  const got = await press(195, 422)
  check('a building or the street still gets the map answer', got?.card && !got.card.includes('Anatomy') && !/^(Crumble|Parkie|Nearest person|Cab|Bramble)/.test(got.card[0]), got)
}
// 2. The jellyfish, by its placed link (gate opened).
const jelly = PLACED.find((p) => p.id === 'jellyfish')
await open(placedLink(jelly, { gate: true }))
costs.jellyfish = ((await character('jellyfish', 'jellyfish', /^Jellyfish$/, true, true))?.cost?.median)
// the fields' cost of one ray at each character (median of 15, ms); a phone CPU is about 3 to 5 times slower. The
// jellyfish's eight tentacles are swept curves (1.3 ms an evaluation of all of them here): its own, looser bound.
const { jellyfish, ...rest } = costs
check('field pick under 1 ms a ray here (a person, a robot, a car)', Object.values(rest).every((x) => x >= 0 && x < 1), costs)
check('field pick under 3 ms a ray here (the jellyfish)', jellyfish >= 0 && jellyfish < 3, costs)
check('no page errors', errors.length === 0, errors.slice(0, 3))
await browser.close()
console.error(failed ? failed + ' failed' : 'all passed')
process.exit(failed ? 1 : 0)
