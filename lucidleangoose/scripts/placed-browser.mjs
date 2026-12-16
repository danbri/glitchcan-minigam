// Headless check of the placed scenes in #moglob (worlds/placed.js,
// docs/multiverse-20261215.md section 0a): open the whale's link, see it
// stream in at Greenland Dock and capture it; travel by go_to {link} to the
// fox fight in Ken Wood, see the whale freed and the foxes streamed in, and
// capture them; list_places names both. 390 x 844, Chromium headless shell
// with WebGPU on SwiftShader, requests answered from the build and the local
// londat and Moglob clones (as navigation-browser.mjs).
// Then the places of One Earth (section 0b): the wizard battle at Canary Wharf behind its story gate
// (closed: nothing; set_story_var and a vars= link: Frost, Ember and the flocks), the deranged Parkie at the cab
// rank on Earth -1, and Squibb's home of fire under Stromboli (the GLO-90 tiles, the opening, the cave).
//   node scripts/placed-browser.mjs [--dist <built app>] [--out docs/img] [--part all|first|one-earth]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLACED, placedAt, placedBodies, placedLink } from '../src/engine/placed-scenes.js'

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
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-placed-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out') || path.join(ROOT, 'docs/img')
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const W = 390,
  H = 844

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
let failed = 0
const check = (name, ok, detail) => {
  if (!ok) failed++
  console.error((ok ? 'ok   ' : 'FAIL ') + name + ' ' + JSON.stringify(detail ?? null))
}
const context = await browser.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e.message)))
page.on('console', (m) => m.type() === 'warning' && /placed/.test(m.text()) && errors.push(m.text()))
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
const frames = (n) =>
  page.evaluate(
    (n) =>
      new Promise((res) => {
        let k = 0
        const f = () => (++k >= n ? res() : requestAnimationFrame(f))
        requestAnimationFrame(f)
      }),
    n,
  )
const stats = () => page.evaluate(() => window.player.world.moglob?.placed?.stats() ?? null)
const stateOf = async (id) => (await stats())?.find((s) => s.id === id)?.state ?? null
async function until(id, want, ms = 240000) {
  const t0 = Date.now()
  while (Date.now() - t0 < ms) {
    if ((await stateOf(id)) === want) return true
    await page.waitForTimeout(500)
  }
  return false
}
// Software rendering is slow: let the tiles and the first frames of the scene in before a capture.
const settle = async () => {
  await page.waitForTimeout(12000)
  await frames(8)
}
const shot = async (name) => {
  await settle()
  return page.screenshot({ path: path.join(out, 'placed-' + name + '-20261215.jpg'), type: 'jpeg', quality: 80 })
}
const whale = PLACED.find((p) => p.id === 'whale')
const foxes = PLACED.find((p) => p.id === 'fox-fight')
const part = arg('part') || 'all'
if (part !== 'one-earth') await firstPart()
if (part !== 'first') await oneEarth()
check('no page errors', errors.length === 0, errors.slice(0, 5))
console.log(JSON.stringify({ failed, stats: await stats() }, null, 1))
await browser.close()
process.exit(failed ? 1 : 0)

