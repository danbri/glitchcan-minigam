// Headless A/B of the crowds (docs/characters-20261215.md, section 10): each scene in a build of the commit
// before the change (--before <built app>) and in this one, interleaved, and (--plan counts) this build at
// ?crowd=500, 1000, 2000, 5000. For each: the CPU of the people a frame (ms, performance.now in the page:
// titanCity.stats().crowd.cpu_ms or streetCrowd.stats().cpu_ms; the build before has no such number), the whole
// world step (all world.animate systems), the draws and triangles of the frame and the GPU scene pass
// (?gputime=split; SwiftShader, so relative only), and a capture.
// vite build into a scratch folder (never app/), Chromium headless shell with WebGPU on Dawn's SwiftShader,
// requests answered from the build and the local londat and Moglob clones (as scripts/beauty-browser.mjs).
//   node scripts/crowds-browser.mjs [--dist <built app>] [--before <built app>] [--plan ab|counts] [--out <dir>]
//        [--only titan-market,patrol] [--counts 500,1000] [--wait <s>] [--frames <n>] [--viewport 960x600]
// SOFTWARE RENDERER on a shared, loaded machine: relative numbers only. The frames are seconds apart, so the
// page's CPU numbers include a cold JIT; scripts/characters-cpu.mjs is the steady cost.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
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
let dist = arg('dist')
if (!dist) {
  dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-crowds-'))
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], { cwd: ROOT, stdio: 'inherit' })
}
const out = arg('out')
const WAIT = Number(arg('wait')) || 25
const FRAMES = Number(arg('frames')) || 6
const ONLY = arg('only')?.split(',') ?? null
const BEFORE = arg('before')
const PLAN = arg('plan') || 'ab'
const COUNTS = (arg('counts') || '500,1000,2000,5000').split(',').map(Number)
const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
const londat = process.env.LONDAT_DIR || '/home/user/londat'
export const SCENES = [
  { name: 'titan-market', hash: '#titancity?place=market_1', shot: 'titan-market' },
  { name: 'titan-aerial', hash: '#titancity?view=aerial', shot: 'titan-aerial' },
  { name: 'patrol', hash: '#patrol', shot: 'patrol' },
  { name: 'moglob-street', hash: '#moglob?view=street', shot: 'moglob-street' },
  { name: 'moglob-aerial', hash: '#moglob?view=aerial', shot: 'moglob-aerial' },
]
// the runs: [scene, mode, dist, extra query]
const runs = []
for (const scene of SCENES) {
  if (ONLY && !ONLY.includes(scene.name)) continue
  if (PLAN === 'ab') {
    if (BEFORE) runs.push([scene, 'before', BEFORE, ''])
    runs.push([scene, 'after', dist, ''])
  } else for (const n of COUNTS) runs.push([scene, 'crowd' + n, dist, 'crowd=' + n])
}
const browser = await chromium.launch({
  executablePath: findChromium(),
  args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan'],
})
const [VW, VH] = (arg('viewport') || '960x600').split('x').map(Number)
const report = []
for (const [scene, mode, root, extra] of runs) {
  {
    const context = await browser.newContext({ viewport: { width: VW, height: VH } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e.message)))
    await page.route('**/*', (r) => {
      const u = new URL(r.request().url())
      const p = decodeURIComponent(u.pathname)
      let file = null
      if ((u.hostname === 'danbri.github.io' || u.hostname === 'goose.test') && p.startsWith('/londat/')) file = path.join(londat, p.slice('/londat/'.length))
      else if (u.hostname === 'goose.test') file = path.join(root, p === '/' ? 'index.html' : p)
      else if (u.hostname === 'moglob.github.io') file = path.join(moglob, p)
      if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: '' })
      return r.fulfill({ path: file })
    })
    const sep = scene.hash.includes('?') ? '&' : '?'
    const url = 'https://goose.test/?offscreen&gputime=split' + scene.hash + (extra ? sep + extra : '')
    const row = { scene: scene.name, mode, url: url.replace('https://goose.test/', '') }
    try {
      await page.goto(url)
      await page.waitForFunction(() => window.ready && window.lucidGoose?.tools, null, { timeout: 300000, polling: 500 })
      await page.evaluate(() => {
        const style = document.createElement('style')
        style.textContent = '#lite-prompt { display: none !important }'
        document.head.append(style)
        // the whole world step's CPU and the people's CPU after each step
        const w = window.lucidGoose.world
        const rec = (window.__crowdRec = { step: [], people: [] })
        const step = w.step.bind(w)
        w.step = (dt) => {
          const a = performance.now()
          step(dt)
          rec.step.push(performance.now() - a)
          const tc = w.titanCity?.stats?.()
          const v = tc?.crowd ? tc.crowd.cpu_ms : w.streetCrowd ? w.streetCrowd.stats().cpu_ms : null
          if (v != null) rec.people.push(v)
        }
      })
      await page.waitForTimeout(WAIT * 1000)
      const res = await page.evaluate(async (n) => {
        const c = window.player.stage.timing.channel('page')
        for (const k of ['submit', 'scene', 'draws', 'triangles']) c[k].reset()
        const rec = window.__crowdRec
        rec.step.length = rec.people.length = 0
        const end = performance.now() + 180000
        while (performance.now() < end && (c.submit.summary()?.n ?? 0) < n) {
          window.player.stillFrame = null
          await new Promise((f) => setTimeout(f, 200))
        }
        const med = (a) => {
          const s = [...a].sort((x, y) => x - y)
          return s.length ? Math.round(s[s.length >> 1] * 100) / 100 : null
        }
        const w = window.lucidGoose.world
        const sum = (k) => c[k].summary()
        return {
          frames: sum('submit')?.n ?? 0,
          people_ms: med(rec.people),
          step_ms: med(rec.step),
          steps: rec.step.length,
          draws: sum('draws')?.median ?? null,
          triangles: sum('triangles')?.median ?? null,
          scene_gpu_ms: sum('scene')?.median != null ? Math.round(sum('scene').median) : null,
          crowd: w.titanCity?.stats?.().crowd ?? w.streetCrowd?.stats?.() ?? null,
          walkers: w.titanCity?.stats?.().walking ?? null,
          characters: (await window.lucidGoose.tools.call('list_characters', {})).characters.length,
          fields_gpu_ms: sum('fields')?.median != null ? Math.round(sum('fields').median) : null,
          // the people's steady CPU with warm code in this page (300 steps at the eye; the frames above run cold)
          warm: w.characterSystem?.bench?.(300) ?? null,
        }
      }, FRAMES)
      Object.assign(row, res)
      if (out && scene.shot) {
        const name = PLAN === 'ab' ? 'crowds-default-' + scene.shot + '-' + mode : 'crowds-thousands-' + scene.shot + '-' + mode.slice(5)
        await page.screenshot({ path: path.join(out, name + '-20261215.jpg'), type: 'jpeg', quality: 72 })
      }
    } catch (e) {
      row.error = String(e.message).slice(0, 300)
    }
    row.errors = errors.slice(0, 5)
    console.error(JSON.stringify(row))
    report.push(row)
    await context.close()
  }
}
await browser.close()
console.log(JSON.stringify(report, null, 2))
