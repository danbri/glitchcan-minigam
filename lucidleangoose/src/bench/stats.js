// Summary statistics, text, tables and comparison for the measurement harness.
// Pure functions: the in-page runner (?bench=) and scripts/bench.mjs use them.
// What the numbers mean: docs/bench-20261214.md.

export const HZ90_MS = 11.1
export const HZ72_MS = 13.9
export const HARNESS_VERSION = 2

// The same percentile rule as gpu-timing.js: nearest rank on the sorted list.
export function percentile(sorted, q) {
  const n = sorted.length
  if (!n) return null
  return sorted[Math.min(n - 1, Math.max(0, Math.floor(q * (n - 1) + 0.5)))]
}

const round = (v, d = 2) => (v == null ? null : Math.round(v * 10 ** d) / 10 ** d)

/** Median, p95, max, mean and the counts over 11.1 ms (90 Hz) and 13.9 ms (72 Hz). */
export function summarize(values) {
  const clean = []
  for (const v of values ?? []) if (Number.isFinite(v) && v >= 0) clean.push(v)
  if (!clean.length) return null
  const sorted = clean.sort((a, b) => a - b)
  let sum = 0,
    over11 = 0,
    over14 = 0
  for (const v of sorted) {
    sum += v
    if (v > HZ90_MS) over11++
    if (v > HZ72_MS) over14++
  }
  return {
    n: sorted.length,
    median: round(percentile(sorted, 0.5), 3),
    p95: round(percentile(sorted, 0.95), 3),
    max: round(sorted[sorted.length - 1], 3),
    mean: round(sum / sorted.length, 3),
    over11,
    over14,
  }
}

// Metrics in the order of the text summary. `budget` lines carry the counts.
export const METRICS = [
  { key: 'frame_ms', label: 'Frame interval (CPU clock)', unit: 'ms', budget: true },
  { key: 'work_ms', label: 'CPU update, encode and submit', unit: 'ms' },
  { key: 'gpu_submit_ms', label: 'GPU submission', unit: 'ms', budget: true },
  { key: 'gpu_scene_ms', label: 'GPU scene pass', split: 'GPU scene pass before fields', unit: 'ms' },
  { key: 'gpu_fields_ms', label: 'GPU SDF fields pass', unit: 'ms' },
  { key: 'gpu_after_ms', label: 'GPU after fields', unit: 'ms' },
  { key: 'queue_ms', label: 'CPU submit to GPU done', unit: 'ms' },
  { key: 'draws', label: 'Draw calls per frame', unit: '' },
  { key: 'vertices', label: 'Vertices drawn per frame', unit: '' },
]

const fmt = (v, unit) => {
  if (v == null) return '–'
  if (unit !== 'ms') return Math.round(v).toLocaleString('en-GB')
  return v >= 10 ? v.toFixed(1) : v.toFixed(2)
}

/** A short text summary of one result: a few lines a person can paste. */
export function summaryText(r) {
  const out = []
  const m = r.metrics ?? {}
  out.push(
    'Bench ' +
      r.scenario +
      (r.variant ? ' [' + r.variant + ']' : '') +
      ' · ' +
      (r.duration_s ?? 0).toFixed(1) +
      ' s · ' +
      (r.frames ?? m.work_ms?.n ?? m.frame_ms?.n ?? 0) +
      ' frames' +
      (r.min_frames ? ' (minimum ' + r.min_frames + ')' : '') +
      (r.too_few ? ' · TOO FEW FRAMES: the times are not a result' : '') +
      ' · ' +
      (r.render
        ? r.render.width +
          '×' +
          r.render.height +
          (r.render.economy ? ' (Lite ' + Math.round(r.render.economy * 100) + '%)' : '')
        : '?') +
      ' · ' +
      (r.env?.software ? 'software WebGPU' : 'WebGPU') +
      ' · timestamps ' +
      (r.env?.timestamps ? (r.env.split ? 'on, split' : 'on') : 'off'),
  )
  for (const { key, label: plain, split, unit, budget } of METRICS) {
    const s = m[key]
    if (!s) continue
    const label = r.env?.split && split ? split : plain
    let line =
      label +
      ' · median ' +
      fmt(s.median, unit) +
      ' · p95 ' +
      fmt(s.p95, unit) +
      ' · max ' +
      fmt(s.max, unit) +
      (unit ? ' ' + unit : '')
    if (budget)
      line += ' · over 11.1 ms: ' + s.over11 + '/' + s.n + ' · over 13.9 ms: ' + s.over14 + '/' + s.n
    out.push(line)
  }
  if (r.ab) out.push(abText(r))
  if (r.missed) out.push('Animation callbacks skipped while the GPU was busy: ' + r.missed)
  const g = r.governor
  if (g)
    out.push(
      'Governor · tier ' +
        g.tier +
        ' · streamed ' +
        fmt(g.used_mb, '') +
        ' / ' +
        fmt(g.budget_mb, '') +
        ' MB, peak ' +
        fmt(g.peak_mb, '') +
        ' · vertices ' +
        fmt(g.vertices, '') +
        ' / ' +
        fmt(g.vertex_cap, '') +
        ' · pressure ' +
        g.pressure +
        ' · quality step ' +
        g.quality +
        ' · evicted ' +
        g.evicted_items +
        ' items',
    )
  for (const n of r.notes ?? []) out.push('Note · ' + n)
  return out.join('\n')
}

