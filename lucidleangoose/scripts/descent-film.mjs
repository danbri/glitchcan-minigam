// CHROMIUM=/usr/bin/chromium node scripts/descent-film.mjs [--proof]
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { drawDescent } from '../docs/studies/05-figures/descent-draw.js'

const dir = new URL('../docs/studies/05-figures/',import.meta.url)
// The interactive plate also has a fourth case added after the cinema cut.
const clips = JSON.parse(readFileSync(new URL('descent.json',dir)))
const data = [158,75,166].map(seed=>clips.find(c=>c.seed===seed))
assert.ok(data.every(Boolean))
const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
try {
  const page = await browser.newPage()
  await page.addScriptTag({content:drawDescent.toString()})
  await page.evaluate(clips => {
    const canvas = document.createElement('canvas')
    canvas.width = 1280
    canvas.height = 1000
    window.frame = n => {
      const clip = clips[Math.floor(n/240)]
      const i = Math.floor((n%120)*clip.hz/120)
      drawDescent(canvas,clip,i,n%240>=120)
      return canvas.toDataURL('image/jpeg',.96).split(',')[1]
    }
  },data)
  const frame = async n=>Buffer.from(await page.evaluate(n=>window.frame(n),n),'base64')
  if (process.argv.includes('--proof')) {
    for (const n of [0,56,60,175,180,238,296,417,540,660])
      writeFileSync('/tmp/descent-'+n+'.jpg',await frame(n))
  } else {
    const ff = spawn('ffmpeg',['-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate','30',
      '-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','3','-pix_fmt','yuv420p',
      '-preset','medium','-crf','17','-movflags','+faststart',fileURLToPath(new URL('descent.mp4',dir))],
      {stdio:['pipe','inherit','inherit']})
    const exit = once(ff,'close')
    for(let n=0;n<data.length*240;n++){
      const jpeg = await frame(n)
      if(n===56) writeFileSync(new URL('descent.jpg',dir),jpeg)
      if(!ff.stdin.write(jpeg)) await once(ff.stdin,'drain')
    }
    ff.stdin.end()
    assert.equal((await exit)[0],0)
  }
} finally {
  await browser.close()
}
