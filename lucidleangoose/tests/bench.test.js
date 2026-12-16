import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { benchArgs } from '../scripts/bench-options.mjs'
import {
  compareMarkdown,
  compareResults,
  governorSummary,
  abTable,
  abText,
  markdownTable,
  percentile,
  summarize,
  summaryText,
} from '../src/bench/stats.js'

const catalogue = JSON.parse(
  fs.readFileSync(new URL('../src/bench/scenarios.json', import.meta.url), 'utf8'),
)

test('summarize: median, p95, max, mean and the 90 Hz and 72 Hz counts', () => {
  const values = []
  for (let i = 1; i <= 100; i++) values.push(i / 5)
  const s = summarize([...values, NaN, -1, Infinity])
  assert.equal(s.n, 100)
  // Same nearest-rank rule as gpu-timing.js rolling(): the same numbers.
  assert.equal(s.median, 10.2)
  assert.equal(s.p95, 19)
  assert.equal(s.max, 20)
  assert.equal(s.mean, 10.1)
  assert.equal(s.over11, 45)
  assert.equal(s.over14, 31)
  assert.equal(summarize([]), null)
  assert.equal(summarize([NaN]), null)
  assert.deepEqual(summarize([13.9, 11.1, 11.2]), {
    n: 3,
    median: 11.2,
    p95: 13.9,
    max: 13.9,
    mean: 12.067,
    over11: 2,
    over14: 0,
  })
})

test('percentile on one value and on an even list', () => {
  assert.equal(percentile([5], 0.95), 5)
  assert.equal(percentile([1, 2, 3, 4], 0.5), 3)
  assert.equal(percentile([], 0.5), null)
})

const result = (scenario, frame, extra = {}) => ({
  scenario,
  variant: '',
  duration_s: 30,
  render: { width: 480, height: 300, economy: 0 },
  env: { software: true, timestamps: true, split: false },
  metrics: {
    frame_ms: summarize(frame),
    gpu_submit_ms: summarize(frame.map((v) => v * 0.9)),
    draws: summarize(frame.map(() => 80)),
    ...extra,
  },
})

test('compare: flags a slower p95 over the threshold, not noise under the minimum', () => {
  const before = { results: [result('london', [10, 10, 10, 10, 12]), result('dragon', [0.2, 0.2, 0.2])] }
  const after = {
    results: [
      result('london', [10, 10, 10, 10, 16]),
      // +50 % but only +0.1 ms: under the 0.5 ms minimum, not a regression.
      result('dragon', [0.3, 0.3, 0.3]),
      result('crumble', [9]),
    ],
  }
  const c = compareResults(before, after, { threshold: 0.1 })
  const flagged = c.regressions.map((r) => r.scenario + ' ' + r.metric + ' ' + r.stat)
  assert.deepEqual(flagged, ['london frame_ms p95', 'london gpu_submit_ms p95'])
  assert.deepEqual(c.missing, [{ scenario: 'crumble', in: 'before' }])
  const md = compareMarkdown(c)
  assert.match(md, /REGRESSION/)
  assert.match(md, /2 regression\(s\) over 10%/)
  assert.match(md, /missing in before\): crumble/)
})

test('compare: a faster run is marked better; a higher threshold hides a small regression', () => {
  const a = [result('london', [20, 20, 20])]
  const b = [result('london', [15, 15, 15])]
  const c = compareResults(a, b)
  assert.equal(c.regressions.length, 0)
  assert.ok(c.rows.some((r) => r.metric === 'frame_ms' && r.improvement))
  const slower = [result('london', [22, 22, 22])]
  assert.equal(compareResults(a, slower, { threshold: 0.05 }).regressions.length > 0, true)
  assert.equal(compareResults(a, slower, { threshold: 0.2 }).regressions.length, 0)
})

test('compare: variants are matched separately', () => {
  const a = [result('london', [10]), { ...result('london', [10]), variant: 'gputime=split' }]
  const b = [result('london', [10]), { ...result('london', [20]), variant: 'gputime=split' }]
  const c = compareResults(a, b)
  assert.deepEqual([...new Set(c.regressions.map((r) => r.scenario))], ['london [gputime=split]'])
})

test('text summary and table carry the budget counts', () => {
  const r = result('london', [10, 12, 15])
  r.governor = governorSummary({
    tier: 'quest',
    total: { used: 10 * 1048576, budget: 320 * 1048576, peak: 12 * 1048576 },
    vertices: { used: 1000, cap: 400000 },
    pressure: { level: 'ok', quality: 0 },
    evictions: { items: 2, bytes: 1048576 },
    pools: { cells: { kind: 'geometry', bytes: 5 * 1048576, vertices: 900 } },
  })
  const text = summaryText(r)
  assert.match(text, /^Bench london · 30\.0 s · 3 frames · 480×300/)
  assert.match(
    text,
    /Frame interval \(CPU clock\) · median 12\.0 · p95 15\.0 · max 15\.0 ms · over 11\.1 ms: 2\/3 · over 13\.9 ms: 1\/3/,
  )
  assert.match(text, /\nGPU submission · median/)
  assert.doesNotMatch(text, /before fields/)
  assert.match(
    summaryText({
      ...r,
      env: { ...r.env, split: true },
      metrics: { ...r.metrics, gpu_scene_ms: summarize([5]) },
    }),
    /GPU scene pass before fields · median 5\.00/,
  )
  assert.match(text, /Governor · tier quest · streamed 10 \/ 320 MB/)
  assert.equal(r.governor.pools.cells.mb, 5)
  const table = markdownTable([r]).split('\n')
  assert.equal(table.length, 3)
  assert.equal(table[0].split('|').length, table[2].split('|').length)
  assert.match(table[2], /\| london \| 3 \| 480×300 \| 12\.0 \| 15\.0 \| 15\.0 \| 2\/3 \| 1\/3 \|/)
})

