// Frame timing for the performance report and the headset menu.
// GPU spans use 'timestamp-query' when the adapter has it; with no such
// feature, every GPU method is a no-op and no query objects exist.
// CPU spans (encode, eye upload, queue wait) cost two performance.now() calls.
// What each number means: docs/quest-profiling-20261214.md.
// Draw and triangle counts per submission (one eye in stereo): draw-count.js;
// warnings against the Quest numbers: quest-xr.js.
import { budgetWarnings, shortCount } from './quest-xr.js'

const WINDOW = 300
const SLOTS = 6
// Timestamp indices for one scene submission.
const SUBMIT = 0,
  COUNT = 8
export const SCENE = 2,
  FIELDS = 4,
  AFTER = 6

export function rolling(size = WINDOW) {
  const values = new Float64Array(size)
  let n = 0,
    next = 0,
    total = 0,
    over11 = 0,
    over14 = 0
  return {
    add(v) {
      if (!Number.isFinite(v) || v < 0) return
      values[next] = v
      next = (next + 1) % size
      n = Math.min(size, n + 1)
      total++
      if (v > 11.1) over11++
      if (v > 13.9) over14++
    },
    summary() {
      if (!n) return null
      const sorted = Array.from(values.subarray(0, n)).sort((a, b) => a - b)
      const at = (q) => sorted[Math.min(n - 1, Math.floor(q * (n - 1) + 0.5))]
      return { n, total, median: at(0.5), p95: at(0.95), max: sorted[n - 1], over11, over14 }
    },
    reset() {
      n = next = total = over11 = over14 = 0
    },
  }
}

const ms = (v) => (v >= 10 ? v.toFixed(1) : v.toFixed(2))
function countLine(label, s) {
  if (!s) return null
  return label + ' · median ' + shortCount(s.median) + ' · p95 ' + shortCount(s.p95) + ' · max ' + shortCount(s.max) + ' (last ' + s.n + ')'
}
/** Quest warnings from a channel's p95 counts (quest-xr.js QUEST). */
export function channelWarnings(c) {
  if (!c) return []
  return budgetWarnings({ draws: c.draws.summary()?.p95, triangles: c.triangles.summary()?.p95 })
}
export function describe(label, s, counts = false) {
  if (!s) return null
  return (
    label +
    ' · median ' +
    ms(s.median) +
    ' · p95 ' +
    ms(s.p95) +
    ' · max ' +
    ms(s.max) +
    ' ms (last ' +
    s.n +
    ')' +
    (counts
      ? ' · over 11.1 ms: ' + s.over11 + '/' + s.total + ' · over 13.9 ms: ' + s.over14 + '/' + s.total
      : '')
  )
}

