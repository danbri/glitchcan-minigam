// One sheet of the layers of Ana: node scripts/layers-sheet.mjs <folder of pictures> <board.png> <out.jpg>
// The pictures are made in the app, one for each part node (<layer id>.png, near/<layer id>.png for small parts, joined.png). Skill: node-compositing.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { LAYERS } from '../src/engine/person-layers.js'

const [dir, board, out] = process.argv.slice(2), url = (p) => 'data:image/png;base64,' + readFileSync(p).toString('base64')
const ORDER = ['hair', 'facehair', 'eyes', 'mouth', 'skin', 'jewellery', 'shirt', 'belt', 'trousers', 'shoes', 'underwear', 'muscles', 'sinew', 'joints', 'bones']
const NOTE = { skin: 'head, forearms, feet; the skin node always brings the underwear', jewellery: 'watch only', shoes: 'closed shoes made from the old sandals and feet', shirt: 'cut along its hem; numbers of parts.js', trousers: 'numbers of parts.js, with turned-up hems', belt: 'its own piece, 4.5 mm outside the shirt', sinew: 'part of the tendons', fat: 'data exists, not shown yet' }
const INSIDE = ['underwear', 'muscles', 'sinew', 'joints', 'bones']
const label = (id) => LAYERS.find((l) => l.id === id).label
const near = (id) => { const p = join(dir, 'near', id + '.png'); return existsSync(p) ? `<i class="near" style="background-image:url(${url(p)})"></i>` : '' }
const has = (id, title = label(id), note = NOTE[id] ?? '') => `<figure><div style="background-image:url(${url(join(dir, id + '.png'))})">${near(id)}</div><figcaption><b>${title}${INSIDE.includes(id) ? ' *' : ''}</b>${note}</figcaption></figure>`
const none = LAYERS.map((l) => l.id).filter((id) => !ORDER.includes(id))
const html = `<style>body{margin:0;width:2600px;background:#0d1520;color:#e6eef2;font:20px Inter,sans-serif}main{display:grid;grid-template-columns:1520px 1fr;gap:24px;padding:28px}h1{font-size:34px;margin:0 0 6px}p{margin:0 0 16px;color:#a9bac4;line-height:1.4}
.g{display:grid;grid-template-columns:repeat(6,1fr);gap:12px}figure{margin:0;background:#152230;border-radius:8px;overflow:hidden}figure div{height:470px;background-size:cover;background-position:50% 45%;position:relative}.near{position:absolute;right:8px;bottom:8px;width:180px;height:180px;background-size:200%;background-position:78% 0;border:2px solid #f1d486;border-radius:6px}
figcaption{padding:8px 10px 10px;font-size:15px;color:#a9bac4;min-height:58px}figcaption b{display:block;font-size:19px;color:#f1d486}.n{display:grid;grid-template-columns:repeat(9,1fr);gap:10px;margin-top:14px}.n span{border:1.5px dashed #46586a;border-radius:8px;padding:16px 8px;min-height:44px;font-size:16px;text-align:center}.n i{display:block;color:#7d909c;font-size:14px}
aside img{width:100%;border-radius:8px}aside .last{display:flex;gap:12px;background:none}aside .last div{height:1080px;width:502px;border-radius:8px;background-size:cover}aside .last img{width:500px;height:500px}aside h2{font-size:24px;margin:22px 0 8px}</style>
<main><section><h1>Ana: one picture for each layer node</h1><p>Same body, same camera. In each picture the compositor clears all other part nodes. Yellow frames: closer camera, same node.</p>
<div class="g">${ORDER.map((id) => has(id)).join('')}</div><div class="n">${none.map((id) => `<span>${label(id)}<i>${id === 'fat' ? NOTE.fat : 'no data'}</i></span>`).join('')}</div>
<p style="margin-top:18px;font-size:16px">* Not in the public app. Bones, discs, tendons and muscles here: BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japan, changed (fitted to Ana). They are being made again from CC BY 4.0 data. Ana is not a real person. Rendered in Chromium with WebGPU in software.</p></section>
<aside><h2 style="margin-top:0">All nodes joined</h2><figure class="last"><div style="background-image:url(${url(join(dir, 'joined.png'))})"></div>${existsSync(join(dir, 'near', 'joined.png')) ? `<img src="${url(join(dir, 'near', 'joined.png'))}">` : ''}</figure><h2>The node board of the app (top of the list of parts)</h2><img src="${url(board)}"></aside></main>`
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 2600, height: 1000 } })
await page.setContent(html); await page.waitForTimeout(500); await page.screenshot({ path: out, type: 'jpeg', quality: 86, fullPage: true }); await browser.close()
