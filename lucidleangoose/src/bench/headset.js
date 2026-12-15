// The one-tap headset test: ?bench=headset (src/bench/api.js). On a Quest: tap "Start headset test", put the
// headset on, wait about two minutes. The page enters stereo VR, visits a fixed list of scenes at two eye sizes,
// samples every XR callback and the GPU timestamps of each pass, leaves VR and shows a short report with a Copy
// button. How the owner runs it and what each column means: skills/quest-webxr/SKILL.md, section 7, and
// docs/quest-perf-20261215.md. Nothing here runs unless ?bench=headset is in the address.
import { summarize } from './stats.js'
import { peekGovernor } from '../engine/governor.js'

/** The tour: scene (headset menu id), longest eye side in pixels (quest-xr.js EYE_CAP is 1100), seconds measured. */
export const TOUR = [
  { id: 'dragon', cap: 1100, hold_s: 10 },
  { id: 'dragon', cap: 1440, hold_s: 10 },
  { id: 'patrol', cap: 1100, hold_s: 10 },
  { id: 'patrol', cap: 1440, hold_s: 10 },
  { id: 'london', cap: 1100, hold_s: 10 },
  { id: 'london', cap: 1440, hold_s: 10 },
]
export const WARM_S = 3
export const VERSION = 1

/**
 * XR callback times (ms) to frame statistics. hz: the session's rate (null: the median interval is the period).
 * dropped: the callbacks the page missed, an interval of k periods (k >= 1.5) counts k - 1.
 */
export function frameStats(times, hz) {
  const intervals = []
  for (let i = 1; i < times.length; i++) intervals.push(times[i] - times[i - 1])
  const s = summarize(intervals)
  if (!s) return { n: 0, dropped: 0, period: null }
  const period = hz ? 1000 / hz : s.median
  let dropped = 0
  for (const v of intervals) if (v >= 1.5 * period) dropped += Math.round(v / period) - 1
  return { n: intervals.length, median: s.median, p95: s.p95, max: s.max, dropped, period }
}

const f1 = (v) => (v == null || !Number.isFinite(v) ? '-' : v >= 100 ? v.toFixed(0) : v.toFixed(1))
const pair = (s) => (s ? f1(s.median) + '/' + f1(s.p95) : '-')

/** The report as text: a header, then one line per step. */
export function reportText(r) {
  const lines = [
    'Lucid Goose headset test v' + VERSION + ' · ' + r.when,
    r.agent,
    r.device,
    'XR' + (r.settings || ' · no session settings'),
    'step scene cap eye_px Hz frames dropped xr_ms(p50/p95,max) scene_fps reproj | GPU_ms p50/p95: eye_pair submit before_fields fields after | CPU_ms: encode upload | draws tris/eye',
  ]
  r.steps.forEach((s, i) => {
    const t = s.timing
    lines.push(
      [
        i + 1,
        s.id,
        s.cap,
        s.eye,
        s.hz ?? '-',
        s.frames.n,
        s.frames.dropped,
        pair(s.frames) + ',' + f1(s.frames.max),
        s.sceneFps,
        s.reprojects,
        '|',
        pair(t.pair),
        pair(t.submit),
        pair(t.scene),
        pair(t.fields),
        pair(t.after),
        '|',
        pair(t.encode),
        pair(t.uploadPair ?? t.upload),
        '|',
        t.draws ? Math.round(t.draws.median) : '-',
        t.triangles ? Math.round(t.triangles.median / 1000) + 'k' : '-',
      ].join(' '),
    )
  })
  if (r.error) lines.push('Error: ' + r.error)
  return lines.join('\n')
}

const sleep = (ms) => new Promise((f) => setTimeout(f, ms))

function panel() {
  let box = document.getElementById('bench-panel')
  if (box) return box
  box = document.createElement('section')
  box.id = 'bench-panel'
  box.setAttribute('aria-live', 'polite')
  box.style.cssText =
    'position:fixed;z-index:9999;top:8px;left:50%;transform:translateX(-50%);max-width:min(96vw,760px);max-height:80vh;overflow:auto;' +
    'background:rgba(8,12,22,.94);color:#e8eef8;font:15px/1.45 ui-monospace,monospace;padding:12px 14px;border-radius:8px'
  document.body.append(box)
  return box
}
function button(label, onclick) {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = label
  b.style.cssText = 'font:inherit;margin:8px 8px 0 0;padding:12px 18px;border-radius:8px;border:1px solid #5a6b8c;background:#1b3a70;color:#fff'
  b.onclick = onclick
  return b
}
function text(t) {
  return Object.assign(document.createElement('p'), { textContent: t, style: 'margin:4px 0' })
}

