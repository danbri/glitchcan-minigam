// Compile the shaders of Ana in software WebGPU, without a build: node scripts/check-ana-wgsl.mjs (some seconds).
import { existsSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { DYE } from '../docs/studies/faces/skin.js'
import { lightWGSL, shadowWGSL } from '../src/engine/ana/light.js'
import { pack } from '../src/engine/ana/analytic-head-data.js'
import { headWGSL, sortWGSL } from '../src/engine/ana/analytic-head-wgsl.js'
import { ringWGSL } from '../src/engine/ana/ring.js'
import { bodyWGSL, castWGSL, faceWGSL } from '../src/engine/ana/skin.js'
const face = faceWGSL(lightWGSL, { tone: [0.5, 0.3, 0.2], lash: [0, 0, 0, 1], brow: 0.8, eyes: [0, 0, 0, 0] }), head = pack(JSON.parse(readFileSync(new URL('../public/characters/ana-head.json', import.meta.url))))
const codes = { light: lightWGSL, ring: ringWGSL(lightWGSL), cast: castWGSL(shadowWGSL), body: bodyWGSL(lightWGSL, DYE.Ana), face, analytic: headWGSL(face, [0, 0, 0], head), cells: sortWGSL(head) }
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
const page = await browser.newPage()
await page.route('**/*', (r) => r.fulfill({ body: '<p>', contentType: 'text/html' })); await page.goto('https://ana.test/')
const wrong = await page.evaluate(async (codes) => { const device = await (await navigator.gpu.requestAdapter()).requestDevice(), out = []; for (const [k, code] of Object.entries(codes)) for (const m of (await device.createShaderModule({ code }).getCompilationInfo()).messages) if (m.type === 'error') out.push(k + ' ' + m.lineNum + ':' + m.linePos + ' ' + m.message + '\n  ' + code.split('\n')[m.lineNum - 1].slice(Math.max(0, m.linePos - 60), m.linePos + 80)); return out }, codes)
await browser.close()
console.log(wrong.length ? wrong.join('\n') : 'Shaders of Ana: ' + Object.keys(codes).join(', ') + ' compile'); process.exitCode = +!!wrong.length
