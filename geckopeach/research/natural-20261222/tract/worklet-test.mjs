// control-voice.js in a real AudioWorklet (headless Chromium, OfflineAudioContext): is the sound the same as in Node, and how fast is it?  node worklet-test.mjs <control.json> <node 48 kHz wav>
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const { chromium } = createRequire('/home/user/glitchcan-minigam/package.json')('playwright')
const root = new URL('../../../..', import.meta.url).pathname
const srv = createServer((q, r) => { try { const p = q.url.split('?')[0]; const b = p === '/' ? '<!doctype html>' : readFileSync(root + p); r.writeHead(200, { 'content-type': p === '/' ? 'text/html' : 'text/javascript' }); r.end(b) } catch { r.writeHead(404); r.end() } }).listen(0)
const port = srv.address().port, c = JSON.parse(readFileSync(process.argv[2]))
const b = await chromium.launch({ headless: true, executablePath: process.env.CHROME || '/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome', args: ['--no-sandbox'] })
const pg = await b.newPage(); pg.on('pageerror', (e) => console.log('ERROR', e.message)); pg.on('console', (m) => console.log(m.text())); await pg.goto(`http://localhost:${port}/`)
const res = await pg.evaluate(async (c) => {
  const run = async (on) => { const x = new OfflineAudioContext(1, Math.round(c.dur * 48000), 48000); await x.audioWorklet.addModule('/geckopeach/research/natural-20261222/tract/worklet-test.js'); if (on) new AudioWorkletNode(x, 'gp-control', { numberOfInputs: 0, outputChannelCount: [1], processorOptions: { c } }).connect(x.destination)
    const t = performance.now(), y = await x.startRendering(); return [performance.now() - t, y.getChannelData(0)] }
  const T = []; let y; for (let i = 0; i < 6; i++) { const r = await run(true); T.push(r[0]); y = r[1] } return { T, y: Array.from(y) }
}, c)
const w = readFileSync(process.argv[3]), n = (w.length - 44) / 2; let e = 0, p = 0; for (let i = 0; i < Math.min(n, res.y.length); i++) { e = Math.max(e, Math.abs(w.readInt16LE(44 + 2 * i) / 32768 - res.y[i])); p = Math.max(p, Math.abs(res.y[i])) }
console.log('AudioWorklet:', res.T.map((t) => (c.dur * 1000 / t).toFixed(1) + ' x').join(' '), '| largest difference to Node', e.toExponential(1), 'peak', p.toFixed(2)); await b.close(); srv.close()
