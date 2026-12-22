const { chromium } = require('playwright'), { writeFileSync, readFileSync } = require('fs')
;(async () => {
  const S = JSON.parse(readFileSync('/home/user/glitchcan-minigam/geckopeach/research/freshset-20261221/sentences.json', 'utf8'))
  const T = (Array.isArray(S) ? S : S.sentences || Object.values(S)[0]).map((x) => x.text || x).slice(0, 40)
  const b = await chromium.launch(), p = await b.newPage(); await p.goto('about:blank')
  for (const [lab, dir, vs] of [['NOW', '/home/user/glitchcan-minigam', ['man', 'woman', 'boy', 'girl']], ['NEXT', '/home/user/wt-voices-land', ['woman', 'boy', 'girl']]]) {
    const { renderText } = await import(dir + '/geckopeach/tools/render.mjs')
    for (const v of vs) {
      let sent = 0, samp = 0, tot = 0, mx = 0, lf = []
      for (const t of T) {
        const a = Float32Array.from(renderText(t, v, 48000).audio)
        const r = await p.evaluate(async (s) => {
          const u = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), a = new Float32Array(u.buffer)
          const c = new OfflineAudioContext(1, a.length + 4800, 48000), B = c.createBuffer(1, a.length, 48000); B.copyToChannel(a, 0)
          const n = c.createBufferSource(); n.buffer = B; const g = c.createGain(); g.gain.value = 1.2; const l = c.createDynamicsCompressor()
          l.threshold.value = -3; l.knee.value = 0; l.ratio.value = 20; l.attack.value = 0.002; l.release.value = 0.1
          n.connect(g).connect(l).connect(c.destination); n.start(); const o = (await c.startRendering()).getChannelData(0)
          let m = 0, k = 0; for (const x of o) { const y = Math.abs(x); if (y > m) m = y; if (y > 1) k++ } return [m, k, l.reduction]
        }, Buffer.from(a.buffer).toString('base64'))
        mx = Math.max(mx, r[0]); samp += r[1]; if (r[1]) sent++; tot += a.length
      }
      console.log(lab.padEnd(5), v.padEnd(6), 'max output', mx.toFixed(2), '| sentences with a clipped sample', sent, 'of', T.length, '| clipped samples', samp, '=', (1000 * samp / 48000).toFixed(2), 'ms of', (tot / 48000).toFixed(0), 's')
    }
  }
  await b.close()
})()
