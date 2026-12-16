// Frame budgets per device tier: the one place for them. The governor (governor.js: the drawn-triangle
// budget it keeps) and the bench (scripts/bench.mjs --census and --gate) read this file.
// Every number has a source: [docs] Meta's Quest guide (the quest-webxr skill, section 2, vendored
// hz-iwsdk-webxr skill), [measured] our census (docs/performance-audit-20261215.md, software renderer
// counts), or [estimate] (a judgement, said as such; replace it when a device report comes in).
// Counts here are per view (one eye in a headset, the page on a phone or computer) and per frame.
// Per-pixel numbers are divided by the view's pixels, so they do not depend on the render size.

/**
 * Tiers: quest (Quest 3 browser, one eye), phone (a mid phone), desktop (a computer with a GPU).
 * Keys checked by the gate (checkCensus) are those of censusRow; the others are for the governor and the docs.
 */
export const BUDGETS = {
  quest: {
    label: 'Quest 3 browser, per eye',
    hz: 90, // [docs] updateTargetFrameRate(90); 72 is the browser's default
    frameMs: 11.1, // [docs] 11.1 ms at 90 Hz, 13.9 at 72
    cpuMs: 5, // [estimate] main-thread JS per frame; the XR compositor and the browser need the rest
    view: [1100, 1100], // EYE_CAP (quest-xr.js), the longest eye side
    draws: 120, // [docs] "under 100-120 on Quest 3"; every pass of a view
    triangles: 750_000, // [docs] "under 750K per eye"
    governorTriangles: 600_000, // the drawn budget the governor keeps (p90), a margin under 750K [measured, draw-calls doc s9]
    passes: 8, // [estimate] render passes per view: each one is a tile load and store on Adreno
    pixelPasses: 5, // [estimate] the sum of pass areas over the view area (bandwidth)
    // [estimate] full-screen triangles (no vertex buffer, draw(3)) times their pass area over the view area: every
    // pixel runs that fragment shader. gpu-lucid.js draws each Lucid field mesh this way (a box test, then discard).
    screenPx: 6,
    shadowMTexels: 1, // the sun's shadow map: 1024 x 1024 on the quest and phone tiers (gpu-shadow.js), drawn at most every frame
    fieldFragmentsPx: 1.5, // [measured] SDF proxy fragments per view pixel (overdraw of the field boxes)
    fieldStepsPx: 12, // [measured] march steps per view pixel
    shapeEvalsPx: 150, // [measured] steps x shapes of the region, per view pixel (the ALU proxy)
    uploadKB: 512, // [estimate] queue.writeBuffer and writeTexture per frame
    readbacks: 2, // [estimate] mapAsync per frame (each one a sync point); ?offscreen adds one
    governorMB: 320, // the governor's quest tier total (streamed pools) [guess, governor doc]
    textureMB: 256, // [docs] "keep total texture memory under 256 MB"
    heapMB: 400, // [estimate] the JS heap
    allocKB: 256, // [estimate] JS allocated per frame (reported, not gated: sampled)
    planarMirror: false, // the water samples the sky cube: a mirror pass draws the scene a second time
  },
  phone: {
    label: 'phone, the page',
    hz: 60,
    frameMs: 16.7,
    cpuMs: 8,
    view: [1170, 2532],
    draws: 200, // [estimate] mobile GPUs: a few hundred draws
    triangles: 750_000, // [estimate] as the Quest per view
    // [measured] census 2026-12-16, cw-street at the phone tier without the mirror: 794K drawn (main pass 713-750K) with
    // no drawn budget; the governor now holds the phone tiers to 600K as the Quest (governor.js TIERS)
    governorTriangles: 600_000,
    passes: 8,
    pixelPasses: 5,
    screenPx: 6,
    shadowMTexels: 1,
    fieldFragmentsPx: 1.5,
    fieldStepsPx: 12,
    shapeEvalsPx: 150,
    uploadKB: 512,
    readbacks: 2,
    governorMB: 300,
    textureMB: 256,
    heapMB: 400,
    allocKB: 256,
    // [measured] census 2026-12-16, cw-street: the mirror pass drew 574K triangles and 44 draws, as many as the
    // main pass (1.18M a frame, over 750K); the quest tier never had it
    planarMirror: false,
  },
  desktop: {
    label: 'computer with a GPU, the page',
    hz: 60,
    frameMs: 16.7,
    cpuMs: 8,
    view: [1920, 1080],
    draws: 1000, // [estimate]
    triangles: 4_000_000, // [estimate]
    governorTriangles: null,
    passes: 14,
    pixelPasses: 12,
    screenPx: 16,
    shadowMTexels: 4, // 2048 x 2048
    fieldFragmentsPx: 4,
    fieldStepsPx: 60,
    shapeEvalsPx: 800,
    uploadKB: 2048,
    readbacks: 3,
    governorMB: 700,
    textureMB: 1024,
    heapMB: 800,
    allocKB: 1024,
    planarMirror: true,
  },
}

/** The budget tier of a governor tier (governor.js TIERS): headset, phones, or a computer or tablet. */
export function budgetTier(tier) {
  if (tier === 'quest') return 'quest'
  if (/phone/.test(tier ?? '')) return 'phone'
  return 'desktop'
}
/** The budgets of a governor tier. */
export const budgetsOf = (tier) => BUDGETS[budgetTier(tier)]

