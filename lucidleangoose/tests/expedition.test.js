import test from 'node:test'
import assert from 'node:assert/strict'
import { assembleTitan } from '../scripts/expedition.mjs'
import { readFileSync } from 'node:fs'

const source = assembleTitan()
const shaders = JSON.parse(source.match(/^const shaders = (.*)$/m)[1])
const places = JSON.parse(readFileSync(new URL('../src/expedition/places.json', import.meta.url)))
const names = new Set(places.map((p) => p.id))

test('Drift City is a lazy, scoped module with all story addresses and no second device or frame loop', async () => {
  const { html, mount } = await import(
    'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
  )
  assert.equal(typeof mount, 'function')
  assert.match(html, /id="gateGo"/)
  assert.doesNotMatch(html, /<iframe|<script|fonts\.google/)
  assert.doesNotMatch(source, /\.requestDevice\(|requestAnimationFrame\(frame\)|getContext\(["']webgl/)
  assert.equal(names.size, 54)
  for (const id of [
    'conway_corner',
    'market_3',
    'cold_tap',
    'warmhouse_club',
    'low_orbit_bar',
    'lantern_cellar',
  ])
    assert.ok(names.has(id))
  for (const p of places) assert.ok([p.x, p.y, p.z, p.yaw, p.pitch].every(Number.isFinite), p.id)
})
test(
  'Titan shaders compile for all quality levels, rooms, physics, space and post',
  { skip: process.env.MERIDIAN_WEBGPU !== '1' },
  async () => {
    const { chromium } = await import('playwright')
    const browser = await chromium.launch({
      executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
      args: [
        '--enable-unsafe-webgpu',
        '--enable-unsafe-swiftshader',
        '--use-angle=swiftshader',
        '--use-vulkan=swiftshader',
        '--enable-features=Vulkan',
      ],
    })
    try {
      const page = await browser.newPage()
      await page.route('https://titan.test/', (r) =>
        r.fulfill({ contentType: 'text/html', body: '<body>' }),
      )
      await page.goto('https://titan.test/')
      // Exercise the exact source assembly in init(), interrupting before
      // pipeline optimisation. SwiftShader is too slow to draw the Full tier.
      const fragments = source.slice(
        source.indexOf('const stubFn ='),
        source.indexOf('async function buildAll'),
      )
      const rooms = source.slice(
        source.indexOf('const ROOMS ='),
        source.indexOf('// the room you are in now'),
      )
      const dispatch = source.slice(
        source.indexOf('const roomDispatch ='),
        source.indexOf('function roomModule()'),
      )
      const generate =
        'const shaders=' +
        JSON.stringify(shaders) +
        ';\n' +
        fragments +
        '\n' +
        rooms +
        '\n' +
        dispatch +
        '\nexport {shaders,liteScene,ROOMS,roomDispatch};'
      const program = await import(
        'data:text/javascript;base64,' + Buffer.from(generate).toString('base64')
      )
      const common = shaders['wgsl-common']
      const roomsCode =
        shaders['wgsl-rooms'] +
        program.ROOMS.map((room) => shaders['wgsl-room-' + room.wgsl]).join('\n') +
        program.roomDispatch()
      const modules = Object.fromEntries(
        ['phys', 'space', 'post'].map((key) => [key, common + shaders['wgsl-' + key]]),
      )
      for (const lite of [false, true]) {
        const scene = common + (lite ? program.liteScene(shaders['wgsl-scene']) : shaders['wgsl-scene'])
        modules[lite ? 'lite' : 'full'] = scene + shaders['wgsl-rooms-off'] + shaders['wgsl-compact']
        modules[lite ? 'lite interiors' : 'full interiors'] = scene + roomsCode
      }
      const errors = await page.evaluate(async (code) => {
        const device = await (await navigator.gpu.requestAdapter()).requestDevice()
        const failures = []
        for (const [label, src] of Object.entries(code)) {
          const mod = device.createShaderModule({ label, code: src })
          const info = await mod.getCompilationInfo()
          for (const m of info.messages)
            if (m.type === 'error') failures.push(label + ' at ' + m.lineNum + ' ' + m.message)
        }
        device.destroy()
        return failures
      }, modules)
      assert.deepEqual(errors, [])
    } finally {
      await browser.close()
    }
  },
)
