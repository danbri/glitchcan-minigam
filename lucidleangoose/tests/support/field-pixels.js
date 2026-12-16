import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

// Exercise actual queue submission, persistent compute results and two
// simultaneous render surfaces. Feed native ES modules to Chromium directly.
export async function checkFieldPixels(doc) {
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
    for (const mode of ['portable', 'standard']) {
      const page = await browser.newPage()
      await page.route('**/*', async (route) => {
        const path = new URL(route.request().url()).pathname
        if (path === '/')
          return route.fulfill({
            contentType: 'text/html',
            body: '<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>',
          })
        if (!/^\/(?:src|node_modules\/three\/(?:build|examples\/jsm))\/[\w./-]+\.js$/.test(path))
          return route.abort()
        const body = await readFile(new URL('../..' + path, import.meta.url))
        return route.fulfill({ contentType: 'application/javascript', body })
      })
      await page.goto('https://field.test/?offscreen&fields=' + mode)
      const result = await page.evaluate(renderPairs, doc)
      assert.equal(result.mode, mode)
      assert.deepEqual(result.errors, [])
      assert.equal(result.mismatches, 0)
      assert.ok(result.different >= 8)
      await page.close()
    }
  } finally {
    await browser.close()
  }
}

async function renderPairs(doc) {
  const { Scene, PerspectiveCamera, Group } = await import('three')
  const { fieldStage } = await import('/src/engine/field-gpu.js')
  const { compileField } = await import('/src/engine/field-program.js')
  const errors = []
  const create = () => fieldStage(document.createElement('canvas'), (err) => errors.push(err.message))
  const warm = await create()
  const cold = await create()
  const { device, format } = warm
  const width = 128,
    height = 96
  const texture = device.createTexture({
    size: [width, height],
    format,
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
  })
  const surface = { texture, width, height }
  const output = device.createBuffer({
    size: width * height * 4,
    usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
  })
  const camera = new PerspectiveCamera(40, width / height, 0.08, 520)
  const actor = new Group()
  const makeWorld = () => ({ scene: new Scene().add(actor), character: true })
  let world = makeWorld()
  async function image(stage, program, economy = true) {
    actor.program = program
    stage.render(world, camera, economy, surface)
    const cmd = device.createCommandEncoder()
    cmd.copyTextureToBuffer({ texture }, { buffer: output, bytesPerRow: width * 4 }, [width, height])
    device.queue.submit([cmd.finish()])
    await output.mapAsync(GPUMapMode.READ)
    const data = new Uint32Array(output.getMappedRange()).slice()
    output.unmap()
    return data
  }
  const p = compileField(doc)
  let previous,
    different = 0,
    mismatches = 0
  camera.position.z = 9
  const actions = [
    () => {},
    () => {
      camera.position.x = 0.065
    },
    () => p.update({ lift: 0.5, tip: [0.2, 0.8, 0.45], glow: 0.65 }),
    () => {
      camera.position.z = 2
    },
    () => p.update({ softness: 0.65, size: 0.23, where: [-2, 0.3, 0.1] }),
    () => p.setLayerVisible('/Sweep', false),
    () => p.update({ size: 0.45, tip: [0.8, 0.1, 0.3] }),
    () => p.setLayerVisible('/Sweep', true),
    () => {
      camera.position.z = 9
    },
    () => p.setLayerSolo('/Joint'),
    () => p.setLayerSolo(null),
    () => {
      actor.scale.x = -1
    },
    () => {
      world = makeWorld()
      p.update({ scale: 0.53 })
    },
  ]
  for (const update of actions) {
    update()
    const next = compileField({ ...doc, channels: structuredClone(p.signals) })
    for (const layer of p.layerTree) next.setLayerVisible(layer.id, layer.visible)
    next.setLayerSolo(p.soloLayer)
    const cached = await image(warm, p)
    const fresh = await image(cold, next)
    if (previous && cached.some((value, index) => value !== previous[index])) different++
    for (let i = 0; i < cached.length; i++) if (cached[i] !== fresh[i]) mismatches++
    previous = cached
  }
  // Full quality keeps every region of a partly visible actor, skips all
  // work when looking away, and must catch up edits on the first frame back.
  if (warm.fieldMode === 'standard') {
    camera.position.z = 2
    await image(warm, p, false)
    if (warm.fieldProfile()[0].active !== p.visibleGroups.length) throw Error('Clipped partial actor')
    camera.rotation.y = Math.PI
    p.update({ lift: 0.05 })
    await image(warm, p, false)
    if (warm.fieldProfile()[0].active) throw Error('Queued absent actor')
    camera.rotation.y = 0
    camera.position.z = 9
    const cached = await image(warm, p, false)
    const fresh = await image(cold, compileField({ ...doc, channels: structuredClone(p.signals) }), false)
    for (let i = 0; i < cached.length; i++) if (cached[i] !== fresh[i]) mismatches++
  }
  output.destroy()
  texture.destroy()
  warm.dispose()
  cold.dispose()
  return { mode: warm.fieldMode, errors, mismatches, different }
}
