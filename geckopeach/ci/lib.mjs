// Shared parts of control.mjs, leg.mjs and keep.mjs: the list of jobs, the results on GitHub, and the rule for the next start.
import { readFileSync } from 'node:fs'
export const REPO = process.env.GITHUB_REPOSITORY || 'danbri/glitchcan-minigam'
export const WORKFLOW = 'geckospeach-practice.yml'
export const RESULTS = 'ml/geckospeach-results'
export const LABELS = 'ml/geckospeach-labels'
export const idOf = (j) => `${j.kind}/${j.arm}-${j.seed}`
export const artifactOf = (j) => `state-${j.kind}-${j.arm}-${j.seed}`

export function jobs() {
  const list = JSON.parse(readFileSync(new URL('./jobs.json', import.meta.url)))
  for (const j of list.jobs) if (!/^[a-z0-9]+$/.test(j.kind) || !/^[\w.]+$/.test(j.arm) || !Number.isInteger(j.seed) || !(j.minutes >= 1 && j.minutes <= 300)) throw new Error('jobs.json: ' + JSON.stringify(j))
  return list
}
export async function api(path, { raw, ...more } = {}) {
  const headers = { accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'user-agent': 'geckospeach-ci' }
  if (process.env.TOKEN) headers.authorization = 'Bearer ' + process.env.TOKEN
  for (let i = 1; ; i++) {
    let r
    try { r = await fetch(`https://api.github.com/repos/${REPO}/${path}`, { headers, ...more }) } catch (e) { if (i > 4) throw e }
    if (r && (r.ok || r.status === 404 || r.status === 422)) return r
    if (i > 4) throw new Error(`${path}: ${r.status} ${(await r.text()).slice(0, 300)}`)
    await new Promise((ok) => setTimeout(ok, 3000 * i * i))
  }
}
export async function index() {
  const r = await api(`contents/index.json?ref=${encodeURIComponent(RESULTS)}`, { raw: true })
  if (r.status === 404) return { results: [], faults: [] }
  if (!r.ok) throw new Error('index.json: ' + r.status)
  return r.json()
}

const HOUR = 3600e3
export const FAULTS = 6 // so many failed legs one after the other end a job
// May this job start a leg now? { due, why }
export function due(j, { results = [], faults = [] }, end, now = Date.now()) {
  const id = idOf(j)
  const mine = results.filter((r) => idOf(r) === id)
  const last = mine.at(-1)
  const bad = faults.filter((f) => f.id === id && (!last || f.when > last.when))
  const since = (x) => now - Date.parse(x.when)
  if (j.paused) return { due: false, why: 'paused in jobs.json' }
  if (now >= Date.parse(end)) return { due: false, why: 'the end of the training, ' + end }
  if (last?.stopped) return { due: false, why: 'ended: ' + last.stopped }
  if (j.legs && mine.length >= j.legs) return { due: false, why: `ended: ${j.legs} parts, as planned` }
  if (bad.length >= FAULTS) return { due: false, why: `ended: ${FAULTS} parts failed one after the other` }
  if (bad.length && since(bad.at(-1)) < 0.4 * HOUR * bad.length) return { due: false, why: 'the last part failed, it waits before the next try' }
  // A training leg that ends within 10 minutes is a fault of the program: no quick endless loop.
  if (last && !j.legs && last.minutes < 10 && since(last) < 0.8 * HOUR) return { due: false, why: 'the last part was very short, it waits' }
  return { due: true, why: last ? 'goes on after part ' + last.leg : 'first part', done: mine.length }
}
