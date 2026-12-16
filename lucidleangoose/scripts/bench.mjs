// Measurement harness, headless: runs the scenarios of src/bench/scenarios.json
// (steps: go_to, set_time, orbit, wait; src/bench/runner.js)
// in Chromium with software WebGPU and writes bench/<date>-<commit>.json and .md.
// SOFTWARE RENDERER: RELATIVE NUMBERS ONLY. Never a speed claim for a device.
//
//   node scripts/bench.mjs                      all scenarios, both variants
//   node scripts/bench.mjs --only london,dragon --variants plain
//   node scripts/bench.mjs --compare bench/a.json bench/b.json [--threshold 0.1]
//   node scripts/bench.mjs --table bench/a.json     rewrite its .md from the JSON
//
// Options: --dist <built app> (default: vite build into a temporary folder,
// never app/), --scale 0.5 (Rendering option), --warm <s> (warm-up override),
// --viewport 960x600, --out bench, --samples (keep per-frame values),
// --tag <text> (file name suffix), --frames <n> (minimum frames a scenario
// measures, default 30: each step holds until its share is in), --cap <s> (the
// most seconds a scenario measures, default 900; fewer frames than --frames is
// flagged TOO FEW and shows no times), --ab <switch> (interleave A = off and
// B = on of a runtime switch in one page, src/engine/ab-toggles.js; implies
// --variants plain unless given; --variants tier=quest,gputime=split: one query a variant, comma between), --block <n> (A/B frames per block). Env: CHROMIUM, MOGLOB_DIR (default
// /home/user/moglob), LONDAT_DIR (default /home/user/londat).
// Docs: docs/bench-20261214.md.
//
// The census and the gate (scripts/bench-census.mjs, budgets in src/engine/budgets.js,
// docs/performance-audit-20261215.md): device-independent counts of one fixed view a scenario
// (the "census" list of src/bench/scenarios.json), and CPU and allocation profiles per system.
//   node scripts/bench.mjs --census [--tiers quest,phone,desktop] [--only cw-street,loris]
//        [--frames 4] [--no-profile] [--scale 0.5] [--viewport 960x600] [--settle-cap <s>] [--verbose]
//   --refresh-shadow on a sunlit globe requests one explicit shadow refresh in the first counted frame.
//   --samples also keeps buffer and texture bytes for each frame of a census or gate.
//   --trace-anatomy keeps street walker and Crumble solver counts per frame for the GPU, CPU and heap samples.
//   --trace-fields counts uploaded field rows and vectors that differ from the preceding CPU write.
//   --trace-geometry <label substring> keeps merged slab writes per sample and the 16 largest across the trace.
//   Tracing starts after page setup. The largest include settling, counted frames and any polling tail.
//   --trace-instances <label substring> records per-buffer [offset, size] writes in bytes and bound mesh versions for each counted frame.
//   node scripts/bench.mjs --gate        (npm run perf:gate) the gate scenarios at the quest tier, no
//        profiles; exit 1 if a count is over its budget (and over a KNOWN_OVER ceiling)
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { censusOne, censusMarkdown } from './bench-census.mjs'
import { abTable, compareMarkdown, compareResults, markdownTable, summaryText } from '../src/bench/stats.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/bench/scenarios.json'), 'utf8'))
export const SOFTWARE_NOTE =
  'Software renderer (SwiftShader WebGPU in headless Chromium): relative numbers only. They compare commits on this machine; they say nothing about the speed on a Quest 3 or any real GPU.'

function args(argv) {
  const out = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (!a.startsWith('--')) out._.push(a)
    else if (['--samples', '--no-build', '--compare', '--table', '--census', '--gate', '--no-profile', '--verbose', '--refresh-shadow', '--trace-fields'].includes(a)) out[a.slice(2)] = true
    else out[a.slice(2)] = argv[++i]
  }
  return out
}

function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM
  const base = '/opt/pw-browsers'
  if (fs.existsSync(base))
    for (const d of fs.readdirSync(base).sort().reverse()) {
      const f = path.join(base, d, 'chrome-headless-shell-linux64/chrome-headless-shell')
      if (d.startsWith('chromium_headless_shell-') && fs.existsSync(f)) return f
    }
  return undefined
}