test('scenario list: unique ids, routes, durations and known step kinds', () => {
  const ids = catalogue.scenarios.map((s) => s.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const want of [
    'moglob-street',
    'moglob-aerial',
    'moglob-street-quest',
    'london',
    'dragon',
    'crumble',
  ])
    assert.ok(ids.includes(want), want)
  assert.deepEqual(catalogue.variants, ['', 'gputime=split'])
  const goTo = new Set([
    'world',
    'view',
    'place',
    'lon',
    'lat',
    'easting',
    'northing',
    'height_m',
    'point',
    'range_m',
    'alt_m',
    'heading_deg',
    'pitch_deg',
    'duration_s',
    'animate',
    'crs',
  ])
  for (const s of catalogue.scenarios) {
    assert.match(s.route, /^#[a-z]/, s.id)
    assert.ok(s.about && s.warmup_s > 0, s.id)
    let total = 0
    for (const step of s.steps) {
      const kinds = ['go_to', 'set_time', 'orbit', 'wait_s'].filter((k) => k in step)
      assert.equal(kinds.length, 1, s.id + ': one kind per step')
      const hold = step.hold_s ?? step.wait_s
      assert.ok(hold > 0, s.id + ': each step has a duration')
      if (step.go_to) {
        for (const k of Object.keys(step.go_to)) assert.ok(goTo.has(k), s.id + ': go_to ' + k)
        assert.ok((step.go_to.duration_s ?? 3) <= hold, s.id + ': the glide ends inside its hold')
      }
      if (step.set_time) {
        assert.deepEqual(Object.keys(step.set_time).filter((k) => k !== 'time' && k !== 'time_system'), [], s.id + ': set_time arguments')
        assert.ok(/^\d{4}-\d\d-\d\dT[\d:]+Z$|^(day|night|now)$/.test(step.set_time.time), s.id + ': set_time ' + step.set_time.time)
      }
      total += hold
    }
    assert.ok(total >= 20 && total <= 60, s.id + ' lasts ' + total + ' s')
  }
})

test('too few frames: flagged in the text and the table, no times shown, left out of compare', () => {
  const r = { ...result('moglob-street', [2000, 2500, 3000]), frames: 3, min_frames: 30, too_few: true }
  assert.match(summaryText(r), /3 frames \(minimum 30\) · TOO FEW FRAMES/)
  const row = markdownTable([r]).split('\n')[2]
  assert.match(row, /\| moglob-street \| 3 TOO FEW \(<30\) \| 480×300 \| – \| – \| – \| – \| – \|/)
  assert.match(row, /\| 80 \|/)
  const ok = { ...result('moglob-street', [10, 10, 10]), frames: 30, min_frames: 30, too_few: false }
  const c = compareResults([ok], [r])
  assert.equal(c.rows.length, 0)
  assert.deepEqual(c.missing, [{ scenario: 'moglob-street', in: 'after (too few frames)' }])
})

test('interleaved A/B: text and table with n and the ratio of the medians', () => {
  const r = {
    ...result('moglob-street', [100, 100, 100]),
    frames: 30,
    min_frames: 30,
    ab: {
      toggle: 'fieldpre',
      block: 6,
      settle: 2,
      a: { metrics: { gpu_fields_ms: summarize([40, 40, 50]) } },
      b: { metrics: { gpu_fields_ms: summarize([20, 20, 30]) } },
    },
  }
  assert.match(abText(r), /gpu_fields_ms · A median 40\.0 p95 50\.0 \(n 3\) · B median 20\.0 p95 30\.0 \(n 3\) · B\/A 0\.50/)
  assert.match(summaryText(r), /A\/B interleaved · switch fieldpre/)
  const table = abTable([r]).split('\n')
  assert.equal(table.length, 3)
  assert.match(table[2], /\| moglob-street · fieldpre \| gpu_fields_ms \| 40\.0 \| 50\.0 \| 3 \| 20\.0 \| 30\.0 \| 3 \| 0\.50 \|/)
  assert.equal(abTable([result('london', [1])]), '')
})

test('the anatomy counter takes no value and preserves tags, labels and file arguments', () => {
  assert.deepEqual(benchArgs(['--census', '--trace-anatomy', '--tag', 'walk', '--trace-geometry', 'Moglob cells']), {
    _: [], census: true, 'trace-anatomy': true, tag: 'walk', 'trace-geometry': 'Moglob cells',
  })
  assert.equal(benchArgs(['--samples', '--trace-anatomy'])['trace-anatomy'], true)
  assert.deepEqual(benchArgs(['--compare', 'old.json', 'new.json']), { _: ['old.json', 'new.json'], compare: true })
})
