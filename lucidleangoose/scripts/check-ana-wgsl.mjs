// Compile the shaders of Ana in software WebGPU, without a build: node scripts/check-ana-wgsl.mjs (some seconds).
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { codes } from './ana-shaders.mjs'
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || ['/opt/pw-browsers/chromium', '/usr/bin/chromium'].find((f) => existsSync(f)), args: ['--no-sandbox', '--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan'] })
const page = await browser.newPage()
await page.route('**/*', (r) => r.fulfill({ body: '<p>', contentType: 'text/html' })); await page.goto('https://ana.test/')
const wrong = await page.evaluate(async (codes) => { const device = await (await navigator.gpu.requestAdapter()).requestDevice(), out = []; for (const [k, code] of Object.entries(codes)) for (const m of (await device.createShaderModule({ code }).getCompilationInfo()).messages) if (m.type === 'error') out.push(k + ' ' + m.lineNum + ':' + m.linePos + ' ' + m.message + '\n  ' + code.split('\n')[m.lineNum - 1].slice(Math.max(0, m.linePos - 60), m.linePos + 80)); return out }, codes)
await browser.close()
console.log(wrong.length ? wrong.join('\n') : 'Shaders of Ana: ' + Object.keys(codes).join(', ') + ' compile'); process.exitCode = +!!wrong.length