/** Row key -> budget key, for the gate. */
export const GATED = {
  draws: 'draws',
  triangles: 'triangles',
  passes: 'passes',
  pixel_passes: 'pixelPasses',
  screen_px: 'screenPx',
  shadow_mtexels: 'shadowMTexels',
  field_fragments_px: 'fieldFragmentsPx',
  field_steps_px: 'fieldStepsPx',
  shape_evals_px: 'shapeEvalsPx',
  upload_kb: 'uploadKB',
  readbacks: 'readbacks',
  governor_mb: 'governorMB',
  texture_mb: 'textureMB',
  heap_mb: 'heapMB',
}

/**
 * Known excesses: a scenario that is over a budget today, with the ceiling it must not pass (the census
 * value of the day plus a margin) and why. The gate fails above the ceiling, so it catches a regression
 * without hiding the debt; remove an entry when the scenario is under budget.
 * { '<scenario>/<tier>': { <row key>: { ceiling, why } } }
 */
export const KNOWN_OVER = {
  // census 2026-12-16 (docs/performance-audit-20261215.md, section 4): merged street batches re-pack and re-upload
  // their visible instances whenever the eye moves (gpu-mesh.js instances, cullInstances), 1260-1976 KB a frame.
  'cw-street/quest': {
    upload_kb: { ceiling: 2600, why: 'instance re-upload of culled street batches on each eye move' },
    // fully streamed (census waits until quiet): 786K drawn with the governor's drawn scale at its limit (6); the
    // layers it does not scale are in view with up to 234K (characters), 164K (buildings), 144K (wharfDetail), 119K (gap)
    triangles: { ceiling: 850_000, why: 'street view: layers outside the drawn controller (characters, buildings, wharf detail)' },
  },
  'moglob-aerial/quest': { upload_kb: { ceiling: 1100, why: 'instance re-upload of culled street batches; 762 KB fully streamed' } },
  'rooftop-stand/quest': { upload_kb: { ceiling: 1500, why: 'instance re-upload of culled street batches; 1014 KB' } },
  // the fox coats: about 8,000 fur Gaussians each rebuilt and uploaded every frame (spar-coat.js, gpu-splats.js); 967 KB
  'fox-fight/quest': { upload_kb: { ceiling: 1400, why: 'animated fur Gaussians re-uploaded every frame' } },
}

const r2 = (x) => Math.round(x * 100) / 100

/** The gate's row of one census result (scripts/bench-census.mjs): medians of the counted frames. */
export function censusRow(result) {
  const g = result.gpu ?? {}
  const p = result.page ?? {}
  const [w, h] = result.canvas ?? [1, 1]
  const px = w * h || 1
  const f = p.field
  const m = (k) => g[k]?.median ?? 0
  return {
    passes: m('passes'),
    pixel_passes: r2(m('pixel_passes')),
    draws: m('draws'),
    main_draws: m('main_draws'),
    triangles: m('triangles'),
    main_triangles: m('main_triangles'),
    fullscreen_passes: m('fullscreen_passes'),
    screen_draws: m('screen_draws'),
    screen_px: r2(m('screen_px')),
    shadow_mtexels: r2(m('shadow_mtexels')),
    depth_only_passes: m('depth_only_passes'),
    compute_passes: m('compute_passes'),
    field_batches: f?.batches ?? 0,
    field_instances: f?.instances ?? 0,
    lucid_fields: p.lucid_fields?.visible ?? 0,
    field_fragments_px: f ? r2(f.invoked / px) : 0,
    field_steps_px: f ? r2(f.steps / px) : 0,
    shape_evals_px: f ? r2(f.shape_evals / px) : 0,
    upload_kb: Math.round(m('upload_bytes') / 1024),
    // ?offscreen (headless) maps one output buffer a frame; a device does not.
    readbacks: Math.max(0, m('readbacks') - 1),
    governor_mb: p.governor?.used_mb ?? 0,
    heap_mb: p.heap_mb ?? 0,
    texture_mb: result.gpu_memory?.texture_mb ?? 0,
    buffer_mb: result.gpu_memory?.buffer_mb ?? 0,
    half_fields: !!p.half_fields,
    cpu_ms: result.cpu ? r2(Object.entries(result.cpu.systems).filter(([k]) => !k.startsWith('(')).reduce((t, [, v]) => t + v, 0)) : null,
    alloc_kb: result.alloc?.kb_per_frame ?? null,
  }
}

/** Over-budget keys of a census result at a tier: [{ key, value, budget, known, fail }]. fail: over the budget and any known ceiling. */
export function checkCensus(result, tier, known = KNOWN_OVER) {
  const B = BUDGETS[tier]
  if (!B) return { over: [], fail: [] }
  const row = result.row ?? censusRow(result)
  const allow = known[result.scenario + '/' + tier] ?? {}
  const over = []
  for (const [k, b] of Object.entries(GATED)) {
    const budget = B[b]
    const value = row[k]
    if (budget == null || value == null || !(value > budget)) continue
    const a = allow[k]
    over.push({ key: k, value, budget, known: a ? a.why : null, ceiling: a?.ceiling ?? null, fail: !a || value > a.ceiling })
  }
  // Half-resolution fields are part of the quest and phone tiers (field-upsample.js): a field scene without them fails.
  if ((tier === 'quest' || tier === 'phone') && row.field_batches > 0 && !row.half_fields)
    over.push({ key: 'half_fields', value: false, budget: true, known: null, ceiling: null, fail: true })
  return { over, fail: over.filter((o) => o.fail) }
}
