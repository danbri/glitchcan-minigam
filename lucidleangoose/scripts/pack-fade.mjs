// Run with scripts/metal-study.mjs <directory> --distance --fade.
// Replay both directions in each eye. Hold pose, camera, light and clock
// still so every change belongs to the level switch.
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function measureFade(page, record, out) {
  // A 7 × 4 sheet of full-resolution crops, one for each sampled eye.
  const film = process.argv.includes('--film') ? { width: 96, height: 152, columns: 7, rows: 4 } : null
  const hz = 72
  record.setup.hz = hz
  for (const { pixels, levels } of record.setup.tests) for (const eye of [-1, 1]) {
    for (const [from, to] of [levels, [...levels].reverse()]) {
      if (film && !(from === 'mid' && to === 'near')) continue
      const name = Math.round(pixels) + '-' + (eye < 0 ? 'left' : 'right') + '-' + from + '-' + to
      const frames = await page.evaluate(async ({ pixels, eye, from, to, hz, threshold, film, size }) => {
        const images = window.packSequence = []
        const render = (level, dt) => window.packFrame({ pixels, eye, level, pack: true, dt })
        await render('hidden')
        const results = [await render(from)]
        // The first call requests the switch. fa stays at zero for that presentation.
        do {
          results.push(await render(to, 1 / hz))
          if (results.length > hz) throw Error('Fade did not end within one second')
        } while (results.at(-1).fading)
        const [blank, start, first, second] = images, end = images.at(-1)
        if (results[1].progress !== 0 || !second) throw Error('Missing first fade frame')
        const differs = (a, b, i) => Math.abs(a[i] - b[i]) > threshold ||
          Math.abs(a[i + 1] - b[i + 1]) > threshold || Math.abs(a[i + 2] - b[i + 2]) > threshold
        const trace = results.map((r, j) => {
          const now = images[j + 1]
          let changed = 0, fromStart = 0, fromEnd = 0, missing = 0, common = 0
          for (let i = 0; i < now.length; i += 4) {
            if (j && differs(now, images[j], i)) changed++
            if (differs(now, start, i)) fromStart++
            if (differs(now, end, i)) fromEnd++
            if (!differs(start, blank, i) || !differs(end, blank, i)) continue
            common++
            if (!differs(now, blank, i)) missing++
          }
          return { frame: j - 1, ...r, changed, fromStart, fromEnd, common, missing }
        })
        let reverted = 0
        for (let i = 0; i < first.length; i += 4)
          if (differs(first, start, i) && !differs(second, start, i)) reverted++
        let sheet = null
        if (film) {
          const { width, height, columns, rows } = film
          if (trace.length !== rows * columns) throw Error('Unexpected frame count')
          const tile = document.createElement('canvas')
          tile.width = width * columns
          tile.height = height * rows
          const ctx = tile.getContext('2d')
          for (let j = 0; j < trace.length; j++) {
            const pixels = images[j + 1]
            const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', pixels))
            trace[j].rgba = Array.from(digest, v => v.toString(16).padStart(2, '0')).join('')
            const x = (size[0] - width) / 2, y = (size[1] - height) / 2
            ctx.putImageData(new ImageData(pixels, ...size),
              j % columns * width - x, Math.floor(j / columns) * height - y, x, y, width, height)
          }
          sheet = tile.toDataURL()
        }
        window.packSequence = null
        return { reverted, trace, sheet }
      }, { pixels, eye, from, to, hz, threshold: record.setup.threshold, film, size: record.shot.sizePx })
      if (film) {
        await writeFile(join(out, name + '.png'), Buffer.from(frames.sheet.split(',')[1], 'base64'))
        record.setup.film = film
      }
      delete frames.sheet
      record.frames.push({ name, pixels, eye, from, to, ...frames })
      console.log(name, 'start', frames.trace[1].changed, 'reverted', frames.reverted,
        'peak missing', Math.max(...frames.trace.map(f => f.missing)), 'of', frames.trace[0].common)
      await writeFile(join(out, 'fade.json'), JSON.stringify(record, null, 2) + '\n')
      if (process.argv.includes('--check')) checkStart(record.frames.at(-1))
    }
  }
}

// The control has the old level settled. A fixed actor must keep it
// unchanged until the incoming share is positive.
export function checkStart({ name, trace }) {
  const [control, start, next] = trace
  if (control.fading || !start.fading || start.progress !== 0 || !(next.progress > 0) ||
      trace.at(-1).fading || trace.at(-1).progress !== 1) throw Error(name + ' missing fade')
  if (start.changed || !start.common || start.draws !== control.draws || start.triangles !== control.triangles ||
      (control.rgba && start.rgba !== control.rgba)) throw Error(name + ' changed at zero share')
}
