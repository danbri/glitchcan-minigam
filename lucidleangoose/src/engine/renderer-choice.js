// Which renderer draws the page, and why: WebGPU (field-gpu.js) first, WebGL2 (gl-stage.js) when WebGPU cannot
// start or is lost for good, none when neither starts. The status is read-only data for the world tools
// (get_view.renderer, list_worlds.renderer), window.lucidGoose.renderer and the stats line.
// Design and measurements: docs/webgl2-fallback-20261215.md.

/** ?renderer=webgl2 (or #...?renderer=webgl2) forces the WebGL2 path; ?renderer=webgpu forbids the fallback. */
export function rendererPreference(search = '', hash = '') {
  const read = (q) => new URLSearchParams(q).get('renderer')
  const v = read(search) ?? read(String(hash).split('?')[1] ?? '')
  return v === 'webgl2' || v === 'webgpu' ? v : 'auto'
}

export function createRendererStatus() {
  const state = {
    active: 'none',
    reason: 'not started yet',
    fallback: false,
    failed: false,
    adapter: null,
    software: null,
    missing: [],
    lost: 0,
    recovered: 0,
    history: [],
  }
  return {
    set(active, fields = {}) {
      Object.assign(state, { failed: false, fallback: false, missing: [], ...fields, active })
      state.history.push({ at: new Date().toISOString(), active, reason: state.reason })
      if (state.history.length > 8) state.history.shift()
    },
    lostOnce() {
      state.lost++
      state.lastLost = Date.now()
    },
    get state() {
      return state
    },
    /** A plain copy for tools: never a live object. */
    snapshot() {
      return JSON.parse(JSON.stringify(state))
    },
  }
}

const message = (e) => String(e?.message || e || 'unknown error')

/**
 * Start a stage. `webgpu()` and `webgl2(reason)` return stages (or reject). `prefer`: auto, webgpu or webgl2;
 * `why`: the reason when the caller chose webgl2 (a repeated device loss).
 * Resolves with the stage; rejects when no renderer starts (status active 'none', failed true).
 */
export async function startStage({ webgpu, webgl2, prefer = 'auto', status, log = console.info, why = null }) {
  let reason = why ?? (prefer === 'webgl2' ? 'WebGL2 requested with ?renderer=webgl2' : '')
  if (prefer !== 'webgl2') {
    try {
      const stage = await webgpu()
      status?.set('webgpu', {
        reason: stage.software ? 'WebGPU on a software adapter' : 'WebGPU adapter and device started',
        adapter: stage.adapter ?? null,
        software: !!stage.software,
      })
      return stage
    } catch (e) {
      reason = 'WebGPU did not start: ' + message(e)
      if (prefer === 'webgpu') {
        status?.set('none', { reason: reason + ' (WebGL2 fallback off: ?renderer=webgpu)', failed: true })
        throw e
      }
    }
  }
  try {
    const stage = await webgl2(reason)
    status?.set('webgl2', {
      reason,
      fallback: prefer !== 'webgl2' || !!why,
      adapter: stage.adapter ?? null,
      software: !!stage.software,
      missing: stage.missing ?? [],
    })
    log?.('[Lucid Goose] renderer: WebGL2 (lossy). ' + reason + '. Not drawn: ' + (stage.missing ?? []).join('; '))
    return stage
  } catch (e) {
    const why = (reason ? reason + '; ' : '') + 'WebGL2 did not start: ' + message(e)
    status?.set('none', { reason: why, failed: true })
    throw Error('No renderer could start. ' + why)
  }
}