async function firstPart() {

// 1. The whale's link: #moglob at Greenland Dock.
await page.goto('https://goose.test/?offscreen' + placedLink(whale))
await page.waitForFunction(() => window.ready && window.player?.view && window.player.world.moglob?.placed, null, { timeout: 300000, polling: 500 })
check('whale streams in at Greenland Dock', await until('whale', 'active'), await stats())
check('fox fight not loaded 12 km away', (await stateOf('fox-fight')) === 'away', await stats())
await frames(6)
const whaleNow = await page.evaluate(() => {
  const w = window.player.world
  const inst = w.moglob.placed.instances.get('whale')
  const m = inst.group.matrixWorld.elements
  const g = w.globe.geodetic([m[12] / 0.1, m[13] / 0.1, m[14] / 0.1])
  return { lon: g.lon, lat: g.lat, frame_y_m: inst.group.matrix.elements[13] / 0.1, seaY: w.globe.seaY(m[12] / 0.1, m[14] / 0.1) }
})
check('whale anchored on the water at the dock', Math.abs(whaleNow.lon - whale.anchor.lon) < 1e-5 && Math.abs(whaleNow.lat - whale.anchor.lat) < 1e-5 && Math.abs(whaleNow.frame_y_m - whaleNow.seaY) < 0.01, whaleNow)
// The sky and the water's mirror come in after the first frames (an early capture shows olive water).
await page.waitForTimeout(25000)
// The whale breaches as a person comes within 150 m (its 'breach' event); capture it in the air: start the
// breach again and pause the clock in the page on the first frame with the body out of the water.
const airborne = await page.evaluate(
  () =>
    new Promise((res) => {
      const p = window.player
      const placed = p.world.moglob.placed
      placed.instances.get('whale').hooks.trigger('breach')
      const t0 = performance.now()
      const look = () => {
        const now = placed.stats().find((s) => s.id === 'whale')?.now
        if (now && now.phase_s > -0.5 && now.phase_s < 0.4 && now.height_m > 0.5) {
          p.paused = true
          return res(now)
        }
        if (performance.now() - t0 > 120000) return res(null)
        requestAnimationFrame(look)
      }
      look()
    }),
)
check('the whale breaches (its event)', !!airborne, airborne)
await shot('whale')
await page.evaluate(() => (window.player.paused = !window.player.paused))

// 2. list_places names both, on Earth, with their links.
const places = await page.evaluate(() => window.lucidGoose.tools.call('list_places', {}))
const placedRows = (places.places ?? places).filter?.((p) => p.kind === 'placed') ?? []
// a row on each body of each ungated scene (section 0h: the patrol on both Earths, Squibb's home on Earth -1)
check('list_places gives the ungated placed scenes on their Earth', placedRows.length === PLACED.filter((p) => !p.gate).reduce((n, p) => n + placedBodies(p).length, 0) && placedRows.every((p) => p.link.startsWith('#moglob?') && /body=earth-1/.test(p.link) === (p.body === 'earth-1')), placedRows.map((p) => [p.id, p.body, p.link]))

// 3. Travel to the fox fight by its link, in the same world (no scene load).
await page.evaluate(() => (window.__placedWorld = window.player.world))
const moved = await page.evaluate((link) => window.lucidGoose.tools.call('go_to', { link }), placedLink(foxes))
check('go_to {link} to Ken Wood', !moved?.error, moved)
check('fox fight streams in at Ken Wood', await until('fox-fight', 'active'), await stats())
check('whale freed after the person left Greenland Dock', await until('whale', 'away', 30000), await stats())
check('same world, no scene load', await page.evaluate(() => window.player.world === window.__placedWorld), null)
await frames(30)
const fox = await page.evaluate(() => window.player.world.moglob.placed.stats().find((s) => s.id === 'fox-fight'))
check('the foxes move (their solver steps)', fox?.now && typeof fox.now.distance_m === 'number', fox)
await shot('foxes')
// A wider view: the glade on the Heath's terrain, with the stand-in wood.
await page.evaluate(() => window.lucidGoose.tools.call('go_to', { lon: -0.1645, lat: 51.5733, range_m: 140, heading_deg: 200, pitch_deg: 62, animate: false }))
await frames(20)
await page.waitForTimeout(4000)
await shot('ken-wood')
// 4. Earth -1: the same place on Earth and on the mirrored Earth, by link (body=earth-1), with no reload.
const earthLink = '#moglob?view=aerial&lon=-0.0195&lat=51.5049&range=900&heading=250&pitch=25'
const mirrorLink = '#moglob?view=aerial&body=earth-1&lon=0.0195&lat=51.5049&range=900&heading=110&pitch=25'
await page.evaluate((link) => window.lucidGoose.tools.call('go_to', { link }), earthLink)
await shot('earth')
const onEarth = await page.evaluate(() => window.lucidGoose.tools.call('get_view', {}))
const mirrored = await page.evaluate((link) => window.lucidGoose.tools.call('go_to', { link }), mirrorLink)
await shot('earth-1')
const onMirror = await page.evaluate(() => window.lucidGoose.tools.call('get_view', {}))
check(
  'Earth -1 by link: body, lon and heading in the mirrored Earth, the same world',
  onMirror.globe?.body === 'earth-1' &&
    Math.abs(onMirror.target.lon - 0.0195) < 1e-4 &&
    Math.abs(onMirror.camera.heading_deg - 110) < 0.5 &&
    /body=earth-1/.test(onMirror.share_hash) &&
    (await page.evaluate(() => window.player.world === window.__placedWorld)),
  { mirrored: mirrored?.link, target: onMirror.target, heading: onMirror.camera?.heading_deg, share: onMirror.share_hash, earth: onEarth.share_hash },
)
check('Earth -1 reflects the scene (world.mirror: the geography with lon negated)', await page.evaluate(() => window.player.world.mirror.on && window.player.world.scene.matrixWorld.determinant() < 0), null)
await page.evaluate(() => window.lucidGoose.tools.call('go_to', { body: 'earth' }))
await frames(2)
check('back to Earth', await page.evaluate(() => !window.player.world.mirror.on && window.player.world.scene.matrixWorld.determinant() > 0), null)
// 5. The multiverse map: Greenland Dock and Hampstead Heath on Earth, Earth -1 beside it.
await page.evaluate(() => window.lucidGoose.tools.call('go_to', { link: '#multiverse' }))
await page.waitForSelector('.mv-marker', { timeout: 60000 })
// Zoom in on Earth (the Earth button), so that London's sites part.
await page.click('.mv-jumps button[data-body="earth"]')
await page.waitForTimeout(1500)
const labels = await page.$$eval('.mv-marker', (ns) => ns.map((n) => n.getAttribute('aria-label')))
check('the map shows Earth -1 and the placed sites', labels.some((l) => /Earth -1/.test(l)) && labels.some((l) => /Greenland Dock|Hampstead Heath/.test(l)), labels)
await page.screenshot({ path: path.join(out, 'placed-map-20261215.jpg'), type: 'jpeg', quality: 80 })
}

