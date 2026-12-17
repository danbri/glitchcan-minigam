// A silent 19.2 second cut of the interactive shadow study.
// CHROMIUM=/usr/bin/chromium node scripts/cast-film.mjs
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { writeFile, mkdtemp, copyFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const directory = new URL('../docs/studies/05-figures/', import.meta.url)
const temp = await mkdtemp(join(tmpdir(), 'cast-film-'))
const movie = join(temp, 'reply.mp4')
const poster = join(temp, 'reply.jpg')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage()
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    if (!/^\/[a-zIV-]+\.(html|png|json|js)$/.test(path)) return route.abort()
    return route.fulfill({ path: fileURLToPath(new URL(path.slice(1), directory)) })
  })
  await page.goto('https://lucid.test/shadows.html#reply')
  await page.waitForSelector('#stage[data-cast="VII,V"]')
  const encoder = spawn(
    'ffmpeg',
    [
      '-v',
      'error',
      '-framerate',
      '30',
      '-f',
      'image2pipe',
      '-i',
      'pipe:0',
      '-c:v',
      'libx264',
      '-threads',
      '3',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      movie,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  const finished = once(encoder, 'close')
  try {
    for (const [left, right, change] of [
      ['VII', 'V', null],
      ['III', 'II', 'swap'],
      ['I', 'IV', 'swap'],
      ['VI', 'VIII', 'sync'],
    ]) {
      await page.selectOption('#left', left)
      await page.selectOption('#right', right)
      await page.waitForSelector('#stage[data-cast="' + left + ',' + right + '"]')
      if (change) await page.click('#' + change)
      let bytes, last
      for (let i = 0; i < 144; i++) {
        // Read the stage after the same input event as a manual scrub.
        const { poses, png } = await page.evaluate(
          ({ tick, last }) => {
            const stage = document.querySelector('#stage')
            const slider = document.querySelector('#clock')
            slider.value = tick
            slider.dispatchEvent(new Event('input'))
            const poses = stage.dataset.poses
            return { poses, png: poses === last ? null : stage.toDataURL().split(',')[1] }
          },
          { tick: Math.round((i * 100) / 30), last },
        )
        if (png) bytes = Buffer.from(png, 'base64')
        if (left === 'VII' && i === 42) {
          assert.equal(poses, '48,0')
          const still = await page.locator('#stage').evaluate((c) => c.toDataURL('image/jpeg', 0.95))
          await writeFile(poster, Buffer.from(still.split(',')[1], 'base64'))
        }
        last = poses
        if (!encoder.stdin.write(bytes)) await once(encoder.stdin, 'drain')
      }
      console.log(left, right, 144, 'frames')
    }
  } finally {
    encoder.stdin.end()
  }
  assert.equal((await finished)[0], 0)
  await copyFile(movie, new URL('reply.mp4', directory))
  await copyFile(poster, new URL('reply.jpg', directory))
} finally {
  await browser.close()
  await rm(temp, { recursive: true, force: true })
}
