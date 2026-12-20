import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'

// The film and the plate must draw the exact same measured frame.
// schedule[n] gives [clip index, frame index, camera] for output frame n.
export async function plateFilm({ name, draw, clips, schedule, width, height, proofs, poster }) {
  const dir = new URL('../docs/studies/05-figures/',import.meta.url)
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM})
  try {
    const page = await browser.newPage()
    await page.addScriptTag({content:'window.draw = '+draw.toString()})
    await page.evaluate(({ clips,schedule,width,height }) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      window.frame = n => {
        const [clip,i,view] = schedule[n]
        window.draw(canvas,clips[clip],i,view)
        return canvas.toDataURL('image/jpeg',.96).split(',')[1]
      }
    },{ clips,schedule,width,height })
    const frame = async n=>Buffer.from(await page.evaluate(n=>window.frame(n),n),'base64')
    if (process.argv.includes('--proof')) {
      for (const n of proofs) writeFileSync('/tmp/'+name+'-'+n+'.jpg',await frame(n))
    } else {
      const ff = spawn('ffmpeg',['-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate','30',
        '-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','3','-pix_fmt','yuv420p',
        '-preset','medium','-crf','17','-movflags','+faststart',fileURLToPath(new URL(name+'.mp4',dir))],
        {stdio:['pipe','inherit','inherit']})
      const exit = once(ff,'close')
      for(let n=0;n<schedule.length;n++){
        const jpeg = await frame(n)
        if(n===poster) writeFileSync(new URL(name+'.jpg',dir),jpeg)
        if(!ff.stdin.write(jpeg)) await once(ff.stdin,'drain')
      }
      ff.stdin.end()
      assert.equal((await exit)[0],0)
    }
  } finally {
    await browser.close()
  }
}
