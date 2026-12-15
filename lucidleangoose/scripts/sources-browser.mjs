// Captures for docs/sources-and-credits-20261214.md: #moglob street and aerial,
// #london and #titancity on a phone (390 x 844) and a desktop (1280 x 800),
// and the text that is drawn over the 3D view in each (visible DOM text that
// overlaps the canvas, outside an open dialog). Optionally the Sources panel open.
// vite build into a scratch folder (never app/), Chromium headless shell with
// WebGPU on Dawn's SwiftShader, ?offscreen, requests answered from the build
// and the local londat and Moglob clones (as scripts/night-browser.mjs).
//   node scripts/sources-browser.mjs --dist <built app> --out <dir> --tag before|after [--wait <s>] [--panel]
// Env: CHROMIUM, MOGLOB_DIR (default /home/user/moglob), LONDAT_DIR (default /home/user/londat).
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const arg = (n) => {
  const i = process.argv.indexOf('--' + n)
  return i > 0 ? process.argv[i + 1] : null
}
function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM
  const base = '/opt/pw-browsers'
  for (const d of fs.readdirSync(base).sort().reverse()) {
    const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell')
    if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f
  }
}
const dist = arg('dist')
const out = arg('out')
const TAG = arg('tag') || 'after'
const WAIT = Number(arg('wait')) || 25
const PANEL = process.argv.includes('--panel')
const only = arg('only')
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
const SITE = { lon: -0.0195, lat: 51.5049 }
const CASES = [
  { name: 'moglob-street', hash: '#moglob' },
  { name: 'moglob-aerial', hash: '#moglob?view=aerial', goto: { ...SITE, range_m: 1800, pitch_deg: 35, heading_deg: 250 } },
  { name: 'london', hash: '#london' },
  { name: 'titancity', hash: '#titancity' },
].filter((c) => !only || only.split(',').includes(c.name))
const SIZES = [
  { name: 'phone', width: 390, height: 844, mobile: true },
  { name: 'desktop', width: 1280, height: 800, mobile: false },
]

const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const report = { tag: TAG, cases: [] }
try {
  for (const size of SIZES)
    for (const c of CASES) {
      const context = await browser.newContext({
        viewport: { width: size.width, height: size.height },
        isMobile: size.mobile,
        hasTouch: size.mobile,
        deviceScaleFactor: 1,
      })
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)))
      await page.route('**/*', (r) => {
        const u = new URL(r.request().url())
        const p = decodeURIComponent(u.pathname)
        let file = null
        if ((u.hostname === 'danbri.github.io' || u.hostname === 'goose.test') && p.startsWith('/londat/')) file = path.join(londat, p.slice('/londat/'.length))
        else if (u.hostname === 'goose.test') file = path.join(dist, p === '/' ? 'index.html' : p)
        else if (u.hostname === 'moglob.github.io') file = path.join(moglob, p)
        if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' })
        return r.fulfill({ path: file })
      })
      await page.goto('https://goose.test/?offscreen' + c.hash)
      try {
        await page.waitForFunction(() => window.ready, null, { timeout: 240000, polling: 500 })
      } catch {
        errors.push('not ready')
      }
      if (c.goto) {
        await page.evaluate((a) => window.lucidGoose?.tools?.call('go_to', { ...a, animate: false }), c.goto).catch((e) => errors.push(String(e)))
      }
      await page.waitForTimeout(WAIT * 1000)
      const overlay = await page.evaluate(() => {
        const canvas = document.querySelector('#viewport').getBoundingClientRect()
        const out = []
        const seen = new Set()
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        while (walker.nextNode()) {
          const t = walker.currentNode
          const text = t.textContent.trim()
          if (!text) continue
          const el = t.parentElement
          if (el.closest('dialog:not([open]),[hidden],script,style,template')) continue
          const cs = getComputedStyle(el)
          if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue
          const r = el.getBoundingClientRect()
          if (!r.width || !r.height) continue
          if (r.right < canvas.left || r.left > canvas.right || r.bottom < canvas.top || r.top > canvas.bottom) continue
          let a = el
          while (a && getComputedStyle(a).opacity !== '0' && a !== document.body) a = a.parentElement
          if (a && a !== document.body) continue
          const owner = el.closest('[id],[class]')
          const key = owner ? (owner.id ? '#' + owner.id : '.' + [...owner.classList].join('.')) : el.tagName
          if (seen.has(key + text)) continue
          seen.add(key + text)
          out.push({ where: key, text: text.slice(0, 300), px: cs.fontSize })
        }
        return out
      })
      const shot = 'sources-' + TAG + '-' + c.name + '-' + size.name + '-20261214.jpg'
      if (out) await page.screenshot({ path: path.join(out, shot), type: 'jpeg', quality: 62 })
      let panel = null
      if (PANEL) {
        const has = await page.$('#sources-info')
        if (has) {
          await page.click('#sources-info')
          await page.waitForTimeout(400)
          panel = await page.evaluate(() => {
            const d = document.querySelector('#sources-panel')
            return { open: d.open, role: d.getAttribute('role') ?? 'dialog', items: d.querySelectorAll('li.source').length, focus: document.activeElement?.id || document.activeElement?.tagName }
          })
          const pshot = 'sources-' + TAG + '-' + c.name + '-' + size.name + '-panel-20261214.jpg'
          if (out) await page.screenshot({ path: path.join(out, pshot), type: 'jpeg', quality: 62 })
          await page.keyboard.press('Escape')
          await page.waitForTimeout(200)
          panel.closed = await page.evaluate(() => !document.querySelector('#sources-panel').open)
          panel.focus_after = await page.evaluate(() => document.activeElement?.id)
          panel.image = pshot
        }
      }
      const sources = await page.evaluate(() => window.lucidGoose?.tools?.call('list_sources', {}).catch((e) => String(e))).catch(() => null)
      report.cases.push({ case: c.name, size: size.name, image: shot, overlay, panel, sources: sources?.sources?.map((s) => s.id) ?? sources, errors: errors.slice(0, 5) })
      console.error(size.name, c.name, overlay.length, 'texts', errors.length, 'errors')
      await context.close()
    }
} finally {
  await browser.close()
}
const text = JSON.stringify(report, null, 1)
if (out) fs.writeFileSync(path.join(out, 'sources-' + TAG + '-browser.json'), text)
console.log(text)
