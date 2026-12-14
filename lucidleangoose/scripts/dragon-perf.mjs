import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../dist', import.meta.url))
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: process.env.HARDWARE
    ? []
    : [
        '--enable-unsafe-swiftshader',
        '--enable-unsafe-webgpu',
        '--use-vulkan=swiftshader',
        '--enable-features=Vulkan',
        '--use-angle=swiftshader',
      ],
})
try {
  const p = await browser.newPage({ viewport: { width: 1000, height: 640 } })
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url())
    if (u.hostname !== 'meridian.test') return r.abort()
    return r.fulfill({ path: root + (u.pathname === '/' ? '/index.html' : u.pathname) })
  })
  await p.goto('https://meridian.test/#dragon')
  await p.waitForFunction(() => window.ready && document.getElementById('loading').hidden)
  console.log(
    await p.evaluate(async () => {
      const now = () => performance.now()
      const draw = () => new Promise((r) => requestAnimationFrame(r))
      let start = now()
      while (now() - start < 6500) await draw()
      const result = []
      for (const state of ['idle', 'cast']) {
        let frames = 0
        const onFrame = player.afterFrame
        player.afterFrame = (...args) => {
          frames++
          onFrame(...args)
        }
        if (state === 'cast') document.getElementById('cast').click()
        start = now()
        while (now() - start < 5500) {
          await draw()
        }
        player.afterFrame = onFrame
        result.push({
          state,
          fps: Math.round((frames * 10000) / (now() - start)) / 10,
          scale: player.outputCanvas.width / innerWidth,
          groups: player.world.character.anatomy.program.groups.length,
          fields: player.world.character.anatomy.program.count,
        })
      }
      return result
    }),
  )
} finally {
  await browser.close()
}
