// The target plane stays centred in parallel off-axis views. Move the
// camera 8 mm a step across a 64 mm baseline. Hold the detail change
// at half share to separate camera-dependent changes from the fade clock.
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function measureMotion(page, record, out) {
  const { tests, ipd, threshold } = record.setup
  const steps = 8, jump = 24
  record.setup.pan = { steps, jump, stepM: ipd / steps, fraction: 0.5, parallel: true }
  for (const { pixels, levels: [from, to] } of tests) {
    const stats = await page.evaluate(async ({ pixels, from, to, steps, threshold, jump }) => {
      const maxDelta = (a, b, i) => Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]))
      const compare = (a, b) => {
        let stable = 0, changed = 0
        for (let i = 0; i < a.mask.length; i++) {
          if (!a.mask[i] || !b.mask[i]) continue
          const j = 4 * i
          if (maxDelta(a.source, b.source, j) > threshold || maxDelta(a.dest, b.dest, j) > threshold) continue
          stable++
          if (maxDelta(a.mix, b.mix, j) > jump) changed++
        }
        if (!stable) throw Error('No shared pixels')
        return { stable, changed }
      }
      const frames = []
      let first, prev
      for (let step = 0; step <= steps; step++) {
        const eye = 2 * step / steps - 1
        const images = window.packSequence = []
        const render = (level, start) => window.packFrame({ pixels, eye, level, pack: true, register: true, start })
        await render('hidden')
        await render(from)
        await render(to)
        const half = await render(to, from)
        if (half.fading !== 1 || half.progress !== 0.5) throw Error('The midpoint was not held')
        const [blank, source, dest, mix] = images
        const mask = new Uint8Array(blank.length / 4)
        let common = 0, missing = 0
        for (let i = 0; i < blank.length; i += 4) {
          if (maxDelta(source, blank, i) <= threshold || maxDelta(dest, blank, i) <= threshold) continue
          common++
          mask[i / 4] = 1
          if (maxDelta(mix, blank, i) <= threshold) missing++
        }
        const image = { source, dest, mix, mask }
        if (!first) first = image
        frames.push({ step, eye, common, missing, ...half, adjacent: prev && compare(prev, image) })
        prev = image
      }
      window.packSequence = null
      return { frames, outerPair: compare(first, prev) }
    }, { pixels, from, to, steps, threshold, jump })
    const total = stats.frames.slice(1).reduce((s, f) => ({
      changed: s.changed + f.adjacent.changed, stable: s.stable + f.adjacent.stable,
    }), { changed: 0, stable: 0 })
    record.frames.push({ pixels, from, to, adjacentPairs: total, ...stats })
    console.log(from, to, '8 mm', total, '64 mm', stats.outerPair)
    await writeFile(join(out, 'motion.json'), JSON.stringify(record, null, 2) + '\n')
  }
}
