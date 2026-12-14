// Rasterise the reference sheet (crumble-reference-v1.svg) into silhouette
// masks on the metric grid of masklib.mjs, one mask per figure part, so a
// sculpt can be scored against it (sil.mjs). Sheet scale: 9 SVG units per
// metre, ground at y=560; figure centres x=230 (front), 560 (side, facing
// right = +Z), 880 (back). Run from lucidleangoose/:
//   node docs/crumble/sculpt/ref-masks.mjs   -> docs/crumble/sculpt/masks/
import { chromium } from 'playwright'
import { readFileSync, writeFileSync } from 'node:fs'
import { W, H, U0, V0, RES, pack, unpack, writePng } from './masklib.mjs'
const DIR = 'docs/crumble/sculpt/'
const svg = readFileSync(DIR + 'crumble-reference-v1.svg', 'utf8')
// Element indices (document order of path/ellipse) per part, from the SVG.
const PARTS = {
  front: { cx: 230, legs: [0, 1], body: [2, 3, 4, 5, 6, 7, 8, 9, 10], armL: [11, 12, 13, 14], armR: [15, 16, 17, 18], head: [19, 20, 21, 22, 23, 24, 25] },
  side: { cx: 560, legs: [26], body: [27, 28, 29], head: [30, 31, 32, 33], arm: [34, 35] },
  back: { cx: 880, legs: [36, 37], body: [38, 39, 40, 41, 42, 43], armL: [44, 45, 46, 47], armR: [48, 49, 50, 51], head: [52, 53, 54, 55] },
}
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell' })
const p = await b.newPage({ viewport: { width: W, height: H } })
const out = {}
for (const [view, parts] of Object.entries(PARTS)) {
  out[view] = {}
  for (const [part, ids] of Object.entries(parts)) {
    if (part === 'cx') continue
    const vb = [parts.cx + 9 * U0, 560 - 9 * (V0 + H * RES), 9 * W * RES, 9 * H * RES]
    const m = await p.evaluate(({ svg, ids, vb, W, H }) => {
      document.body.innerHTML = svg
      const s = document.querySelector('svg')
      s.setAttribute('viewBox', vb.join(' ')); s.setAttribute('width', W); s.setAttribute('height', H)
      s.querySelectorAll('line,text,rect').forEach((e) => e.remove())
      ;[...s.querySelectorAll('path,ellipse')].forEach((e, i) => { if (!ids.includes(i)) e.remove(); else { e.setAttribute('fill', '#000'); e.setAttribute('stroke', '#000'); e.removeAttribute('opacity') } })
      const c = document.createElement('canvas'); c.width = W; c.height = H
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H)
      return new Promise((res) => { const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, W, H).data; const m = []; for (let i = 0; i < W * H; i++) m.push(d[4 * i] < 128 ? 1 : 0); res(m) }; im.src = 'data:image/svg+xml;base64,' + btoa(new XMLSerializer().serializeToString(s)) })
    }, { svg, ids, vb, W, H })
    out[view][part] = pack(Uint8Array.from(m))
  }
  const all = new Uint8Array(W * H)
  for (const k of Object.keys(out[view])) unpack(out[view][k]).forEach((x, i) => { if (x) all[i] = 1 })
  const rgb = new Uint8Array(W * H * 3); all.forEach((x, i) => rgb.set(x ? [40, 40, 40] : [255, 255, 255], 3 * i))
  writePng(`${DIR}masks/ref-${view}.png`, W, H, rgb)
}
writeFileSync(DIR + 'masks/ref-masks.json', JSON.stringify({ grid: { W, H, U0, V0, RES }, source: 'crumble-reference-v1.svg', views: out }))
await b.close()
console.log('ok', Object.keys(out))