function git(...a) {
  try {
    return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim()
  } catch {
    return ''
  }
}

function serve(page, dist) {
  const moglob = process.env.MOGLOB_DIR || '/home/user/moglob'
  const londat = process.env.LONDAT_DIR || '/home/user/londat'
  return page.route('**/*', (route) => {
    const u = new URL(route.request().url())
    let file = null
    const p = decodeURIComponent(u.pathname)
    // /londat/ on the page's own host first: the place layers read londat same-origin (worlds/index.js
    // PROPOSALS, '/londat/docklands/model-layers/proposals.json'), which on the live site is danbri.github.io.
    if ((u.hostname === 'goose.test' || u.hostname === 'danbri.github.io') && p.startsWith('/londat/'))
      file = path.join(londat, p.slice('/londat/'.length))
    else if (u.hostname === 'goose.test') file = path.join(dist, p === '/' ? 'index.html' : p)
    // The live tile hosts, from local clones (this container refuses them).
    else if (u.hostname === 'moglob.github.io') file = path.join(moglob, p)
    if (!file || !fs.existsSync(file) || fs.statSync(file).isDirectory())
      return route.fulfill({ status: 404, body: '' })
    return route.fulfill({ path: file })
  })
}

async function runOne(browser, dist, scenario, variant, o) {
  const [w, h] = (o.viewport || '960x600').split('x').map(Number)
  const context = await browser.newContext({ viewport: { width: w, height: h } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e.message || e)))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await serve(page, dist)
  const q = new URLSearchParams({ offscreen: '', benchscale: o.scale ?? '0.5', bench: scenario.id })
  if (o.warm) q.set('benchwarm', o.warm)
  q.set('benchframes', String(o.frames ?? 30))
  if (o.cap) q.set('benchcap', o.cap)
  if (o.ab) q.set('benchab', o.ab)
  if (o.block) q.set('benchblock', o.block)
  for (const [k, v] of new URLSearchParams(variant)) q.set(k, v)
  const url = 'https://goose.test/?' + q.toString().replace('offscreen=&', 'offscreen&') + scenario.route
  const duration = scenario.steps.reduce((t, s) => t + (s.hold_s ?? s.wait_s ?? 0), 0)
  const cap = Number(o.cap) || 900
  const timeout = (240 + Number(o.warm || scenario.warmup_s || 5) + Math.max(duration, cap) + 60) * 1000
  const t0 = Date.now()
  let result = null
  try {
    await page.goto(url)
    await page.waitForFunction(
      () => ['done', 'error'].includes(window.lucidGoose?.bench?.status),
      null,
      {
        timeout,
        polling: 1000,
      },
    )
    result = await page.evaluate((keep) => {
      const b = window.lucidGoose.bench
      if (b.status !== 'done') return { error: b.error }
      const r = structuredClone(b.result)
      if (!keep) delete r.samples
      return r
    }, !!o.samples)
  } catch (e) {
    result = { error: String(e.message || e).split('\n')[0] }
  }
  if (result.error)
    result = { scenario: scenario.id, variant, route: scenario.route, error: result.error, metrics: {} }
  result.page_errors = errors.slice(0, 10)
  result.wall_s = Math.round((Date.now() - t0) / 100) / 10
  await context.close()
  return result
}

function build(o) {
  if (o.dist) return o.dist
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-bench-'))
  console.log('Building into ' + dist)
  // Source maps for the census's CPU and allocation profiles (files, not the minified chunks).
  const extra = o.census || o.gate ? ['--sourcemap'] : []
  execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error', ...extra], { cwd: ROOT, stdio: 'inherit' })
  return dist
}

function launch() {
  return chromium.launch({
    executablePath: findChromium(),
    args: ['--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-features=Vulkan', '--enable-precise-memory-info'],
  })
}

