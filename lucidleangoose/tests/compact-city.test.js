// MERIDIAN_WEBGPU=1 node --test tests/compact-city.test.js
// Replay the same streamed textures and frozen uniforms through two pipelines.
// Instrument shader work in the test only. Timings are diagnostics, while
// coverage, colour, depth and the counts of shader calls are assertions.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { assembleTitan } from '../scripts/expedition.mjs'

async function compareCity() {
  const { prepareCity, enterCity } = await import('/expedition.js')
  const device = await (await navigator.gpu.requestAdapter()).requestDevice()
  const errors = []
  device.onuncapturederror = (e) => errors.push(e.error.message)
  let source, sceneDesc, sceneGroup, uniform, cells
  const makeTexture = device.createTexture.bind(device)
  device.createTexture = (desc) => {
    const texture = makeTexture(desc)
    // The streamed ring contains three RGBA32F texels per block.
    if (texture.width === 288 && texture.height === 96 && texture.format === 'rgba32float')
      cells = texture
    return texture
  }
  // Retain the real shader, pipeline layout and matching scene bindings.
  const makeShader = device.createShaderModule.bind(device)
  device.createShaderModule = (desc) => {
    if (desc.code.includes('@fragment fn compactCity')) source = desc.code
    return makeShader(desc)
  }
  const makePipeline = device.createRenderPipelineAsync.bind(device)
  device.createRenderPipelineAsync = (desc) => {
    if (desc.fragment?.entryPoint === 'compactCity') sceneDesc = desc
    return makePipeline(desc)
  }
  const bind = device.createBindGroup.bind(device)
  device.createBindGroup = (desc) => {
    const group = bind(desc)
    const entries = new Map(desc.entries.map((e) => [e.binding, e.resource]))
    if (entries.has(15) && entries.has(22)) {
      sceneGroup = group
      uniform = entries.get(0).buffer
    }
    return group
  }
  const clean = []
  const world = { cleanup: (f) => clean.push(f) }
  await prepareCity(world)
  enterCity(
    world,
    {
      stage: { device, software: true, format: navigator.gpu.getPreferredCanvasFormat() },
      quality: {},
    },
    () => {},
  )
  const city = world.expedition
  try {
    const deadline = performance.now() + 90000
    while (!city.draw) {
      if (city.error || performance.now() > deadline)
        throw Error(city.error || 'City startup timed out')
      await new Promise((r) => setTimeout(r, 10))
    }
    const width = 64,
      height = 64,
      pixels = width * height
    const formats = ['rgba16float', 'rgba32uint']
    const textures = formats.map((format) =>
      device.createTexture({
        format,
        size: [width, height],
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
      }),
    )
    const read = device.createBuffer({
      size: pixels * 24,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
    async function pipeline(reference) {
      let code = source
      function patch(pattern, replacement) {
        const result = code.replace(pattern, replacement)
        if (result === code) throw Error('Missing Compact probe hook for ' + pattern)
        code = result
      }
      // Rebuild the unoptimized order. Find the closest terrain/skyline
      // first and clip the local ray against that, even for an opaque hit.
      if (reference) {
        patch(
          'var far=FarHit(FARMAX,0,vec2i(0),0);',
          'var far=traceFar(ro,rd,0.,FARMAX,u.reg.w>.5);',
        )
        patch(/if\(mat==0 \|\| t>=compactRange[^}]+\}/, '')
        patch('min(limit,t)', 'min(compactRange,t)')
        patch(/if\(ro.y<0.\)\{[^}]+\}\s*\}/, '')
        patch('i<14 && limit>0.', 'i<14')
        patch('start<end && compactCandidate(a,origin+rd*start,origin+rd*end)', 'start<end')
        patch('let ro=u.camPos;', 'let ro=u.camPos; let initialSky=skyCol(rd);')
        patch('return vec4f(skyCol(rd),FARMAX);', 'return vec4f(initialSky,FARMAX);')
      }
      // Count far walks, mip lookups, bilinear patches and local SDF calls.
      const hooks = ['traceFar', 'ffLoad', 'farCell', 'compactField']
      for (const [i, name] of hooks.entries()) {
        patch(new RegExp('fn ' + name + '[(][^{}]+[{]'), (prefix) => prefix + 'calls[' + i + ']++;')
      }
      patch(/@fragment fn compactCity[^\n]+/, 'fn cityColor(fc:vec4f)->vec4f{')
      code += `
        var<private> calls:vec4u;
        struct SampleCity { @location(0) color:vec4f, @location(1) work:vec4u }
        @fragment fn probe(@builtin(position) fc:vec4f)->SampleCity{
          let color=cityColor(fc);
          return SampleCity(color,calls);
        }`
      const module = makeShader({ code })
      return makePipeline({
        ...sceneDesc,
        fragment: { entryPoint: 'probe', module, targets: formats.map((format) => ({ format })) },
      })
    }
    const pipes = await Promise.all([pipeline(true), pipeline(false)])
    async function sample(pipe) {
      const cmd = device.createCommandEncoder()
      const pass = cmd.beginRenderPass({
        colorAttachments: textures.map((tex) => ({
          view: tex.createView(),
          loadOp: 'clear',
          storeOp: 'store',
        })),
      })
      pass.setPipeline(pipe)
      pass.setBindGroup(0, sceneGroup)
      pass.draw(3)
      pass.end()
      textures.forEach((texture, k) =>
        cmd.copyTextureToBuffer(
          { texture },
          { buffer: read, offset: k * pixels * 8, bytesPerRow: width * (k ? 16 : 8) },
          [width, height],
        ),
      )
      const start = performance.now()
      device.queue.submit([cmd.finish()])
      await read.mapAsync(GPUMapMode.READ)
      const elapsed = performance.now() - start
      const data = read.getMappedRange()
      const colour = new Uint16Array(data, 0, pixels * 4).slice()
      const counters = new Uint32Array(data, pixels * 8)
      const total = [0, 0, 0, 0]
      counters.forEach((n, i) => (total[i % 4] += n))
      read.unmap()
      return { colour, total, elapsed }
    }
    const rows = []
    let now = performance.now()
    for (const place of [
      'conway_corner',
      'market_3',
      'street_7',
      'home',
      'market_1',
      'roof_0',
      'street_3',
      'works_4',
      'summit',
      'underwater',
      'streaming',
    ]) {
      const synthetic = place === 'underwater' || place === 'streaming'
      city.api.jump(synthetic ? 'conway_corner' : place)
      city.frame((now += 17))
      await device.queue.onSubmittedWorkDone()
      device.queue.writeBuffer(uniform, 0, new Float32Array([width * 2, height]))
      if (synthetic) {
        // Inside a terrain tile, or crossing a missing tile before hitting
        // another building. Neither ray may take the clear-segment shortcut.
        const x = -260.5,
          z = -338.5
        device.queue.writeBuffer(
          uniform,
          16,
          new Float32Array([x, place === 'underwater' ? -1 : 70, z]),
        )
        if (place === 'streaming') {
          const slot = (v) => ((Math.floor(v / 26) % 96) + 96) % 96
          device.queue.writeTexture(
            { texture: cells, origin: [slot(x) * 3, slot(z)] },
            new Float32Array([16000000, 16000000, 0, 0]),
            {},
            [1, 1],
          )
        }
      }
      const results = []
      for (const p of pipes) results.push(await sample(p))
      const [a, b] = results
      let colors = 0,
        depth = 0
      a.colour.forEach((value, i) => {
        if (value !== b.colour[i]) {
          if (i % 4 === 3) depth++
          else colors++
        }
      })
      const ms = [[], []]
      for (let i = 0; i < (synthetic ? 0 : 3); i++)
        for (const j of i % 2 ? [1, 0] : [0, 1]) {
          ms[j].push((await sample(pipes[j])).elapsed)
        }
      rows.push({
        place,
        colors,
        depth,
        pixels,
        old: a.total,
        next: b.total,
        ms: synthetic ? undefined : ms.map((r) => Math.round(r.sort((a, b) => a - b)[1])),
      })
    }
    return { errors, rows }
  } finally {
    clean.forEach((f) => f())
    device.destroy()
  }
}
test(
  'Compact city skips hidden skyline walks without changing linear colour or depth',
  { skip: !process.env.MERIDIAN_WEBGPU },
  async (t) => {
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
    t.after(() => browser.close())
    const page = await browser.newPage({ viewport: { width: 304, height: 152 } })
    const files = {
      '/expedition.js': await readFile(new URL('../src/expedition.js', import.meta.url), 'utf8'),
      '/titan/expedition.js': assembleTitan(),
    }
    await page.route('**/*', async (r) => {
      const path = new URL(r.request().url()).pathname
      if (path === '/')
        return r.fulfill({
          contentType: 'text/html',
          body: '<button id="world-xr" hidden></button>',
        })
      // src/expedition.js imports the engine's depth, draw-count and governor modules.
      if (/^\/(expedition|engine)\/[a-z0-9_-]+\.js$/i.test(path)) {
        files[path] = await readFile(new URL('../src' + path, import.meta.url), 'utf8')
      }
      if (!files[path]) return r.abort()
      return r.fulfill({ contentType: 'text/javascript', body: files[path] })
    })
    await page.goto('https://lucid.test/#expedition?graphics=compact&place=conway_corner')
    const { errors, rows } = await page.evaluate(compareCity)
    t.diagnostic('Reference and Compact counts per frozen view. Timing in ms includes readback.')
    console.table(
      rows.map(({ place, old, next, ms }) => ({
        place,
        farWalk: [old[0], next[0]],
        levelReads: [old[1], next[1]],
        groundPatches: [old[2], next[2]],
        localSDF: [old[3], next[3]],
        ms,
      })),
    )
    assert.deepEqual(errors, [])
    for (const row of rows) {
      assert.equal(row.colors, 0, row.place)
      assert.equal(row.depth, 0, row.place)
      assert.equal(row.old[0], row.pixels)
      assert.ok(row.next[0] <= row.old[0])
      if (row.place === 'underwater' || row.place === 'streaming')
        assert.equal(row.next[0], row.pixels)
      if (row.place === 'streaming') assert.ok(row.next[3] > 0)
      if (row.place === 'conway_corner' || row.place === 'market_3') {
        assert.ok(row.next[0] < row.old[0] * 0.8)
        assert.ok(row.next[1] < row.old[1] * 0.8)
        assert.ok(row.next[2] <= row.old[2])
        assert.ok(row.next[3] < row.old[3])
      }
    }
  },
)
