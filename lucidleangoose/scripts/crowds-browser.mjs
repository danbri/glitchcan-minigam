// Headless A/B of the crowds (docs/characters-20261215.md, section 10): each scene in a build of the commit
// before the change (--before <built app>) and in this one, interleaved, and (--plan counts) this build (and the
// build before, interleaved, with --before) at ?crowd=500, 1000, 2000, 5000. For each: the CPU of the people a frame (ms, performance.now in the page:
// titanCity.stats().crowd.cpu_ms or streetCrowd.stats().cpu_ms; the build before has no such number), the whole
// world step (all world.animate systems), the draws and triangles of the frame and the GPU scene pass
// (?gputime=split; SwiftShader, so relative only), and a capture.
// vite build into a scratch folder (never app/), Chromium headless shell with WebGPU on Dawn's SwiftShader,
// requests answered from the build and the local londat and Moglob clones (as scripts/beauty-browser.mjs).
//   node scripts/crowds-browser.mjs [--dist <built app>] [--before <built app>] [--plan ab|counts] [--out <dir>]
//        [--only titan-market,patrol] [--counts 500,1000] [--wait <s>] [--frames <n>] [--viewport 960x600]
//        [--tier quest|phone] (?tier= on every run) [--closeup 1] (also a capture 2.4 m from the nearest person) [--prefix crowds-sdf] (capture names)
// Titan market scenes also send the eye to Ferry Street (go_to street_1, a 4 s glide) after the measure and record the longest world step
// in the next 30 s (the district rebuilt round the eye: at once before, over frames after) and build_spread.
// --viewport 390x844 for phone-size captures (the shot names get -phone).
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
// the captures' names start with this (crowds-sdf for the SDF people of section 11)
const PREFIX = arg('prefix') || 'crowds'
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
  } else
    for (const n of COUNTS) {
      // with --before, each count in the build before and then this one (interleaved)
      if (BEFORE) runs.push([scene, 'before' + n, BEFORE, 'crowd=' + n])
      runs.push([scene, 'crowd' + n, dist, 'crowd=' + n])
    }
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
    const query = [extra, arg('tier') ? 'tier=' + arg('tier') : ''].filter(Boolean).join('&')
    const url = 'https://goose.test/?offscreen&gputime=split' + scene.hash + (query ? sep + query : '')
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
        for (const k of ['submit', 'scene', 'fields', 'after', 'draws', 'triangles']) c[k].reset()
        const rec = window.__crowdRec
        rec.step.length = rec.people.length = 0
        const end = performance.now() + Math.max(180000, n * 12000)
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
          fields_gpu_ms: sum('fields')?.median != null ? Math.round(sum('fields').median * 10) / 10 : null,
          after_gpu_ms: sum('after')?.median != null ? Math.round(sum('after').median * 10) / 10 : null,
          // the people's steady CPU with warm code in this page (300 steps at the eye; the frames above run cold)
          warm: w.characterSystem?.bench?.(300) ?? null,
        }
      }, FRAMES)
      Object.assign(row, res)
      if (out && scene.shot) {
        const name = (PLAN === 'ab' ? PREFIX + '-default-' + scene.shot + '-' + mode : PREFIX + '-thousands-' + scene.shot + '-' + mode.replace(/^crowd/, '')) + (VW < 600 ? '-phone' : '')
        await page.screenshot({ path: path.join(out, name + '-20261215.jpg'), type: 'jpeg', quality: 72 })
      }
      if (out && scene.shot && arg('closeup') != null) {
        // a close view of the nearest person out of doors: the eye 2.4 m off their head, a little above
        const ok = await page.evaluate(async () => {
          const w = window.lucidGoose.world
          const c = w.characterSystem?.characters?.(1)?.[0]
          if (!c) return false
          const cam = window.player.camera,
            tg = window.player.controls?.target
          const s = 0.1 // world units a metre
          window.__closeup = setInterval(() => {
            const at = w.characterSystem.head(c.id)
            if (!at) return
            cam.position.set(at[0] + 1.7 * s, at[1] + 0.35 * s, at[2] + 1.7 * s)
            if (tg) tg.set(at[0], at[1] - 0.5 * s, at[2])
            cam.lookAt(at[0], at[1] - 0.5 * s, at[2])
          }, 30)
          // two frames drawn after the move (SwiftShader takes seconds a frame)
          const ch = window.player.stage.timing.channel('page')
          const n0 = ch.submit.summary()?.n ?? 0
          const end = performance.now() + 90000
          while (performance.now() < end && (ch.submit.summary()?.n ?? 0) < n0 + 3) {
            window.player.stillFrame = null
            await new Promise((f) => setTimeout(f, 150))
          }
          return true
        })
        if (ok) {
          const name = (PLAN === 'ab' ? PREFIX + '-closeup-' + scene.shot + '-' + mode : PREFIX + '-closeup-' + scene.shot + '-' + mode.replace(/^crowd/, '')) + (VW < 600 ? '-phone' : '')
          await page.screenshot({ path: path.join(out, name + '-20261215.jpg'), type: 'jpeg', quality: 80 })
          row.closeup = await page.evaluate(() => {
            clearInterval(window.__closeup)
            const w = window.lucidGoose.world
            return w.titanCity?.stats?.().crowd?.drawn ?? w.streetCrowd?.stats?.().drawn ?? null
          })
        }
      }
      if (scene.name.startsWith('titan-market')) {
        // the eye walks on 1.6 blocks (a new district round it): the longest world step in the next 30 s
        row.rebuild = await page.evaluate(async () => {
          const w = window.lucidGoose.world
          const rec = window.__crowdRec
          rec.step.length = 0
          // another street (Ferry Street, go_to): a new district round the eye
          const tools = window.lucidGoose.tools
          const list = [{ id: 'street_1' }]
          const before = w.titanCity?.stats?.().crowd?.district
          await tools.call('go_to', { place: 'street_1' })
          const end = performance.now() + 30000
          while (performance.now() < end) {
            window.player.stillFrame = null
            await new Promise((f) => setTimeout(f, 100))
          }
          const c = w.titanCity?.stats?.().crowd
          return { to: list[0]?.id ?? null, from_district: before, district: c?.district ?? null, steps: rec.step.length, worst_step_ms: Math.round(Math.max(0, ...rec.step)), builds: c?.builds ?? null, build_ms: c?.build_ms ?? null, build_spread: c?.build_spread ?? null }
        })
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
