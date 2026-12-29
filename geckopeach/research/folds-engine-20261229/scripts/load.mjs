// Work of the real audio thread in headless Chromium (compact engine, man 3, homepage): part of its time, mean over the text, today against the repairs, in turn.
//   node load.mjs [runs]
import { serve, launch } from '../../../tools/lib-page.mjs'
const runs = +(process.argv[2] || 4)
const site = serve()
const browser = await launch()
const page = await browser.newPage()
await page.goto(site.url)
await page.click('#text')
const r = await page.evaluate(async (runs) => {
  const { Geckospeach } = await import('./geckospeach.js?load')
  const context = new AudioContext({ sampleRate: 48000 })
  await context.resume()
  const v = await Geckospeach.create({ context })
  const all = { 0: [], 1: [], 2: [] }
  for (let i = 0; i < runs; i++) for (const repair of [0, 1, 2]) {
    const L = []
    v.onstate = () => L.push(v.load)
    await v.play(v.score('The old harbour was quiet when we arrived, and the last ferry had already gone.', { repair }))
    const use = L.slice(5).sort((a, b) => a - b)
    all[repair].push(use[use.length >> 1])
  }
  return all
}, runs)
console.log('audio thread, part of real time (median of a text), repair 0, 1, 2:', JSON.stringify(r))
await browser.close()
process.exit()