export function frameTiming(device, { split = false } = {}) {
  const gpu = !!device.features?.has?.('timestamp-query')
  const channels = new Map()
  function channel(name) {
    let c = channels.get(name)
    if (!c)
      channels.set(
        name,
        (c = {
          submit: rolling(),
          scene: rolling(),
          fields: rolling(),
          after: rolling(),
          pair: rolling(),
          encode: rolling(),
          queue: rolling(),
          upload: rolling(),
          uploadPair: rolling(),
          readback: rolling(),
          draws: rolling(),
          triangles: rolling(),
          indirect: 0,
          note: '',
        }),
      )
    return c
  }
  const slots = []
  if (gpu) {
    for (let i = 0; i < SLOTS; i++)
      slots.push({
        set: device.createQuerySet({ type: 'timestamp', count: COUNT, label: 'Frame timing' }),
        resolve: device.createBuffer({
          size: COUNT * 8,
          usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC,
        }),
        read: device.createBuffer({
          size: COUNT * 8,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
        }),
        busy: false,
      })
  }
  let group = null,
    disposed = false,
    skipped = 0
  // One stereo pair: the span from the first eye's start to the last eye's end.
  function beginGroup(name) {
    group = { name, open: true, pending: 0, first: Infinity, last: -Infinity }
  }
  function settle(g) {
    if (!g.open && !g.pending && g.last > g.first) channel(g.name).pair.add(g.last - g.first)
  }
  function endGroup() {
    if (!group) return
    group.open = false
    settle(group)
    group = null
  }
  // Returns null when not measuring. Otherwise pass writes(index) to the
  // timestampWrites member of a pass descriptor.
  function begin(name, encoder) {
    if (!gpu || disposed) return null
    const slot = slots.find((s) => !s.busy)
    if (!slot) {
      skipped++
      return null
    }
    slot.busy = true
    slot.used = 0
    // An empty compute pass marks the start of the submission, before any
    // preparation compute or reflection pass that this frame encodes.
    encoder
      .beginComputePass({ timestampWrites: { querySet: slot.set, beginningOfPassWriteIndex: SUBMIT } })
      .end()
    const frame = {
      name,
      slot,
      group,
      writes(index) {
        slot.used |= 3 << index
        return {
          querySet: slot.set,
          beginningOfPassWriteIndex: index,
          endOfPassWriteIndex: index + 1,
        }
      },
    }
    if (group) group.pending++
    return frame
  }
  function finish(frame, encoder) {
    if (!frame) return
    const { slot } = frame
    encoder
      .beginComputePass({ timestampWrites: { querySet: slot.set, endOfPassWriteIndex: SUBMIT + 1 } })
      .end()
    encoder.resolveQuerySet(slot.set, 0, COUNT, slot.resolve, 0)
    encoder.copyBufferToBuffer(slot.resolve, 0, slot.read, 0, COUNT * 8)
  }
  // Call after queue.submit. The map resolves when the GPU is done.
  function collect(frame) {
    if (!frame) return
    const { slot, name, group: g } = frame
    slot.read
      .mapAsync(GPUMapMode.READ)
      .then(() => {
        if (disposed) return
        const t = new BigInt64Array(slot.read.getMappedRange().slice(0))
        slot.read.unmap()
        const span = (i) => Number(t[i + 1] - t[i]) / 1e6
        const c = channel(name)
        const valid = t[SUBMIT + 1] >= t[SUBMIT] && t[SUBMIT] > 0n
        if (valid) c.submit.add(span(SUBMIT))
        for (const [index, stat] of [
          [SCENE, c.scene],
          [FIELDS, c.fields],
          [AFTER, c.after],
        ])
          if (slot.used & (1 << index) && t[index + 1] >= t[index]) stat.add(span(index))
        if (g) {
          if (valid) {
            g.first = Math.min(g.first, Number(t[SUBMIT]) / 1e6)
            g.last = Math.max(g.last, Number(t[SUBMIT + 1]) / 1e6)
          }
          g.pending--
          settle(g)
        }
      })
      .catch(() => {
        if (g) {
          g.pending--
          settle(g)
        }
      })
      .finally(() => {
        slot.busy = false
        if (disposed) slot.read.destroy()
      })
  }
  function lines() {
    const out = [
      'Frame timing · ' +
        (gpu
          ? 'GPU timestamps on' + (split ? ' · passes split (?gputime=split)' : api.apart ? ' · SDF fields in their own half-resolution pass' : '')
          : 'GPU timestamps not available on this adapter; CPU numbers only'),
    ]
    for (const [name, c] of channels) {
      const title = name === 'headset' ? 'Headset' : 'Page'
      for (const line of [
        describe(title + ' GPU submission', c.submit.summary(), true),
        describe(title + ' GPU frame, all eyes', c.pair.summary(), true),
        describe(title + (split || api.apart ? ' GPU pass before fields' : ' GPU scene pass'), c.scene.summary()),
        describe(title + ' GPU SDF fields pass', c.fields.summary()),
        describe(title + ' GPU after fields', c.after.summary()),
        describe(title + ' CPU encode and submit', c.encode.summary()),
        describe(title + ' CPU submit to GPU done', c.queue.summary(), true),
        describe(title + ' CPU eye upload (texSubImage2D)', c.upload.summary()),
        describe(title + ' CPU pair upload', c.uploadPair.summary()),
        describe(title + ' CPU buffer map wait', c.readback.summary()),
        countLine(title + (name === 'headset' ? ' draw calls per eye' : ' draw calls per frame'), c.draws.summary()),
        countLine(
          title + (name === 'headset' ? ' triangles per eye' : ' triangles per frame') + (c.indirect ? ' (direct draws only; ' + c.indirect + ' indirect)' : ''),
          c.triangles.summary(),
        ),
      ])
        if (line) out.push(line)
      const warn = channelWarnings(c)
      if (warn.length)
        out.push(title + ' over the Quest guide (p95; Meta IWSDK skill, performance-tips.md): ' + warn.join(' · '))
    }
    if (skipped) out.push('GPU timing skipped ' + skipped + ' frames (all query slots busy)')
    return out
  }
  // A short line for the headset menu.
  function brief(name = 'headset') {
    const c = channels.get(name)
    if (!c) return ''
    const pick = (s) => s?.summary()
    const gpuPair = pick(c.pair) ?? pick(c.submit)
    const parts = []
    if (gpuPair) parts.push('GPU ' + ms(gpuPair.median) + ' / p95 ' + ms(gpuPair.p95) + ' ms')
    const fields = pick(c.fields)
    if (fields) parts.push('SDF ' + ms(fields.median))
    const up = pick(c.uploadPair) ?? pick(c.upload)
    if (up) parts.push('upload ' + ms(up.median))
    const q = pick(c.queue)
    if (!gpuPair && q) parts.push('submit→done ' + ms(q.median) + ' / p95 ' + ms(q.p95) + ' ms')
    const draws = pick(c.draws),
      tris = pick(c.triangles)
    if (draws) parts.push(Math.round(draws.median) + ' draws')
    if (tris) parts.push(shortCount(tris.median) + ' tris/eye')
    const warn = channelWarnings(c)
    if (warn.length) parts.push('OVER ' + warn.join(', '))
    return parts.join(' · ')
  }
  const api = {
    gpu,
    split: gpu && split,
    // the stage drew the SDF fields in their own pass (half resolution, field-upsample.js): the scene line is the
    // pass before the fields
    apart: false,
    channel,
    begin,
    finish,
    collect,
    beginGroup,
    endGroup,
    lines,
    brief,
    reset(name) {
      if (name) channels.delete(name)
      else channels.clear()
    },
    dispose() {
      disposed = true
      for (const s of slots) {
        s.set.destroy()
        s.resolve.destroy()
        if (!s.busy) s.read.destroy()
      }
    },
  }
  return api
}

// Read the URL once. ?gputime=off: do not request timestamps.
// ?gputime=split: time the SDF field draws in their own render pass.
export function timingOptions(search = globalThis.location?.search ?? '') {
  const value = new URLSearchParams(search).get('gputime')
  return { request: value !== 'off', split: value === 'split' }
}