// Reduce governor.stats() to the numbers a result keeps.
export function governorSummary(s) {
  if (!s) return null
  const mb = (b) => round((b ?? 0) / 1048576, 1)
  return {
    tier: s.tier,
    used_mb: mb(s.total?.used),
    budget_mb: s.total?.budget == null || !Number.isFinite(s.total.budget) ? null : mb(s.total.budget),
    peak_mb: mb(s.total?.peak),
    vertices: s.vertices?.used ?? null,
    vertex_cap: s.vertices?.cap ?? null,
    pressure: s.pressure?.level ?? null,
    quality: s.pressure?.quality ?? 0,
    evicted_items: s.evictions?.items ?? 0,
    evicted_mb: mb(s.evictions?.bytes),
    pools: Object.fromEntries(
      Object.entries(s.pools ?? {}).map(([id, p]) => [
        id,
        { kind: p.kind, mb: mb(p.bytes), vertices: p.vertices ?? 0 },
      ]),
    ),
  }
}

const key = (r) => r.scenario + (r.variant ? ' [' + r.variant + ']' : '')

/** A markdown table: one row per scenario run. */
export function markdownTable(results) {
  const head =
    '| Scenario | Frames | Render | Frame median | Frame p95 | Frame max | >11.1 ms | >13.9 ms | CPU work p95 | GPU submit median | GPU submit p95 | GPU fields median | Draws | Vertices | Governor vertices |'
  const sep = '|' + ' --- |'.repeat(15)
  const rows = results.map((r) => {
    const m = r.metrics ?? {}
    const f = m.frame_ms
    // Too few frames: no time is shown (a median of 3 frames is noise, not a number).
    const cell = (s, k, unit = 'ms') => (r.too_few && unit === 'ms' ? '–' : fmt(s?.[k], unit))
    return (
      '| ' +
      [
        key(r),
        (r.frames ?? f?.n ?? 0) + (r.too_few ? ' TOO FEW (<' + r.min_frames + ')' : ''),
        r.render ? r.render.width + '×' + r.render.height + (r.render.economy ? ' Lite' : '') : '–',
        cell(f, 'median'),
        cell(f, 'p95'),
        cell(f, 'max'),
        f && !r.too_few ? f.over11 + '/' + f.n : '–',
        f && !r.too_few ? f.over14 + '/' + f.n : '–',
        cell(m.work_ms, 'p95'),
        cell(m.gpu_submit_ms, 'median'),
        cell(m.gpu_submit_ms, 'p95'),
        cell(m.gpu_fields_ms, 'median'),
        cell(m.draws, 'median', ''),
        cell(m.vertices, 'median', ''),
        r.governor?.vertices == null ? '–' : fmt(r.governor.vertices, ''),
      ].join(' | ') +
      ' |'
    )
  })
  return [head, sep, ...rows].join('\n')
}

// What compare() checks, and which way is worse. `min` is the smallest
// absolute change that counts (ms or count), so noise near zero is not flagged.
export const COMPARED = [
  { metric: 'frame_ms', stat: 'median', min: 0.5 },
  { metric: 'frame_ms', stat: 'p95', min: 0.5 },
  { metric: 'work_ms', stat: 'p95', min: 0.5 },
  { metric: 'gpu_submit_ms', stat: 'median', min: 0.5 },
  { metric: 'gpu_submit_ms', stat: 'p95', min: 0.5 },
  { metric: 'gpu_fields_ms', stat: 'median', min: 0.5 },
  { metric: 'draws', stat: 'median', min: 1 },
  { metric: 'vertices', stat: 'median', min: 1 },
]

/**
 * Compare two result sets (arrays of results, or files with .results).
 * A regression: the new value is higher by more than `threshold` (a fraction)
 * and by more than the metric's minimum. Returns rows and the regressions.
 */
