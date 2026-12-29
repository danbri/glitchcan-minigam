// Puts the result of one leg on the branch ml/geckospeach-results and new files of out/share/ on ml/geckospeach-labels. Env TOKEN (contents: write), GITHUB_RUN_ID.
//   node keep.mjs <id> <out dir of the leg>
// Several legs can end at one moment: each try begins from the newest state of the branch, and nothing of another leg is replaced. Never touches another branch.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LABELS, REPO, RESULTS, WEIGHTS, idOf, jobs, verdict } from './lib.mjs'
const [id, out] = process.argv.slice(2)
const job = jobs().jobs.find((x) => idOf(x) === id)
if (!job) throw new Error('not in jobs.json: ' + id)
const read = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return null } }
const remote = process.env.REMOTE || `https://x-access-token:${process.env.TOKEN}@github.com/${REPO}.git`

async function push(branch, change, message) {
  for (let i = 1; i <= 10; i++) {
    const dir = mkdtempSync(join(tmpdir(), 'gecko-keep-'))
    const git = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    git('init', '-q', '-b', 'keep')
    git('config', 'user.name', 'github-actions')
    git('config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com')
    git('remote', 'add', 'origin', remote)
    const there = git('ls-remote', 'origin', 'refs/heads/' + branch).trim() // throws if GitHub does not answer: then no new branch by error
    if (there) {
      git('config', 'remote.origin.promisor', 'true')
      git('config', 'remote.origin.partialclonefilter', 'blob:none')
      git('fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', 'refs/heads/' + branch)
      git('sparse-checkout', 'set', '--no-cone', '/index.json', '/README.md')
      git('checkout', '-q', '-B', 'keep', 'FETCH_HEAD')
    }
    const names = there ? new Set(git('ls-tree', '-r', '--name-only', 'HEAD').split('\n')) : new Set()
    if (!change(dir, names)) return console.log(branch + ': nothing new')
    git('add', '--sparse', '.')
    git('commit', '-q', '-m', message)
    try {
      git('push', '-q', 'origin', 'keep:refs/heads/' + branch)
      return console.log(branch + ': kept')
    } catch (e) {
      console.log(`push ${i}: ${String(e.stderr).slice(0, 300)}`)
      await new Promise((ok) => setTimeout(ok, 1000 * (2 * i + 5 * Math.random())))
    }
  }
  throw new Error('cannot push to ' + branch)
}

const git_changed = (dir) => execFileSync('git', ['-C', dir, 'status', '--porcelain'], { encoding: 'utf8' }).trim() !== ''
const run = +process.env.GITHUB_RUN_ID || 0
const when = new Date().toISOString()
const result = read(out + '/result.json')
const fault = read(out + '/fault.json') || (result ? null : { id, why: 'the runner stopped before the end', tail: '' })
let labels = null
if (existsSync(out + '/share')) {
  try {
    await push(LABELS, (dir, names) => {
      let n = 0
      for (const f of readdirSync(out + '/share', { recursive: true, withFileTypes: true })) if (f.isFile()) {
        const from = `${f.parentPath}/${f.name}`
        const to = `${job.kind}/${from.slice(out.length + '/share/'.length)}`
        if (names.has(to)) { console.log('is there already, not changed:', to); continue }
        mkdirSync(join(dir, to, '..'), { recursive: true })
        cpSync(from, join(dir, to))
        n++
      }
      return n
    }, `Labels of ${id}, run ${run}`)
  } catch (e) { labels = e } // the result comes first
}
if (existsSync(out + '/weights')) await push(WEIGHTS, (dir) => (cpSync(out + '/weights', dir, { recursive: true }), git_changed(dir)), `Weights of ${id}, run ${run}`)
await push(RESULTS, (dir) => {
  const index = read(dir + '/index.json') || { results: [], faults: [] }
  if (existsSync(dir + '/index.json') && !read(dir + '/index.json')) throw new Error('index.json on the branch cannot be read')
  const list = jobs()
  Object.assign(index, { about: 'Results of the training on GitHub, newest last. Record: geckopeach/ci/README.md on wip/geckospeach-ci. Page: https://danbri.github.io/glitchcan-minigam/geckopeach/progress.html', updated: when, end: list.end, jobs: list.jobs })
  if (fault) index.faults.push({ id, leg: fault.leg ?? null, when, run, why: fault.why, tail: fault.tail })
  else {
    const path = `${id}/leg-${result.leg}` + (index.results.some((r) => idOf(r) === id && r.leg === result.leg) ? '-' + run : '')
    mkdirSync(`${dir}/${path}`, { recursive: true })
    for (const f of ['result.json', 'judge.json', 'clips', 'net', 'heard']) if (existsSync(`${out}/${f}`)) cpSync(`${out}/${f}`, `${dir}/${path}/${f}`, { recursive: true })
    const files = (f) => (existsSync(`${out}/${f}`) ? readdirSync(`${out}/${f}`) : [])
    index.results.push({ ...result, when, run, path, clips: files('clips').filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)), net: files('net') })
  }
  index.verdicts = Object.fromEntries(Object.entries(list.rules || {}).map(([k, r]) => [k, { ...verdict(r, index.results), rule: r }]))
  index.faults = index.faults.slice(-200)
  writeFileSync(dir + '/index.json', JSON.stringify(index, null, 1) + '\n')
  return true
}, fault ? `${id}: a leg failed, run ${run}` : `${id}: leg ${result.leg}, run ${run}`)
if (labels) throw labels
