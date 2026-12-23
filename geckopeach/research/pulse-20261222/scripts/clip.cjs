// The page's own chain in Chromium: gain 1.2, DynamicsCompressor (-3 dB, ratio 20, 2 ms, 100 ms). Counts output samples over 1.
//   NODE_PATH=<node_modules with playwright> node clip.cjs <sentences.json> <label=repo[:settings.json:name]> ... [--voices man,woman] [--n 70] [--out rows.json]
// As research/verify-20261222/scripts/clip.cjs, with any checkout and any changed values; it also writes the raw peak and the output peak of each sentence.
// Copy of ../../hiss-20261222/scripts/clip.cjs with a random noise seed for each sentence (as the page).
const { chromium } = require('playwright'), { writeFileSync, readFileSync } = require('fs'), { pathToFileURL } = require('url')
;(async () => {
  const seedOf = () => 1 + Math.floor(Math.random() * 2 ** 31); const argv = process.argv.slice(2), opt = (n, d) => (argv.includes(n) ? argv.splice(argv.indexOf(n), 2)[1] : d)
  const voices = opt('--voices', 'man,woman,boy,girl').split(','), n = +opt('--n', 1e9), out = opt('--out')
  const T = JSON.parse(readFileSync(argv[0], 'utf8')).map((x) => x.text || x).slice(0, n)
  const { apply } = await import(pathToFileURL(__dirname + '/../../hiss-20261222/scripts/apply.mjs').href)
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), p = await b.newPage(), rows = []; await p.goto('about:blank')
  for (const a of argv.slice(1)) {
    const [lab, r] = a.split('='), [dir, sf, sn] = r.split(':')
    const g = (f) => import(pathToFileURL(dir + '/geckopeach/' + f).href), { renderText } = await g('tools/render.mjs'), { VOICES } = await g('src/voices.js')
    for (const v of voices) {
      const undo = sf ? apply(VOICES[v], JSON.parse(readFileSync(sf.replace('%', v), 'utf8'))[sn]) : () => 0
      let sent = 0, samp = 0, tot = 0, mx = 0, raw = 0
      for (const t of T) {
        const a = Float32Array.from(renderText(t, v, 48000, { seed: seedOf() }).audio); let pk = 0; for (const x of a) pk = Math.max(pk, Math.abs(x))
        const r = await p.evaluate(async (s) => {
          const u = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), a = new Float32Array(u.buffer)
          const c = new OfflineAudioContext(1, a.length + 4800, 48000), B = c.createBuffer(1, a.length, 48000); B.copyToChannel(a, 0)
          const n = c.createBufferSource(); n.buffer = B; const g = c.createGain(); g.gain.value = 1.2; const l = c.createDynamicsCompressor()
          l.threshold.value = -3; l.knee.value = 0; l.ratio.value = 20; l.attack.value = 0.002; l.release.value = 0.1
          n.connect(g).connect(l).connect(c.destination); n.start(); const o = (await c.startRendering()).getChannelData(0)
          let m = 0, k = 0; for (const x of o) { const y = Math.abs(x); if (y > m) m = y; if (y > 1) k++ } return [m, k]
        }, Buffer.from(a.buffer).toString('base64'))
        rows.push([lab, v, +pk.toFixed(3), +r[0].toFixed(3), r[1]]); raw = Math.max(raw, pk); mx = Math.max(mx, r[0]); samp += r[1]; if (r[1]) sent++; tot += a.length
      }
      undo(); console.log(lab.padEnd(6), v.padEnd(6), 'max raw peak', raw.toFixed(2), 'max output', mx.toFixed(2), '| sentences with a clipped sample', sent, 'of', T.length, '| clipped samples', samp, '=', (1000 * samp / 48000).toFixed(2), 'ms of', (tot / 48000).toFixed(0), 's')
    }
  }
  if (out) writeFileSync(out, JSON.stringify(rows)); await b.close()
})()