// The census (--census) and the gate (--gate): counts per scenario and tier against src/engine/budgets.js.
async function census(o) {
  const gate = !!o.gate
  const only = o.only ? o.only.split(',') : null
  const list = (catalogue.census ?? []).filter((s) => (only ? only.includes(s.id) : !gate || s.gate))
  if (!list.length) throw Error('No census scenario matches --only ' + o.only)
  const tiers = (o.tiers ?? (gate ? 'quest' : 'quest,phone,desktop')).split(',')
  const dist = build(o)
  const browser = await launch()
  const version = browser.version()
  const results = []
  const commit = git('rev-parse', '--short', 'HEAD')
  const file = { kind: gate ? 'gate' : 'census', date: new Date().toISOString(), commit, browser: version, options: { viewport: o.viewport || '960x600', scale: o.scale ?? '0.5', frames: Number(o.frames) || 4, tiers }, results }
  const outDir = path.resolve(ROOT, o.out || 'bench')
  fs.mkdirSync(outDir, { recursive: true })
  const name = new Date().toISOString().slice(0, 10) + '-' + (commit || 'nocommit') + '-' + file.kind + (o.tag ? '-' + o.tag : '')
  // written after every run, so a long census can be read while it goes on
  const write = () => {
    fs.writeFileSync(path.join(outDir, name + '.json'), JSON.stringify(file, null, 1) + '\n')
    fs.writeFileSync(path.join(outDir, name + '.md'), censusMarkdown(file))
  }
  try {
    for (const s of list)
      for (const tier of tiers) {
        process.stdout.write(s.id + ' [' + tier + '] ... ')
        const r = await censusOne(browser, dist, serve, s, tier, { ...o, profile: !gate && !o['no-profile'] })
        results.push(r)
        write()
        console.log(r.error ? 'ERROR ' + r.error : 'ok, ' + r.wall_s + ' s' + (r.check.over.length ? ' · over: ' + r.check.over.map((x) => x.key + (x.fail ? '' : ' (known)')).join(', ') : ''))
      }
  } finally {
    await browser.close()
  }
  console.log('Wrote ' + path.relative(ROOT, path.join(outDir, name + '.json')) + ' and .md')
  const failed = results.filter((r) => r.error || r.check.fail.length)
  for (const r of failed)
    console.log('FAIL ' + r.scenario + ' [' + r.tier + ']: ' + (r.error ?? r.check.fail.map((x) => x.key + ' ' + x.value + ' > ' + (x.ceiling ?? x.budget)).join(', ')))
  return failed.length ? 1 : 0
}

async function bench(o) {
  const only = o.only ? o.only.split(',') : null
  const variants =
    o.variants === 'plain' || (o.ab && !o.variants)
      ? ['']
      : o.variants === 'split'
        ? ['gputime=split']
        : o.variants?.includes('=')
          ? o.variants.split(',')
          : catalogue.variants
  const list = catalogue.scenarios.filter((s) => !only || only.includes(s.id))
  if (!list.length) throw Error('No scenario matches --only ' + o.only)
  let dist = o.dist
  if (!dist) {
    dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lucid-goose-bench-'))
    console.log('Building into ' + dist)
    execFileSync('npx', ['vite', 'build', '--outDir', dist, '--emptyOutDir', '--logLevel', 'error'], {
      cwd: ROOT,
      stdio: 'inherit',
    })
  }
  const executablePath = findChromium()
  const browser = await chromium.launch({
    executablePath,
    args: [
      '--enable-unsafe-webgpu',
      '--use-vulkan=swiftshader',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--enable-features=Vulkan',
    ],
  })
  const version = browser.version()
  const results = []
  try {
    for (const s of list)
      for (const v of variants) {
        process.stdout.write(s.id + (v ? ' [' + v + ']' : '') + ' ... ')
        const r = await runOne(browser, dist, s, v, o)
        results.push(r)
        console.log(
          r.error
            ? 'ERROR ' + r.error
            : (r.frames ?? r.metrics.frame_ms?.n ?? 0) + ' frames' + (r.too_few ? ' TOO FEW (minimum ' + r.min_frames + ')' : '') + ', ' + r.wall_s + ' s',
        )
      }
  } finally {
    await browser.close()
  }
  const commit = git('rev-parse', '--short', 'HEAD')
  const dirty = git('status', '--porcelain', '--untracked-files=no', '--', '.')
    ? ' (working tree has changes)'
    : ''
  const date = new Date().toISOString().slice(0, 10)
  const file = {
    harness: catalogue.harness,
    note: SOFTWARE_NOTE,
    date: new Date().toISOString(),
    commit: commit + dirty,
    browser:
      (executablePath
        ? path.basename(path.dirname(path.dirname(executablePath)))
        : 'playwright default') +
      ' headless ' +
      version,
    options: {
      viewport: o.viewport || '960x600',
      scale: o.scale ?? '0.5',
      warm: o.warm ?? null,
      variants: variants,
      frames: Number(o.frames ?? 30),
      cap_s: Number(o.cap) || 900,
      ab: o.ab ?? null,
    },
    results,
  }
  const outDir = path.resolve(ROOT, o.out || 'bench')
  fs.mkdirSync(outDir, { recursive: true })
  const name = date + '-' + (commit || 'nocommit') + (o.tag ? '-' + o.tag : '')
  fs.writeFileSync(path.join(outDir, name + '.json'), JSON.stringify(file, null, 1) + '\n')
  fs.writeFileSync(path.join(outDir, name + '.md'), markdown(file))
  console.log('Wrote ' + path.relative(ROOT, path.join(outDir, name + '.json')) + ' and .md')
  return results.some((r) => r.error) ? 2 : 0
}