function timingOf(player) {
  const c = player.stage?.timing?.channel('headset')
  if (!c) return {}
  const out = {}
  for (const k of ['pair', 'submit', 'scene', 'fields', 'after', 'encode', 'upload', 'uploadPair', 'draws', 'triangles']) out[k] = c[k].summary()
  return out
}

/** Show the start panel; the tour runs inside the XR session that the button opens. */
export function start(player, { tour = TOUR } = {}) {
  const box = panel()
  const state = { status: 'idle', result: null, text: '' }
  const result = { when: '', agent: navigator.userAgent, device: '', settings: '', steps: [], error: '' }
  let times = [],
    started = false,
    done = null
  function show(report) {
    const pre = Object.assign(document.createElement('pre'), { textContent: report, style: 'white-space:pre-wrap;margin:0;font-size:12px' })
    const area = document.createElement('textarea')
    area.hidden = true
    area.style.cssText = 'width:100%;height:10em;margin-top:6px'
    const copy = button('Copy report', async () => {
      try {
        await navigator.clipboard.writeText(report)
        copy.textContent = 'Copied'
      } catch {
        area.value = report
        area.hidden = false
        area.select()
        copy.textContent = 'Select and copy the text below'
      }
    })
    box.replaceChildren(text('Headset test done. Paste the report into a message.'), copy, button('Run again', () => location.reload()), area, pre)
  }
  async function run(xr) {
    state.status = 'running'
    try {
      for (const step of tour) {
        if (!player.xr) throw Error('The VR session ended during the test.')
        if (xr.menu.items[xr.menu.current]?.id !== step.id) await xr.visitId(step.id)
        xr.setEyeCap(step.cap)
        await sleep(WARM_S * 1000)
        player.stage?.timing?.reset('headset')
        const before = { renders: xr.stats.renders, reprojects: xr.stats.reprojects }
        times = []
        await sleep(step.hold_s * 1000)
        const sample = times
        times = null
        result.steps.push({
          id: step.id,
          cap: step.cap,
          eye: xr.stats.width ? xr.stats.width + 'x' + xr.stats.height : '-',
          hz: xr.frameRate,
          frames: frameStats(sample, xr.frameRate),
          sceneFps: Math.round(((xr.stats.renders - before.renders) * 1000) / (step.hold_s * 1000)),
          reprojects: xr.stats.reprojects - before.reprojects,
          timing: timingOf(player),
        })
        result.settings = xr.settings
      }
    } catch (e) {
      result.error = String(e?.message ?? e)
    }
    state.status = 'done'
    xr.exit()
  }
  player.xrProbe = {
    frame(ms, presented, xr, loading) {
      if (!started) {
        started = true
        const s = player.stage
        result.when = new Date().toISOString()
        result.device =
          'Adapter ' + (s?.adapter || '?') + ' · tier ' + (peekGovernor()?.stats().tier ?? '?') + ' · scene target ' +
          (s?.scene?.format ?? '?') + ' · SDF ' + (s?.fieldMode ?? '?') + (s?.halfFields ? ', half resolution' : ', full resolution') +
          ' · GPU timestamps ' + (s?.timing?.gpu ? 'on' : 'not available')
        run(xr)
      }
      if (times && !loading) times.push(ms)
    },
    end() {
      if (done) return
      done = true
      player.xrProbe = null
      const report = reportText(result)
      state.result = result
      state.text = report
      state.status = 'done'
      show(report)
    },
  }
  const seconds = tour.reduce((t, s) => t + s.hold_s + WARM_S, 0)
  box.replaceChildren(
    text('Headset test: ' + tour.length + ' steps, about ' + Math.round(seconds / 10) * 10 + ' s plus scene loading.'),
    text('Tap Start, put the headset on and keep still, looking ahead. The page leaves VR by itself at the end.'),
    button('Start headset test', () => {
      const mode = document.querySelector('#xr-mode')
      if (mode) mode.value = 'stereo'
      const vr = document.querySelector('#world-xr')
      if (!vr || vr.hidden) {
        box.append(text('No VR here: open this page in the Quest Browser.'))
        return
      }
      box.replaceChildren(text('Running. Leave the headset on until it leaves VR.'))
      vr.click()
    }),
    button('Close', () => {
      player.xrProbe = null
      box.remove()
    }),
  )
  return state
}
