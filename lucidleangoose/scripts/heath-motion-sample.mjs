// Direct WebGPU frames. No skeleton playback, interpolation or screen overlays.
// From lucidleangoose with ffmpeg installed. Use a scratch directory for frames.
import { chromium } from 'playwright'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
const base = 'docs/studies/picture-house/'
const scratch = mkdtempSync(join(tmpdir(), 'goose-motion-'))
console.log(scratch)
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: [
    '--enable-unsafe-webgpu',
    '--use-vulkan=swiftshader',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-features=Vulkan',
  ],
})
async function record(id, url, width, height, drag) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' })
  page.on('pageerror', (e) => console.log(id, e.message))
  await page.route('https://motion.test/**', (r) => {
    const name = new URL(r.request().url()).pathname.slice(1)
    if (!/^[\w.-]+\.(html|js|wgsl|bin|webp)$/.test(name)) return r.fulfill({ status: 404 })
    return r.fulfill({ path: base + name })
  })
  await page.addInitScript(() => {
    let next,
      queue,
      ms = 1000
    const submit = GPUQueue.prototype.submit
    GPUQueue.prototype.submit = function (c) {
      queue = this
      return submit.call(this, c)
    }
    window.requestAnimationFrame = (fn) => {
      next = fn
      return 1
    }
    window.capture = async (dt, save) => {
      if (!next) return false
      ms += dt
      queue = null
      next(ms)
      if (!queue) return false
      // Copy the actual drawing buffer before the browser presents it.
      const image = save ? document.querySelector('canvas').toDataURL('image/png') : true
      await queue.onSubmittedWorkDone()
      return image
    }
  })
  await page.goto('https://motion.test/' + url)
  for (let i = 0; !(await page.evaluate(() => capture(0, false))); i++) {
    if (i > 800) throw Error(await page.textContent('#status'))
    await page.waitForTimeout(75)
  }
  if (drag) {
    await page.mouse.move(150, 170)
    await page.mouse.down()
    await page.mouse.move(150 + drag, 170)
    await page.mouse.up()
  }
  for (let i = -30; i < 120; i++) {
    const data = await page.evaluate((i) => capture(i < 0 ? 50 : 1000 / 48, i >= 0), i)
    if (!data) throw Error(id + ' missed frame ' + i)
    if (i >= 0)
      writeFileSync(
        join(scratch, id + i.toString().padStart(3, '0') + '.png'),
        Buffer.from(data.split(',')[1], 'base64'),
      )
    if (i % 30 === 0) console.log(id, i)
  }
  await page.close()
}
try {
  await record('walk', 'reflex.html?demo=1&model=human&exercise=walk&form=F', 512, 620, 44)
  await record('run', 'reflex.html?demo=1&model=human&exercise=run&form=M', 512, 620, -138)
  await record('lion', 'lion.html?yaw=.24&zoom=1.02&paused=0', 1024, 492, 0)
} finally {
  await browser.close()
}
const inputs = ['walk', 'run', 'lion'].flatMap((id) => [
  '-framerate',
  '24',
  '-i',
  join(scratch, id + '%03d.png'),
])
execFileSync('ffmpeg', [
  '-loglevel',
  'error',
  '-y',
  ...inputs,
  '-filter_complex',
  '[0:v][1:v]hstack[top];[top][2:v]vstack',
  '-pix_fmt',
  'yuv420p',
  '-crf',
  '17',
  '-movflags',
  '+faststart',
  '-metadata',
  'title=Lucid Goose · Walk, run, gallop · half speed',
  '-metadata',
  'comment=Adapted CC BY 4.0 models by ddd, prajivtv and Pebegou. Sources and changes at https://github.com/danbri/glitchcan-minigam/blob/master/lucidleangoose/docs/people-body/heath-human.md',
  base + 'walk-run-gallop.mp4',
])
