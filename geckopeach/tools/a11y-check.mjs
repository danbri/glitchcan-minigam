// Accessibility of all pages of geckopeach/ in headless Chromium: WCAG 2.2 A, AA and the AAA rules that a program can test.
//   npm i axe-core (in a scratch folder); nice -n 12 node geckopeach/tools/a11y-check.mjs --axe <folder>/node_modules/axe-core/axe.min.js [--pictures <dir>] [page ...]
// Without --axe it takes the file from `npx axe-core`'s cache if it can, or says so. axe-core (MPL-2.0) is not in the repository.
// Each page in light and dark, 320 and 1280 px, with all <details> open. Then own tests: keyboard order and visible focus, size of the targets, names, no scroll to the
// side at 320 px and with text of 200 %, contrast of borders, zoom not blocked, one h1 and headings in order, language, title, description.
// NOT tested here: a person, VoiceOver, TalkBack, Safari. A pass is not a proof that the page is easy to use.
import { readFileSync, mkdirSync } from 'node:fs'
import { execSync } from 'node:child_process'
import { serve, launch, counter } from './lib-page.mjs'

const args = process.argv.slice(2)
const option = (k) => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1] }
let axeFile = option('--axe') || process.env.AXE
const pictures = option('--pictures')
if (pictures) mkdirSync(pictures, { recursive: true })
if (!axeFile) try { axeFile = execSync(`npx -y -p axe-core -c 'dirname "$(command -v axe-core || echo "$PATH" | cut -d: -f1)"'`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n').pop().replace(/\.bin$/, 'axe-core/axe.min.js') } catch {}
let axe
try { axe = readFileSync(axeFile, 'utf8') } catch { console.error('axe-core not found. Install it in a scratch folder and give --axe <path of axe.min.js>.'); process.exit(2) }

const PAGES = args.length ? args : ['index.html', 'details.html', 'progress.html', 'listen/', 'listen/#pairs', 'ladder.html', 'real.html', 'bench.html', 'train.html', 'wer-history.html']
const MAIN = new Set(['index.html', 'details.html']) // these two also meet our stricter own rules
const site = serve()
const browser = await launch()
const { ok, end } = counter()

// What must be ready before the test, and the states of a page that hide a part.
const ready = async (p, page) => {
  if (/#pairs/.test(page)) await p.evaluate(() => document.querySelector('#begin').click()) // the second screen of the listening test
  const openAll = () => p.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)))
  await openAll()
  if (/details|wer-history/.test(page)) await p.waitForSelector('#chart svg.chart', { timeout: 30000 })
  if (/index/.test(page)) await p.waitForSelector('#examples button')
  if (/bench/.test(page)) await p.waitForSelector('#judges td')
  if (/details/.test(page)) await p.waitForSelector('#sentences button')
  await openAll() // also the boxes that came with the chart
  await p.waitForTimeout(400)
}
const tests = {
  // All that is wider than the window, apart from what is in a box that scrolls by itself.
  wide: () => { scrollTo(9999, 0); const x = scrollX; scrollTo(0, 0); return { x, over: [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > document.documentElement.clientWidth + 1 && !e.closest('.table, .tablewrap, .wrap, .hidden, .skip, svg') && getComputedStyle(e).position !== 'absolute' }).slice(0, 4).map((e) => e.tagName + '.' + e.className + '#' + e.id) } },
  cut: () => [...document.querySelectorAll('button, a, label, p, h1, h2, h3, li, td, select, summary')].filter((e) => e.clientHeight && getComputedStyle(e).overflow !== 'visible' && !e.matches('.hidden, select, textarea') && (e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2)).map((e) => e.textContent.slice(0, 30)),
  small: () => [...document.querySelectorAll('button, select, input, textarea, summary, nav a, ul.links a, ul.list a, .back a, article > p:last-child a, label.check')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && !(e.type === 'checkbox' && e.closest('label')) && (r.height < 47.5 || r.width < 47.5) }).map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName} "${e.textContent.trim().slice(0, 20)}" ${r.width.toFixed(0)}x${r.height.toFixed(0)}` }),
  close: () => { const t = [...document.querySelectorAll('.row button, .row input, ul.links a, ul.plain button, button.clip')].map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width); return t.filter(([e, a], i) => t.some(([f, b], j) => j > i && !e.contains(f) && Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom) < 7.5)).map(([e]) => e.textContent.trim().slice(0, 20)) },
  unnamed: () => [...document.querySelectorAll('button, a[href], input, select, textarea, audio, canvas')].filter((e) => !(e.textContent.trim() || e.getAttribute('aria-label') || (e.labels && e.labels.length))).map((e) => e.outerHTML.slice(0, 80)),
  heads: () => { const h = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter((e) => e.getClientRects().length).map((e) => +e.tagName[1]); return { h1: h.filter((x) => x === 1).length, jump: h.findIndex((x, i) => i && x > h[i - 1] + 1) } },
  meta: () => ({ lang: document.documentElement.lang, title: document.title.length > 10, desc: !!document.querySelector('meta[name=description]'), viewport: document.querySelector('meta[name=viewport]').content, touch: getComputedStyle(document.documentElement).touchAction, main: document.querySelectorAll('main').length, live: [...document.querySelectorAll('output,[aria-live]')].length }),
  // Contrast of the border of each control with what is behind it: 3 or more.
  borders: () => { const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }
    const back = getComputedStyle(document.body).backgroundColor; return [...document.querySelectorAll('button, select, textarea, ul.links a')].filter((e) => e.getClientRects().length).map((e) => { const s = getComputedStyle(e); const [a, b] = [lum(s.borderTopColor), lum(back)].sort((x, y) => y - x); return [(a + 0.05) / (b + 0.05), e.textContent.trim().slice(0, 20)] }).filter(([c]) => c < 3).map(([c, t]) => `${t} ${c.toFixed(1)}`) },
}

for (const page of PAGES) {
  for (const colorScheme of ['light', 'dark']) for (const width of [320, 1280]) {
    const x = await browser.newContext({ viewport: { width, height: width === 320 ? 640 : 900 }, colorScheme, reducedMotion: 'no-preference' })
    const p = await x.newPage()
    await p.goto(site.url + page)
    if (pictures) { await p.waitForTimeout(700); await p.screenshot({ path: `${pictures}/${page.replace(/\W+/g, '-')}-${width}-${colorScheme}.png`, fullPage: true }) }
    await ready(p, page)
    await p.evaluate(axe)
    const r = await p.evaluate((aaa) => axe.run({ include: [['html']], exclude: [] }, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice', ...(aaa ? ['wcag2aaa'] : [])], rules: { 'target-size': { enabled: true }, 'color-contrast-enhanced': { enabled: aaa } } }), MAIN.has(page))
    const bad = r.violations.map((v) => `\n       ${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message || n.all[0]?.message || n.none[0]?.message || '').slice(0, 140)).join(' | ')}`)
    ok(!bad.length, `${page} ${colorScheme} ${width}: axe ${r.passes.length} rules pass, ${r.violations.length} fail, ${r.incomplete.length} for a person to look at${r.incomplete.length ? ' (' + r.incomplete.map((v) => v.id).join(', ') + ')' : ''}${bad.join('')}`)
    if (MAIN.has(page)) { const b = await p.evaluate(tests.borders); ok(!b.length, `${page} ${colorScheme} ${width}: borders of controls 3:1 ${b.join(', ')}`) }
    const wide = await p.evaluate(tests.wide)
    ok(!wide.x && !wide.over.length, `${page} ${colorScheme} ${width}: no scroll to the side ${wide.x || ''} ${wide.over.join(' ')}`)
    await x.close()
  }
  const x = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const p = await x.newPage()
  await p.goto(site.url + page)
  await ready(p, page)
  const m = await p.evaluate(tests.meta), h = await p.evaluate(tests.heads), un = await p.evaluate(tests.unnamed), sm = await p.evaluate(tests.small)
  ok(m.lang === 'en' && m.title && m.main === 1 && (m.desc || !MAIN.has(page)) && !/user-scalable|maximum-scale/.test(m.viewport) && !/^pan/.test(m.touch), `${page}: language, title, description, one main, zoom is free ${JSON.stringify(m)}`)
  ok(h.h1 === 1 && h.jump < 0, `${page}: one h1, no level of heading left out ${JSON.stringify(h)}`)
  ok(!un.length, `${page}: each control has a name ${un.join(' ')}`)
  ok(!sm.length, `${page}: targets of 48 px or more ${sm.slice(0, 8).join(', ')}`)
  if (MAIN.has(page)) { const c = await p.evaluate(tests.close); ok(!c.length, `${page}: 8 px or more between controls ${c.slice(0, 6).join(', ')}`) }
  // Keyboard: Tab goes through all controls in the order of the page, each with a visible focus, and does not stick.
  const tabs = await p.evaluate(() => { const l = [...document.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex="0"]')].filter((e) => e.getClientRects().length && !e.disabled && getComputedStyle(e).visibility !== 'hidden'); window.__tabs = l; return l.length })
  let order = true, seen = 0, dim = []
  await p.evaluate(() => { document.activeElement.blur(); scrollTo(0, 0) })
  for (let i = 0; i < Math.min(tabs, 400); i++) {
    await p.keyboard.press('Tab')
    while (await p.evaluate(() => document.activeElement.controls)) await p.keyboard.press('Tab') // the browser's own player has stops inside
    const f = await p.evaluate((i) => { const e = document.activeElement, s = getComputedStyle(e), r = e.getBoundingClientRect(); return { at: window.__tabs.indexOf(e), i, ring: (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || s.outlineStyle === 'auto', on: r.bottom > 0 && r.top < innerHeight, name: e.tagName + ' ' + e.textContent.trim().slice(0, 20) } }, i)
    if (f.at !== i) { order = `${f.name} at step ${i}, expected ${f.at}`; break }
    seen++
    if (!f.ring || !f.on) dim.push(f.name)
  }
  ok(order === true && !dim.length, `${page}: ${seen} of ${tabs} stops of the Tab key in the order of the page, focus visible ${order === true ? '' : order} ${dim.slice(0, 5).join(', ')}`)
  await x.close()
  for (const width of [320, 390]) {
    const x = await browser.newContext({ viewport: { width, height: 844 } })
    const p = await x.newPage()
    await p.goto(site.url + page)
    await p.addStyleTag({ content: 'html { font-size: 200% !important; }' })
    await ready(p, page)
    const w = await p.evaluate(tests.wide), c = await p.evaluate(tests.cut)
    if (MAIN.has(page) && width === 390) { const [seen, all] = await p.evaluate(() => { const t = document.querySelector('#text'); return [t.clientHeight, t.scrollHeight] }); ok(seen >= all, `${page} ${width}, text of 200 %: the text field shows all of its first text (${seen} of ${all} px)`) }
    ok(!w.x && !w.over.length && !c.length, `${page} ${width}, text of 200 %: no scroll to the side, no text cut ${w.x || ''} ${w.over.join(' ')} ${c.slice(0, 4).join(' | ')}`)
    // the text spacing of WCAG 1.4.12
    await p.addStyleTag({ content: 'html { font-size: 100% !important; } * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }' })
    const w2 = await p.evaluate(tests.wide), c2 = await p.evaluate(tests.cut)
    ok(!w2.x && !w2.over.length && !c2.length, `${page} ${width}, wide text spacing: nothing cut ${w2.x || ''} ${w2.over.join(' ')} ${c2.slice(0, 4).join(' | ')}`)
    if (pictures && width === 390) await p.screenshot({ path: `${pictures}/${page.replace(/\W+/g, '-')}-390-spacing.png` })
    await x.close()
  }
}
await browser.close()
site.close()
end()
