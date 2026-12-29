// Shared parts of control.mjs, leg.mjs and keep.mjs: the list of jobs, the results on GitHub, and the rule for the next start.
import { readFileSync } from 'node:fs'
export const REPO = process.env.GITHUB_REPOSITORY || 'danbri/glitchcan-minigam'
export const WORKFLOW = 'geckospeach-practice.yml'
export const RESULTS = 'ml/geckospeach-results'
export const LABELS = 'ml/geckospeach-labels'
export const WEIGHTS = 'ml/geckospeach-weights' // full-precision states that must not expire with the artifacts (save.mjs)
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
// The limits of a test, fixed in jobs.json ("rules") before the first run. A rule reads the same measure of all its jobs after part `first.after` and after part `last.after`.
// { state, text, first, last }: open (parts are missing) | person (a value is missing) | on (goes on after the first part) | stopped (all over first.stopOver) | listen (all at last.passUpTo or less) | larger | road (all over last.stopOver)
export function verdict(rule, results) {
  // A part can be trained but have no result (a fault in the measures after the training). Then its number is missing, and the next part of that run counts in its place; without this both runs would wait for ever.
  const at = (n) => rule.jobs.map((id) => {
    const l = results.filter((r) => idOf(r) === id && r.leg >= n)
    const leg = Math.min(...l.map((r) => r.leg))
    return l.filter((r) => r.leg === leg).at(-1)
  })
  const values = (l) => l.map((r) => (r ? (r.measures?.[rule.measure] ?? null) : undefined))
  const first = values(at(rule.first.after))
  const last = values(at(rule.last.after))
  const say = (state, text) => ({ state, text, first, last })
  const show = (l) => l.map((v) => v.toFixed(2)).join(' and ') + ' dB'
  if (first.includes(undefined)) return say('open', `part ${rule.first.after} is not ready in all runs`)
  if (!first.every(Number.isFinite)) return say('person', `part ${rule.first.after} has no value of ${rule.measure}: a person must look`)
  if (first.every((v) => v > rule.first.stopOver)) return say('stopped', `${show(first)} after part ${rule.first.after}: over ${rule.first.stopOver} dB in all runs`)
  if (last.includes(undefined)) return say('on', `${show(first)} after part ${rule.first.after}: goes on to part ${rule.last.after}`)
  if (!last.every(Number.isFinite)) return say('person', `part ${rule.last.after} has no value of ${rule.measure}: a person must look`)
  if (last.every((v) => v <= rule.last.passUpTo)) return say('listen', `${show(last)} after part ${rule.last.after}: ${rule.last.passUpTo} dB or less in all runs. Next: a blind listening test`)
  if (last.every((v) => v > rule.last.stopOver)) return say('road', `${show(last)} after part ${rule.last.after}: over ${rule.last.stopOver} dB in all runs. This road stops`)
  return say('larger', `${show(last)} after part ${rule.last.after}: between the limits, or the runs do not agree. Next: one test with a larger network`)
}
// May this job start a leg now? { due, why }. A job with hand: true gets its first part only by a start by hand (a run of the workflow with its name); then it goes on by itself.
export function due(j, { results = [], faults = [] }, end, now = Date.now(), { rules = {}, hand = false } = {}) {
  const id = idOf(j)
  const mine = results.filter((r) => idOf(r) === id)
  const last = mine.at(-1)
  const bad = faults.filter((f) => f.id === id && (!last || f.when > last.when))
  const since = (x) => now - Date.parse(x.when)
  if (j.paused) return { due: false, why: 'paused in jobs.json' }
  if (now >= Date.parse(j.end || end)) return { due: false, why: 'the end of the training, ' + (j.end || end) }
  if (last?.stopped) return { due: false, why: 'ended: ' + last.stopped }
  if (j.legs && (mine.length >= j.legs || last?.leg >= j.legs)) return { due: false, why: `ended: ${j.legs} parts, as planned` }
  if (j.hand && !hand && !last && !bad.length) return { due: false, why: 'waits for its start by hand' }
  if (j.rule && last) {
    const v = verdict(rules[j.rule], results)
    if (v.state === 'stopped') return { due: false, why: 'ended by its rule: ' + v.text }
    if (v.state !== 'on') return { due: false, why: 'waits: ' + v.text }
  }
  if (bad.length >= FAULTS) return { due: false, why: `ended: ${FAULTS} parts failed one after the other` }
  if (bad.length && since(bad.at(-1)) < 0.4 * HOUR * bad.length) return { due: false, why: 'the last part failed, it waits before the next try' }
  // A training leg that ends within 10 minutes is a fault of the program: no quick endless loop.
  if (last && !j.legs && last.minutes < 10 && since(last) < 0.8 * HOUR) return { due: false, why: 'the last part was very short, it waits' }
  return { due: true, why: last ? 'goes on after part ' + last.leg : 'first part', done: mine.length }
}