export function compareResults(before, after, { threshold = 0.1 } = {}) {
  const list = (x) => (Array.isArray(x) ? x : (x?.results ?? []))
  const old = new Map(list(before).map((r) => [key(r), r]))
  const rows = [],
    regressions = [],
    missing = []
  for (const r of list(after)) {
    const a = old.get(key(r))
    if (a?.too_few || r.too_few) {
      old.delete(key(r))
      missing.push({ scenario: key(r), in: a?.too_few ? 'before (too few frames)' : 'after (too few frames)' })
      continue
    }
    if (!a) {
      missing.push({ scenario: key(r), in: 'before' })
      continue
    }
    old.delete(key(r))
    for (const { metric, stat, min } of COMPARED) {
      const x = a.metrics?.[metric]?.[stat],
        y = r.metrics?.[metric]?.[stat]
      if (x == null || y == null) continue
      const delta = y - x
      const ratio = x > 0 ? delta / x : y > 0 ? Infinity : 0
      const row = {
        scenario: key(r),
        metric,
        stat,
        before: x,
        after: y,
        delta: round(delta, 3),
        ratio: round(ratio, 4),
      }
      row.regression = delta > min && ratio > threshold
      row.improvement = -delta > min && -ratio > threshold
      rows.push(row)
      if (row.regression) regressions.push(row)
    }
  }
  for (const k of old.keys()) missing.push({ scenario: k, in: 'after' })
  return { threshold, rows, regressions, missing }
}

export function compareMarkdown(c) {
  const pct = (v) => (v === Infinity ? '+∞' : (v >= 0 ? '+' : '') + (v * 100).toFixed(1) + '%')
  const out = [
    '| Scenario | Metric | Before | After | Change | Flag |',
    '| --- | --- | --- | --- | --- | --- |',
    ...c.rows.map(
      (r) =>
        '| ' +
        [
          r.scenario,
          r.metric + ' ' + r.stat,
          fmt(r.before, r.metric.endsWith('_ms') ? 'ms' : ''),
          fmt(r.after, r.metric.endsWith('_ms') ? 'ms' : ''),
          pct(r.ratio),
          r.regression ? 'REGRESSION' : r.improvement ? 'better' : '',
        ].join(' | ') +
        ' |',
    ),
  ]
  out.push(
    '',
    c.regressions.length
      ? c.regressions.length + ' regression(s) over ' + Math.round(c.threshold * 100) + '%.'
      : 'No regression over ' + Math.round(c.threshold * 100) + '%.',
  )
  for (const m of c.missing) out.push('Only in one file (missing in ' + m.in + '): ' + m.scenario)
  return out.join('\n')
}

// Interleaved A/B (result.ab, ?benchab=): the metrics that compare, B over A.
export const AB_METRICS = ['frame_ms', 'work_ms', 'gpu_submit_ms', 'gpu_scene_ms', 'gpu_fields_ms', 'gpu_after_ms', 'draws', 'vertices']

/** Rows of an A/B result: metric, A and B median and p95 with n, and B / A of the medians. */
export function abRows(r) {
  const out = []
  for (const metric of AB_METRICS) {
    const a = r.ab?.a?.metrics?.[metric],
      b = r.ab?.b?.metrics?.[metric]
    if (!a || !b) continue
    out.push({ metric, a, b, ratio: a.median > 0 ? round(b.median / a.median, 3) : null })
  }
  return out
}

export function abText(r) {
  const lines = ['A/B interleaved · switch ' + r.ab.toggle + ' (A off, B on) · blocks of ' + r.ab.block + ' frames, first ' + r.ab.settle + ' dropped']
  for (const { metric, a, b, ratio } of abRows(r)) {
    const unit = metric.endsWith('_ms') ? 'ms' : ''
    lines.push(
      metric +
        ' · A median ' + fmt(a.median, unit) + ' p95 ' + fmt(a.p95, unit) + ' (n ' + a.n + ')' +
        ' · B median ' + fmt(b.median, unit) + ' p95 ' + fmt(b.p95, unit) + ' (n ' + b.n + ')' +
        (ratio == null ? '' : ' · B/A ' + ratio.toFixed(2)),
    )
  }
  return lines.join('\n')
}

/** A markdown table of the A/B results in a list (those with result.ab). */
export function abTable(results) {
  const rows = []
  for (const r of results)
    for (const { metric, a, b, ratio } of abRows(r)) {
      const unit = metric.endsWith('_ms') ? 'ms' : ''
      const few = r.too_few && unit
      rows.push(
        '| ' +
          [
            key(r) + ' · ' + r.ab.toggle,
            metric,
            few ? '–' : fmt(a.median, unit),
            few ? '–' : fmt(a.p95, unit),
            a.n,
            few ? '–' : fmt(b.median, unit),
            few ? '–' : fmt(b.p95, unit),
            b.n,
            few || ratio == null ? '–' : ratio.toFixed(2),
          ].join(' | ') +
          ' |',
      )
    }
  if (!rows.length) return ''
  return ['| Scenario · switch | Metric | A median | A p95 | A n | B median | B p95 | B n | B/A median |', '|' + ' --- |'.repeat(9), ...rows].join('\n')
}
