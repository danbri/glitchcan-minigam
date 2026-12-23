// The join of src/engine/characters/skin-join.js run in WebGPU (software, headless), then cell-mend.js, on the corners that muscles-posed.mjs wrote with CORNERS=1. It writes <pose>-gpu<side>.f32
// beside them; GPU=1 python3 scripts/layers/join-check.py then measures those: node scripts/layers/join-gpu.mjs <folder with the corners> [pose ...]. The skin form is the one of this checkout. MEND_ONLY=1: without the join.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { matricesOf } from '../sdf-body/shapes.mjs'
import { POSES as P } from '../sdf-body/poses.mjs'
const [folder, ...only] = process.argv.slice(2), repo = resolve(fileURLToPath(new URL('../../../', import.meta.url))), origin = 'https://join.test', TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html' }
const poses = Object.fromEntries(Object.entries({ ...Object.fromEntries([0, 90, 120, 150, 160].map((a) => ['arm' + a, { 'upper/1': [a, 0, 0] }])), knee: P.knee, sit: P.sit, bend: P.bend, overhead: P.overhead }).filter(([k, v]) => v && (!only.length || only.includes(k))))
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] }), page = await browser.newPage()
page.on('console', (m) => console.log('page:', m.text().slice(0, 600))); page.on('pageerror', (e) => console.log('page error:', e.message))
await page.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.pathname === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>join</title>' }); const p = resolve(repo, '.' + decodeURIComponent(u.pathname)); return u.origin === origin && p.startsWith(repo + sep) && existsSync(p) ? r.fulfill({ body: readFileSync(p), contentType: TYPES[extname(p)] ?? 'application/octet-stream' }) : r.abort() })
await page.goto(origin + '/')
const b64 = (f) => readFileSync(folder + '/' + f).toString('base64')
await page.evaluate(async ({ rest, cells }) => {
  const from = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer), adapter = await navigator.gpu.requestAdapter(), device = await adapter.requestDevice(); device.onuncapturederror = (e) => console.log('GPU ' + e.error.message)
  const { createSkinJoin } = await import('/lucidleangoose/src/engine/characters/skin-join.js'), r = rest.map((s) => from(s, Float32Array)), n = r[0].length / 3, all = new Float32Array(8 * n); r.forEach((p, l) => { for (let i = 0; i < n; i++) all.set(p.subarray(3 * i, 3 * i + 3), 4 * (i + l * n)) })
  const seen = new Set(), list = [], c = from(cells, Uint32Array); for (let i = 0; i < c.length; i += 8) { const k = c.subarray(i, i + 8).join(); if (!seen.has(k)) { seen.add(k); list.push(...c.subarray(i, i + 8)) } }
  const U = GPUBufferUsage, places = device.createBuffer({ size: 32 * n, usage: U.STORAGE | U.COPY_DST | U.COPY_SRC }), cell = device.createBuffer({ size: 4 * list.length, usage: U.STORAGE | U.COPY_DST }), back = device.createBuffer({ size: 32 * n, usage: U.MAP_READ | U.COPY_DST }); device.queue.writeBuffer(cell, 0, Uint32Array.from(list))
  const join = await createSkinJoin({ device }, { places, cells: cell, rest: all, count: { corners: n, cells: list.length / 8 } })
  const mend = await (await import('/lucidleangoose/src/engine/characters/cell-mend.js')).createCellMend({ device }, { places, cells: cell, rest: all, count: { corners: n, cells: list.length / 8 } })
  window.go = async ({ M, at, noJoin }) => { const p = new Float32Array(8 * n); at.forEach((s, l) => p.set(from(s, Float32Array), 4 * n * l)); device.queue.writeBuffer(places, 0, p); join.update(Float32Array.from(M)); const cmd = device.createCommandEncoder(); if (!noJoin) join.place(cmd); mend.update([1, 0, 0, 0, 0, 1, 0, 0, 0]); mend.place(cmd); cmd.copyBufferToBuffer(places, 0, back, 0, 32 * n); device.queue.submit([cmd.finish()]); await back.mapAsync(GPUMapMode.READ); const out = new Uint8Array(back.getMappedRange().slice(0)); back.unmap(); let s = ''; for (let i = 0; i < out.length; i += 8192) s += String.fromCharCode(...out.subarray(i, i + 8192)); return btoa(s) }
}, { rest: ['rest0.raw', 'rest1.raw'].map(b64), cells: b64('cells.raw') })
for (const [name, pose] of Object.entries(poses)) { const out = Buffer.from(await page.evaluate((o) => go(o), { M: [...matricesOf(pose)], noJoin: !!process.env.MEND_ONLY, at: [0, 1].map((l) => b64(`${name}-corners${l}.f32`)) }), 'base64'); [0, 1].forEach((l) => writeFileSync(`${folder}/${name}-gpu${l}.f32`, out.subarray((l * out.length) / 2, ((l + 1) * out.length) / 2))); console.log(name, 'done') }
await browser.close()