async function oneEarth() {
  const wizards = PLACED.find((p) => p.id === 'wizard-battle')
  const hearth = PLACED.find((p) => p.id === 'squibb-hearth')
  const tool = (name, args = {}) => page.evaluate(([n, a]) => window.lucidGoose.tools.call(n, a), [name, args])
  const shotAs = async (name) => {
    await settle()
    return page.screenshot({ path: path.join(out, 'one-earth-' + name + '-20261215.jpg'), type: 'jpeg', quality: 80 })
  }
  // 6. The wizard battle: the roofs of Bank East with the gate shut, then open by the tool, then by a link.
  if (!(await page.evaluate(() => !!window.player?.world?.moglob))) {
    await page.goto('https://goose.test/?offscreen' + placedLink(wizards))
    await page.waitForFunction(() => window.ready && window.player?.view && window.player.world.moglob?.placed, null, { timeout: 300000, polling: 500 })
  } else await tool('go_to', { link: placedLink(wizards) })
  await tool('set_story_var', { name: 'ready_for_wizards', remove: true })
  await frames(10)
  await page.waitForTimeout(20000)
  check('wizard battle held back while ready_for_wizards does not hold', (await stateOf('wizard-battle')) === 'away', await stats())
  const listedShut = (await tool('list_places', {})).places.some((p) => p.id === 'placed/wizard-battle')
  check('list_places leaves the gated battle out', !listedShut, null)
  await shotAs('wizards-gate-shut')
  await tool('set_story_var', { name: 'ready_for_wizards', value: 'true' })
  check('set_story_var opens the gate: the battle streams in (no camera move)', await until('wizard-battle', 'active', 60000), await stats())
  check('the flocks are drawn (world.rooks while shown)', await page.evaluate(() => !!window.player.world.rooks), null)
  const view = await tool('get_view', {})
  check('get_view carries the story variables into share_url (vars=)', /vars=ready_for_wizards:true/.test(view.share_url ?? ''), view.share_hash)
  await page.waitForTimeout(8000)
  await shotAs('wizards')
  // A fresh page by a gated link (the deep-link way, no console).
  await tool('set_story_var', { name: 'ready_for_wizards', remove: true })
  check('the gate shut again frees the battle', await until('wizard-battle', 'away', 30000), await stats())
  await page.goto('https://goose.test/?offscreen' + placedLink(wizards, { gate: true }))
  await page.waitForFunction(() => window.ready && window.player?.view && window.player.world.moglob?.placed, null, { timeout: 300000, polling: 500 })
  check('a vars= link opens the gate on load', await until('wizard-battle', 'active', 120000), { stats: await stats(), vars: await tool('get_story_vars') })
  // The roof view's share link reopens the roof (height=: the target above the ground), not the street under it.
  await page.waitForTimeout(8000)
  const roof = await tool('get_view', {})
  check('the roof share link carries height=', /[?&]height=/.test(roof.share_url ?? ''), roof.share_url)
  await page.goto(String(roof.share_url).replace(/^https:\/\/[^/]+\/#/, 'https://goose.test/?offscreen#'))
  await page.waitForFunction(() => window.ready && window.player?.view && window.player.world.moglob?.placed, null, { timeout: 300000, polling: 500 })
  await page.waitForTimeout(8000)
  const reopened = await tool('get_view', {})
  check('the share link reopens the same roof view', Math.abs(reopened.target.height_m - roof.target.height_m) < 4 && Math.abs(reopened.target.above_ground_m - roof.target.above_ground_m) < 4, { roof: roof.target, reopened: reopened.target, url: roof.share_url })
  // 7. The deranged Parkie at the cab rank on Earth -1.
  const rank = await page.evaluate(() => {
    const w = window.player.world
    const u = w.parkies?.units?.[0]
    if (!u?.world) return null
    const p = u.world.clone().applyMatrix4(w.objects.get('moglobTraffic').matrixWorld)
    const g = w.globe.geodetic([p.x / 0.1, p.y / 0.1, p.z / 0.1])
    return { lon: g.lon, lat: g.lat }
  })
  check('Parkie 17 at the cab rank', !!rank, rank)
  if (rank) {
    // Earth -1 lon is Earth's negated.
    const link = '#moglob?view=aerial&body=earth-1&lon=' + (-rank.lon).toFixed(6) + '&lat=' + rank.lat.toFixed(6) + '&range=9&heading=60&pitch=14'
    await tool('go_to', { link })
    await frames(4)
    const bot = await tool('list_characters', {})
    const unit = (bot.characters ?? bot).find?.((c) => c.id === 'parkie-17')
    const sense = await page.evaluate(() => window.player.world.parkies.units[0].driver.sense())
    check('on Earth -1 the rank Parkie is deranged (same unit, other parameters)', sense.temper === 'deranged' && sense.body === 'earth-1', { sense, listed: unit?.state ?? null, link })
    await page.waitForTimeout(15000)
    const seen = await page.evaluate(() => window.player.world.parkies.units[0].mind.state.history.slice(-8))
    await shotAs('parkie-earth-1')
    console.error('deranged history ' + JSON.stringify(seen) + ' link ' + link)
    // 7b. The Earth -1 achievements (earth-mirror.js, docs/multiverse-20261215.md 0d): story variables right the
    // mirror, clear the glitch look and calm the Parkie, behind a dip to dark; removing them puts all three back.
    const earth1 = () =>
      page.evaluate(() => {
        const w = window.player.world
        return { mirrored: !!w.mirror?.on, veil: w.veil, state: w.earth1, look: window.lucidGoose.compositor?.get?.()?.look ?? null, temper: w.parkies.units[0].driver.sense().temper }
      })
    const before1 = await earth1()
    // Until the dip has applied the steps and cleared (software frames are slow), the darkest veil seen.
    const veils = page.evaluate(() => new Promise((res) => {
      const seen = [0]
      const t0 = performance.now()
      const f = () => {
        const w = window.player.world
        seen.push(w.veil)
        if ((w.earth1.righted && w.veil === 0) || performance.now() - t0 > 120000) res(Math.max(...seen))
        else requestAnimationFrame(f)
      }
      requestAnimationFrame(f)
    }))
    for (const name of ['earth1_righted', 'earth1_clear', 'earth1_calm']) await tool('set_story_var', { name, value: 'true' })
    const darkest = await veils
    await frames(4)
    const after1 = await earth1()
    check('Earth -1 achievements: mirror righted, glitch cleared, Parkie calm, behind a dip', before1.mirrored && !after1.mirrored && after1.state.righted && after1.state.clear && after1.temper === 'cranky' && after1.look !== 'earth-1-glitch' && before1.look === 'earth-1-glitch' && darkest > 0.5 && after1.veil === 0, { before1, after1, darkest })
    await shotAs('earth-1-righted')
    const share1 = (await tool('get_view', {})).share_url
    check('the share link of a righted Earth -1 carries the achievements', /body=earth-1/.test(share1) && /earth1_righted/.test(share1), share1)
    for (const name of ['earth1_righted', 'earth1_clear', 'earth1_calm']) await tool('set_story_var', { name, remove: true })
    await page.waitForFunction(() => !window.player.world.earth1.righted && window.player.world.veil === 0, null, { timeout: 120000, polling: 250 })
    await frames(4)
    const again1 = await earth1()
    check('without the achievements Earth -1 is mirrored and deranged again', again1.mirrored && again1.temper === 'deranged', again1)
    await tool('go_to', { link: link.replace('body=earth-1&', '').replace('lon=' + (-rank.lon).toFixed(6), 'lon=' + rank.lon.toFixed(6)).replace('heading=60', 'heading=300') })
    await frames(4)
    await page.waitForTimeout(8000)
    await shotAs('parkie-earth')
    const back = await page.evaluate(() => window.player.world.parkies.units[0].driver.sense())
    check('back on Earth it is the cranky unit again', back.temper === 'cranky' && back.body === 'earth', back)
  }
  // 8. Stromboli: its height tiles, the opening on the crater terrace, Squibb's home under it.
  await tool('go_to', { link: placedLink(hearth) })
  check("Squibb's home of fire streams in at Stromboli", await until('squibb-hearth', 'active', 180000), await stats())
  await page.waitForTimeout(20000)
  const view8 = await tool('get_view', {})
  // The ground there from the GLO-90 tiles (the crater terrace, about 735 m), not the ETOPO relief or a reading along the
  // leaning frame y (653 m, before world.groundHeightAt).
  check('Stromboli stands on its GLO-90 tiles (not the ETOPO relief)', view8.target && Math.abs(view8.target.lon) > 15.2 && Math.abs(view8.target.lon) < 15.22 && view8.target.height_m > 690, { target: view8.target })
  // From 4 km: the island on its tiles (a view of the terrace close up is one flat colour: no ground image there).
  // (on Earth -1 since section 0h: Earth -1's lon, placedAt)
  await tool('go_to', { ...placedAt(hearth), range_m: 4000, heading_deg: 160, pitch_deg: 30, animate: false })
  await shotAs('stromboli')
  // 4 km is past the scene's leave radius (2.2 km): back to the terrace, and the scene streams in again.
  await tool('go_to', { ...placedAt(hearth), range_m: hearth.view.range, heading_deg: (360 - hearth.view.heading) % 360, pitch_deg: hearth.view.pitch, animate: false })
  check("Squibb's home streams in again from the terrace", await until('squibb-hearth', 'active', 180000), await stats())
  // Down the shaft: a point in the chamber, from the frame metres of the anchor.
  const inside = await page.evaluate(() => {
    const w = window.player.world
    const inst = w.moglob.placed.instances.get('squibb-hearth')
    const m = inst.group.matrixWorld
    const local = (x, y, z) => {
      const e = m.elements
      return [(e[0] * x + e[4] * y + e[8] * z + e[12]) / 0.1, (e[1] * x + e[5] * y + e[9] * z + e[13]) / 0.1, (e[2] * x + e[6] * y + e[10] * z + e[14]) / 0.1]
    }
    return { target: local(-4, 5, 3) }
  })
  await tool('go_to', { point: inside.target, range_m: 14, heading_deg: 210, pitch_deg: 10, animate: false })
  await frames(10)
  await shotAs('hearth')
  const h = (await stats()).find((s) => s.id === 'squibb-hearth')
  // bytes: 0, because the cave and Squibb are fields (no mesh geometry in the pool).
  check("Squibb's home: built and measured, the person in the chamber", h && h.state === 'active' && h.build_ms != null && h.distance_m < 40, h)
}
