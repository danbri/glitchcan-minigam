// Compile the shaders of Ana in software WebGPU, without a build: node scripts/check-ana-wgsl.mjs (some seconds).
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { LEVELS_LAYERED, STRANDS, UNFILM, composeCode, layered } from '../src/engine/ana/look.js'
import { HAIR_WGSL } from '../docs/studies/faces/hair-gpu.js'
import { layerWGSL } from '../src/engine/characters/layer-gpu.js'
import { DYE } from '../docs/studies/faces/skin.js'
import { encodeWGSL, lightWGSL, shadowWGSL } from '../src/engine/ana/light.js'
import { formShadowWGSL, formWGSL } from '../src/engine/ana/dress-form.js'
import { thingsShadowWGSL, thingsWGSL } from '../src/engine/ana/things.js'
import { ringWGSL } from '../src/engine/ana/ring.js'
import { bodyWGSL, castLayersWGSL, castWGSL, faceWGSL } from '../src/engine/ana/skin.js'
const codes = { light: lightWGSL, ring: ringWGSL(lightWGSL), cast: castWGSL(shadowWGSL), body: bodyWGSL(lightWGSL, DYE.Ana), face: faceWGSL(lightWGSL, { tone: [0.5, 0.3, 0.2], lash: [0, 0, 0, 1], brow: 0.8, eyes: [0, 0, 0, 0], own: [0.1, 0.1, 0.1] }), things: thingsWGSL(lightWGSL), thingsShadow: thingsShadowWGSL(shadowWGSL) }
const shape = { tone: [0.5, 0.3, 0.2], lash: [0, 0, 0, 1], brow: 0.8, eyes: [0, 0, 0, 0], own: [0.1, 0.1, 0.1] }
Object.assign(codes, { compose: composeCode(encodeWGSL), form: formWGSL(lightWGSL), 'form, shadow': formShadowWGSL(shadowWGSL), 'cast, layers': castLayersWGSL(shadowWGSL), 'face, layers': faceWGSL(lightWGSL, shape, layered(2)), 'body, layers': bodyWGSL(lightWGSL, DYE.Ana, layered(2)), 'inside, layers': lightWGSL + layered(2) + layerWGSL, hair: HAIR_WGSL(), 'hair, tone': HAIR_WGSL(0, '', STRANDS), 'hair, layers': HAIR_WGSL(0, layered(1) + UNFILM), 'things, layers': thingsWGSL(lightWGSL, layered(2)), 'ring, layers': ringWGSL(lightWGSL, LEVELS_LAYERED) })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
const page = await browser.newPage()
await page.route('**/*', (r) => r.fulfill({ body: '<p>', contentType: 'text/html' })); await page.goto('https://ana.test/')
const wrong = await page.evaluate(async (codes) => { const device = await (await navigator.gpu.requestAdapter()).requestDevice(), out = []; for (const [k, code] of Object.entries(codes)) for (const m of (await device.createShaderModule({ code }).getCompilationInfo()).messages) if (m.type === 'error') out.push(k + ' ' + m.lineNum + ':' + m.linePos + ' ' + m.message + '\n  ' + code.split('\n')[m.lineNum - 1].slice(Math.max(0, m.linePos - 60), m.linePos + 80)); return out }, codes)
await browser.close()
console.log(wrong.length ? wrong.join('\n') : 'Shaders of Ana: ' + Object.keys(codes).join(', ') + ' compile'); process.exitCode = +!!wrong.length
