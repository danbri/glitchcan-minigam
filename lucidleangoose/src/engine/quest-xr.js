// Headset settings and budgets for Meta Quest in the Quest Browser.
// Pure functions: no DOM and no WebXR objects are needed to call them.
// Numbers, sources and what is measured: skills/quest-webxr/SKILL.md.

// From the Meta IWSDK skill (meta-quest/agentic-tools 6034684,
// skills/hz-iwsdk-webxr: SKILL.md "Gotchas" and references/performance-tips.md).
// Not measured in this project.
export const QUEST = {
  draws: 120, // "under 100-120 on Quest 3"
  trianglesPerEye: 750_000, // "Triangle count under 750K per eye"
  textureMB: 256, // "keep total texture memory under 256 MB"
  textureSide: 2048, // "Avoid textures larger than 2048x2048"
  defaultHz: 72, // "Quest Browser defaults to 72 Hz for WebXR sessions"
  targetHz: 90, // "request a higher framerate via xrSession.updateTargetFrameRate(90)"
}

const params = (search) => new URLSearchParams(search ?? '')

/**
 * The longest side of a rendered eye, in pixels, on the copy and WebGPU layer paths (never more than 75 % of the
 * layer's viewport). The headset test (src/bench/headset.js) also measures a larger cap, so that the owner's report
 * says whether a sharper eye fits the frame budget. docs/quest-perf-20261215.md.
 */
export const EYE_CAP = 1100

/**
 * The frame rate to request with XRSession.updateTargetFrameRate, or null.
 * ?xrhz=<n> asks for n (only if the session lists it); ?xrhz=native or off
 * leaves the browser's rate. Default: 90 Hz when the session supports it.
 */
export function frameRateChoice(supported, current, search) {
  const value = params(search).get('xrhz')
  if (value === 'native' || value === 'off') return null
  const list = Array.from(supported ?? []).filter(Number.isFinite)
  if (!list.length) return null
  const asked = value == null || value === '' ? QUEST.targetHz : Number(value)
  if (!Number.isFinite(asked) || !list.includes(asked)) return null
  return asked === current ? null : asked
}

/**
 * Fixed foveation for the XR layer (0 = none, 1 = most), or null to leave it.
 * ?xrfov=<0..1>, ?xrfov=off (0). Default 0.4 on a headset, as before.
 * Our WebGPU scene work is not foveated by this; only the compositor layer is.
 */
export function foveationChoice(search, headset) {
  const value = params(search).get('xrfov')
  if (value === 'off') return 0
  if (value != null && value !== '') {
    const n = Number(value)
    if (Number.isFinite(n)) return Math.min(1, Math.max(0, n))
  }
  return headset ? 0.4 : null
}

/**
 * Whether to ask the WebGPU adapter for xrCompatible: true (before any session exists): whenever the browser has
 * WebXR and the WebXR/WebGPU binding. Quest Browser 156 lists WebGPU in WebXR. No URL option: feature detection.
 */
export function wantsXRAdapter(env = globalThis) {
  return !!env.navigator?.xr && typeof env.XRGPUBinding === 'function'
}

/**
 * Which presentation path to try when entering the headset, by feature detection.
 * 'gpu': ask for the 'webgpu' session feature and use XRGPUBinding (xr-gpu-layer.js), where the browser has it.
 * 'copy': the WebGPU-to-WebGL copy path (rook-present.js), the fallback.
 * `failed` is the message of an earlier failure of the GPU path in this tab: the copy path for the rest of the tab.
 */
export function chooseXRPath({ hasXR, hasBinding, xrCompatible, failed = '' }) {
  if (!hasXR) return { path: 'copy', why: 'no navigator.xr' }
  if (!hasBinding) return { path: 'copy', why: 'no XRGPUBinding in this browser' }
  if (!xrCompatible) return { path: 'copy', why: 'the WebGPU adapter is not xrCompatible' }
  if (failed) return { path: 'copy', why: 'the WebGPU layer failed earlier in this tab: ' + failed }
  return { path: 'gpu', why: 'XRGPUBinding detected' }
}

/**
 * After requestSession with 'webgpu' as an optional feature: true if the
 * session is WebGPU-compatible, false if not, null if the browser does not
 * report enabledFeatures (then XRGPUBinding's constructor decides).
 */
export function sessionUsesWebGPU(session) {
  const features = session?.enabledFeatures
  if (features == null) return null
  return Array.from(features).includes('webgpu')
}

/**
 * Projection matrices of a WebGPU-compatible session use clip depth [0, 1]
 * (WebXR/WebGPU Binding ED, "WebGPU-compatible session"). The engine expects
 * the WebGL convention [-1, 1] (rook-xr.js eye()). z_gl = 2 z_01 - w.
 */
export function glProjection(matrix) {
  const out = new Float32Array(matrix)
  for (let i = 2; i < 16; i += 4) out[i] = 2 * matrix[i] - matrix[i + 1]
  return out
}

const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'k' : String(Math.round(n)))

/**
 * Warnings against the Quest numbers. `counts` holds per-eye values
 * (median or p95 of draws and triangles); textureMB is optional.
 */
export function budgetWarnings({ draws, triangles, textureMB } = {}) {
  const out = []
  if (draws > QUEST.draws) out.push('draws ' + Math.round(draws) + ' > ' + QUEST.draws)
  if (triangles > QUEST.trianglesPerEye)
    out.push('triangles/eye ' + fmt(triangles) + ' > ' + fmt(QUEST.trianglesPerEye))
  if (textureMB > QUEST.textureMB) out.push('textures ' + Math.round(textureMB) + ' MB > ' + QUEST.textureMB + ' MB')
  return out
}

export const shortCount = fmt
