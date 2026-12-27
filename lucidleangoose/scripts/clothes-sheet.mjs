// A sheet of Ana's clothes in the built app (#ana), in chosen poses: npx vite build --outDir <dist>; node scripts/clothes-sheet.mjs <dist> <folder> [rest:front,rest:side,rest:back,reach:three,sit:three,...]
// MESH=<file>: another ana-clothes-mesh.bin without a new build (FIT=<fit.bin> node scripts/garments/mesh-file.mjs <file> makes one). DUMP=1: also the bones and the camera of each picture.
// WEAR=orchard: other clothes (src/engine/ana/wardrobe.js), also single ones: WEAR=linen, WEAR=navy.jeans.boots.
// A fifth part of an item takes garments away: rest:three:1.0:0.92:shirt+belt. Her skin with the underwear is under them.
// The poses are those of sdf-body/poses.mjs. They are set, not solved by her muscles. WAYS=<folder>: also a pose with the name of a file way-<name>-0.json there (garments/outfit/pick-ways.mjs makes them from a real pick).
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { createRequire } from 'node:module'
import { matricesOf } from './sdf-body/shapes.mjs'
import { POSES } from './sdf-body/poses.mjs'
const require = createRequire(import.meta.url), { chromium } = (() => { for (const p of ['playwright', '/opt/node-tools/node_modules/playwright']) try { return require(p) } catch {} })()
const [, , dist, out, list = 'rest:front,rest:side,rest:back,reach:three,sit:three'] = process.argv, root = resolve(dist), origin = 'https://ana.test', shell = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell'
const YAW = { front: 0, three: 40, side: 90, left: -90, back: 180, behind: 140 }, FROM = [0, 1, 2, 3, 45, 45, 45, 45, 8, 9, 10, 11, 12, 13, 14, 15, 1]
/** Place and rotation rows of the 17 links, from the matrices of the pose. rest: the joints. */
const linksOf = (M, rest) => rest.slice(0, 17).flatMap((r, b) => { const m = M.slice(12 * FROM[b], 12 * FROM[b] + 12), row = (i) => m[4 * i] * r[0] + m[4 * i + 1] * r[1] + m[4 * i + 2] * r[2] + m[4 * i + 3]; return [row(0), row(1), row(2), m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]] })
const browser = await chromium.launch({ ...(existsSync(shell) && { executablePath: shell }), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] }), errors = []
const page = await browser.newPage({ viewport: { width: 520, height: 900 } }); page.setDefaultTimeout(300000); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 600)))
await page.route('**/*', (route) => { const url = new URL(route.request().url()), path = resolve(root, decodeURIComponent(url.pathname.slice(1))); if (url.origin !== origin || !path.startsWith(root + sep) || !existsSync(path)) return route.abort(); return route.fulfill({ path: process.env.MESH && /ana-clothes-mesh/.test(path) ? process.env.MESH : path }) })
await page.addInitScript(() => { let current; Object.defineProperty(window, 'player', { get: () => current, set(p) { current = p; p.scale = 1; p.paused = true; cancelAnimationFrame(p.loop) } }) })
await page.goto(`${origin}/index.html?offscreen&renderer=webgpu#ana?do=push${process.env.WEAR ? '&wear=' + process.env.WEAR : ''}`); await page.waitForFunction(() => window.ready || !document.querySelector('#error').hidden)
const wrong = await page.evaluate(() => (document.querySelector('#error').hidden ? null : document.querySelector('#error').textContent)); if (wrong) throw Error(wrong + errors.join('\n'))
const rest = await page.evaluate(() => { for (const e of document.querySelectorAll('body *')) if (e.tagName !== 'CANVAS' && !e.querySelector('canvas')) e.style.visibility = 'hidden'; const { ana } = player.world.atlas; Object.defineProperty(ana.state, 'links', { get: () => window.links, configurable: true }); return Array.from(ana.state.rest, (r) => Array.from(r)) })
for (const item of list.split(',')) {
  const [pose, way, half = '1.0', height = '0.92', away = ''] = item.split(':'), M = POSES[pose] ? matricesOf(POSES[pose]) : JSON.parse(readFileSync(`${process.env.WAYS}/way-${pose}-0.json`)).M; await page.evaluate(async ([links, yaw, half, height, away]) => {
    window.links = Float32Array.from(links); for (const k of ['shirt', 'trousers', 'belt', 'shoes', 'hair']) window.lucidGoose.compositor.setPart('ana', k, 'show', away.includes(k) ? { clear: 0 } : null)
    await player.world.atlas.layersReady(); const { ana } = player.world.atlas, done = async () => { while (player.stage.busy || player.stage.pending) await new Promise((r) => setTimeout(r, 4)) }
    for (let i = 0; i < 25; i++) player.world.step(1 / 30)
    const at = [ana.pivot('body')[0], height, ana.pivot('body')[2]], far = half / Math.tan(((player.camera.fov ?? 34) * Math.PI) / 360), h = (yaw * Math.PI) / 180, p = [at[0] + far * Math.cos(h), at[1] + 0.06 * far, at[2] + far * Math.sin(h)]
    player.controls.target.set(...at); player.camera.position.set(...p); player.camera.lookAt(...at); player.camera.updateMatrixWorld(); for (let i = 0; i < 2; i++) { player.last = null; player.stillFrame = null; player.frame(performance.now()); await done() }
  }, [linksOf(M, rest), YAW[way], +half, +height, away])
  if (process.env.DUMP) writeFileSync(`${out}/${item.replaceAll(':', '-')}.json`, JSON.stringify(await page.evaluate(() => { const { ana } = player.world.atlas, c = player.camera, m = ana.personMatrices; c.updateMatrixWorld(); return { M: Array.from(typeof m === 'function' ? m.call(ana) : m), view: Array.from(c.matrixWorldInverse.elements), fov: c.fov, at: Array.from(c.matrixWorld.elements) } })))
  await page.screenshot({ path: `${out}/${item.replaceAll(':', '-')}.png` })
}
await browser.close(); console.log(errors.length ? 'ERRORS ' + [...new Set(errors)].slice(0, 5).join('\n') : 'no errors'); process.exitCode = +!!errors.length