// The markdown table and text summaries of one results file.
export function markdown(file) {
  if (file.kind === 'census' || file.kind === 'gate') return censusMarkdown(file)
  const { results } = file
  const date = String(file.date ?? '').slice(0, 10)
  const ok = results.filter((r) => !r.error)
  const md = [
    '# Bench ' + date + ' · commit ' + file.commit,
    '',
    '**' +
      (file.note ?? 'Results pasted from a device: real hardware, see the env of each result.') +
      '**',
    '',
    'Browser: ' +
      (file.browser ?? ok[0]?.env?.userAgent ?? '?') +
      ' · adapter: ' +
      (ok[0]?.env?.adapter ?? '?') +
      ' · viewport ' +
      (file.options?.viewport ?? '?') +
      ' · Rendering ' +
      (file.options?.scale ?? '?') +
      ' · made by `node scripts/bench.mjs` (docs/bench-20261214.md).',
    '',
    markdownTable(ok),
    '',
    ...(abTable(ok) ? ['## Interleaved A/B (A off, B on)', '', abTable(ok), ''] : []),
    ...results
      .filter((r) => r.error)
      .map((r) => '- ' + r.scenario + (r.variant ? ' [' + r.variant + ']' : '') + ': ERROR ' + r.error),
    '',
    '## Summaries',
    '',
    ...ok.map(
      (r) =>
        '```\n' +
        summaryText(r) +
        (r.page_errors?.length ? '\nPage errors: ' + r.page_errors.length : '') +
        '\n```\n',
    ),
  ].join('\n')
  return md
}

function compare(o) {
  const [a, b] = o._
  if (!a || !b)
    throw Error('Usage: node scripts/bench.mjs --compare <before.json> <after.json> [--threshold 0.1]')
  const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'))
  const before = read(a),
    after = read(b)
  const c = compareResults(before, after, { threshold: o.threshold ? Number(o.threshold) : 0.1 })
  console.log(
    'Before: ' +
      a +
      ' (' +
      (before.commit ?? '?') +
      ')\nAfter:  ' +
      b +
      ' (' +
      (after.commit ?? '?') +
      ')\n',
  )
  if (before.note || after.note) console.log(SOFTWARE_NOTE + '\n')
  console.log(compareMarkdown(c))
  return c.regressions.length ? 1 : 0
}

const o = args(process.argv.slice(2))
try {
  if (o.table) {
    // Rewrite the .md of a results file (for example pasted headset results).
    const f = o._[0]
    fs.writeFileSync(f.replace(/\.json$/, '') + '.md', markdown(JSON.parse(fs.readFileSync(f, 'utf8'))))
    console.log('Wrote ' + f.replace(/\.json$/, '') + '.md')
  } else process.exitCode = o.compare ? compare(o) : o.census || o.gate ? await census(o) : await bench(o)
} catch (e) {
  console.error(e.message || e)
  process.exitCode = 3
}
