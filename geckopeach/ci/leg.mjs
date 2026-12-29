// One leg of one job on a runner.
//   node leg.mjs get <id> <state dir>          the state of the last good leg, from the artifacts (env TOKEN, actions: read)
//                                              kind save: the newest states of all jobs in the list "of" of the job, one folder for each
//   node leg.mjs run <id> <out> <state dir>    runs <kind>.sh <out> <state> <minutes> <arm> <seed>, then checks what it left. No token here.
// Writes <out>/result.json (completed: leg, minutes, marks of judge.json) or <out>/fault.json, and <out>/keep-state if the state may be used by the next leg.
import { spawn, execFileSync } from 'node:child_process'
import { appendFileSync, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { api, artifactOf, idOf, jobs } from './lib.mjs'
const [what, id, a, b] = process.argv.slice(2)
const job = jobs().jobs.find((x) => idOf(x) === id)
if (!job) throw new Error('not in jobs.json: ' + id)
const read = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')) } catch { return null } }
// Only artifacts of runs of this repository: a pull request from a copy of the repository can make an artifact with the same name, and a state is read as a Python program (pickle).
const ours = (x) => !x.expired && x.workflow_run?.head_repository_id === x.workflow_run?.repository_id
const size = (d) => readdirSync(d, { recursive: true, withFileTypes: true }).reduce((s, f) => s + (f.isFile() ? statSync(f.parentPath + '/' + f.name).size : 0), 0)

if (what === 'get' && job.kind === 'save') {
  mkdirSync(a, { recursive: true })
  for (const name of job.of) {
    const all = (await (await api(`actions/artifacts?per_page=20&name=state-${name}`)).json()).artifacts || []
    const x = all.filter(ours).sort((y, z) => z.created_at.localeCompare(y.created_at))[0]
    if (!x) throw new Error('no artifact state-' + name)
    writeFileSync(`${a}.${name}.zip`, Buffer.from(await (await api(`actions/artifacts/${x.id}/zip`)).arrayBuffer()))
    mkdirSync(`${a}/${name}`, { recursive: true })
    execFileSync('unzip', ['-q', '-o', `${a}.${name}.zip`, '-d', `${a}/${name}`])
    writeFileSync(`${a}/${name}/artifact.json`, JSON.stringify({ artifact: x.id, name: x.name, made: x.created_at, expires: x.expires_at, zip_bytes: x.size_in_bytes, run: x.workflow_run?.id }))
    console.log(name, 'leg', read(`${a}/${name}/frame.json`)?.leg, (size(`${a}/${name}`) / 1e6).toFixed(2), 'MB')
  }
} else if (what === 'get') {
  mkdirSync(a, { recursive: true })
  const all = (await (await api(`actions/artifacts?per_page=20&name=${artifactOf(job)}`)).json()).artifacts || []
  const good = all.filter(ours).sort((x, y) => y.created_at.localeCompare(x.created_at))
  let done = !good.length
  for (const [i, x] of good.slice(0, 3).entries()) {
    try {
      const r = await api(`actions/artifacts/${x.id}/zip`)
      writeFileSync(`${a}.${i}.zip`, Buffer.from(await r.arrayBuffer()))
      execFileSync('unzip', ['-q', '-o', `${a}.${i}.zip`, '-d', `${a}.${i}`])
      if (!read(`${a}.${i}/frame.json`)) throw new Error('no frame.json')
      execFileSync('cp', ['-r', `${a}.${i}/.`, a])
      console.log(`state of leg ${read(a + '/frame.json').leg}, ${(size(a) / 1e6).toFixed(1)} MB, made ${x.created_at}`)
      done = true
      break
    } catch (e) { console.log('state', x.id, 'cannot be used:', e.message) }
  }
  if (!good.length) console.log('no state: first leg')
  if (!done) throw new Error('no state can be read') // do not begin again from zero: the next try reads it again
} else {
  const out = a
  const state = b
  mkdirSync(out, { recursive: true })
  const leg = (read(state + '/frame.json')?.leg || 0) + 1
  const start = Date.now()
  const log = createWriteStream(out + '/log.txt')
  console.log(`${id}, leg ${leg}, ${job.minutes} minutes`)
  const child = spawn('bash', [fileURLToPath(new URL(`./${job.kind}.sh`, import.meta.url)), out, state, String(job.minutes), job.arm, String(job.seed)], { stdio: ['ignore', 'pipe', 'pipe'], detached: true })
  for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { process.stdout.write(d); log.write(d) })
  const stop = (sig) => { try { process.kill(-child.pid, sig) } catch {} }
  let late = false
  const t1 = setTimeout(() => { late = true; stop('SIGTERM') }, (job.minutes + 35) * 60e3)
  const t2 = setTimeout(() => stop('SIGKILL'), (job.minutes + 38) * 60e3)
  const code = await new Promise((ok) => { child.on('close', (c, sig) => ok(c ?? sig)); child.on('error', (e) => ok(e.message)) })
  clearTimeout(t1)
  clearTimeout(t2)
  await new Promise((ok) => log.end(ok))
  const minutes = +((Date.now() - start) / 60e3).toFixed(1)
  const why = []
  if (late) why.push(`not finished ${job.minutes + 35} minutes after the start`)
  if (code !== 0) why.push('exit code ' + code)
  const r = read(out + '/result.json')
  if (!r) why.push('no result.json')
  const hasState = existsSync(out + '/state') && size(out + '/state') > 0
  if (r && !hasState && !r.stopped) why.push('no state for the next leg')
  if (hasState && size(out + '/state') > 200e6) why.push('state over 200 MB')
  if (hasState && (!why.length || existsSync(out + '/state.ok'))) {
    writeFileSync(out + '/state/frame.json', JSON.stringify({ id, leg, run: process.env.GITHUB_RUN_ID, when: new Date().toISOString() }))
    writeFileSync(out + '/keep-state', '')
  }
  const about = { kind: job.kind, arm: job.arm, seed: job.seed, leg, minutes }
  if (why.length) {
    const tail = readFileSync(out + '/log.txt', 'utf8').trim().split('\n').slice(-8).join('\n').slice(-900)
    writeFileSync(out + '/fault.json', JSON.stringify({ ...about, id, why: why.join('; '), tail }))
    console.log('::error::leg failed: ' + why.join('; '))
  } else {
    const j = read(out + '/judge.json')
    const numbers = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => Number.isFinite(v)))
    const marks = [...new Set([...(r.marks || []), ...(j?.marks || [])])]
    writeFileSync(out + '/result.json', JSON.stringify({ ...r, ...about, step: r.step ?? leg, hours: Number.isFinite(r.hours) ? r.hours : +((leg * job.minutes) / 60).toFixed(2), measures: { ...numbers(j?.measures), ...numbers(r.measures) }, marks, why: j?.why || [], stopped: r.stopped || '', notes: String(r.notes || '').slice(0, 800) }, null, 1) + '\n')
    console.log(readFileSync(out + '/result.json', 'utf8'))
  }
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `state=${existsSync(out + '/keep-state')}\nok=${!why.length}\n`)
}
