// Which legs start now? Run by .github/workflows/geckospeach-practice.yml: twice each hour, and after each leg. Env TOKEN (actions: write to start, read to look).
//   node control.mjs                    starts each due job that does not run, up to `max` of jobs.json
//   node control.mjs --check <id>       prints go=true or go=false for one job, in the form of $GITHUB_OUTPUT
//                                       (this is also the start by hand of a job with hand: true)
//   node control.mjs --dry              only says what it would do
import { WORKFLOW, api, due, idOf, index, jobs } from './lib.mjs'
const { end, max, jobs: list, rules } = jobs()
const found = await index()
const args = process.argv.slice(2)
if (args[0] === '--check') {
  const j = list.find((x) => idOf(x) === args[1])
  const d = j ? due(j, found, end, Date.now(), { rules, hand: true }) : { due: false, why: 'not in jobs.json' }
  console.error(args[1], d.why)
  console.log(`go=${d.due}`)
  if (j) console.log(`kind=${j.kind}\nstate=state-${j.kind}-${j.arm}-${j.seed}`)
} else {
  const active = []
  for (const which of ['', '&status=in_progress', '&status=queued', '&status=pending']) { // the first list is up to date sooner; the others find the runs that are not among the last 100
    const r = await (await api(`actions/workflows/${WORKFLOW}/runs?per_page=100${which}`)).json()
    for (const run of r.workflow_runs || []) if (run.status !== 'completed' && String(run.id) !== process.env.GITHUB_RUN_ID && run.display_title.startsWith('leg ')) active.push(run.display_title.slice(4))
  }
  const running = new Set(active)
  console.log('running:', [...running].join(', ') || 'nothing')
  let room = max - running.size
  const ready = []
  for (const j of list) {
    const d = running.has(idOf(j)) ? { due: false, why: 'runs now' } : due(j, found, end, Date.now(), { rules })
    console.log(`${idOf(j)}: ${d.why}`)
    if (d.due) ready.push({ j, done: d.done })
  }
  ready.sort((a, b) => (b.j.priority || 0) - (a.j.priority || 0) || a.done - b.done) // priority of jobs.json, then the job with the fewest legs first
  for (const { j } of ready) {
    if (room-- <= 0) { console.log('no free runner for', idOf(j)); continue }
    if (args.includes('--dry')) { console.log('would start', idOf(j)); continue }
    const r = await api(`actions/workflows/${WORKFLOW}/dispatches`, { method: 'POST', body: JSON.stringify({ ref: 'master', inputs: { job: idOf(j) } }) })
    console.log(r.ok ? 'started ' + idOf(j) : `NOT started ${idOf(j)}: ${r.status} ${await r.text()}`)
    if (!r.ok) process.exitCode = 1
  }
}
