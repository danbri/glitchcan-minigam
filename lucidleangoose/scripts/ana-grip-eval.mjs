// Run from lucidleangoose. Evaluate in the actual articulated browser solver.
// The comparison, validation and final sets are disjoint. Use final only
// after selecting the candidate. Each JSON line contains the raw trial scores.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const [split, ...files] = process.argv.slice(2)
const sets = {
  comparison: [1, 4],
  // Cycle 9 dropped this core three ticks after the lift. A known regression
  // for model selection, separate from the fresh confirmation draws.
  interruption: [2326108206, 1],
  validation: [731, 8],
  fresh: [Number(process.env.REACT_FIRST), 8],
  final: [9041, 16],
  fingers: [18201, 16],
  confirm: [30101, 24],
  lift: [47001, 24],
  slip: [58101, 32],
  reserve: [69401, 48],
}
assert.ok(
  Object.hasOwn(sets, split) && files.length,
  Object.keys(sets).join('|') + ' policy.pi ...',
)
const [first, count] = sets[split]
assert.ok(Number.isSafeInteger(first) && first > 0)
const fingers = process.env.FINGER_POLICY
// Optionally stress the existing grip with the same visual task as the studio.
const reaction = process.env.REACT_POLICY && JSON.parse(readFileSync(process.env.REACT_POLICY, 'utf8'))
if (reaction) assert.ok([12, 18, 20].includes(reaction.length) && reaction.every(Number.isFinite))
const external = process.env.HAND_EXTERNAL === '1'
const wasm = readFileSync(process.env.HAND_WASM || 'src/engine/ana/controller.wasm')
const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length
const dist = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]))
const round = (x) => Math.round(10000 * x) / 10000

function trial(w, seed, rim, junk) {
  w.bin_new(0, seed, rim, 1, junk, 0)
  w.bin_place(-2)
  let responses = 0
  if (reaction) {
    const ptr = w.motor_config(1, 1, seed, 0)
    assert.ok(ptr && reaction.length <= (w.motor_weights?.() ?? 12))
    new Float64Array(w.memory.buffer, ptr, reaction.length).set(reaction)
  }
  if (external) w.bin_external_touch(1)
  function sample() {
    const ptr = w.bin_state()
    const s = new Float32Array(w.memory.buffer, ptr, 1040 + 3801)
    assert.ok(s[7] && s.every(Number.isFinite))
    return s
  }
  const pos = (s, b) => Array.from(s.subarray(1040 + 12 * b, 1043 + 12 * b))
  const initial = sample(),
    start = pos(initial, 4)
  const lengths = []
  for (let b = 17; b < 49; b++) {
    const p = w.hand_parent(b)
    lengths.push([b, p, dist(pos(initial, b), pos(initial, p))])
  }
  const phase = {}
  let prev = start,
    speed,
    lastQ,
    maxDrift = 0,
    maxReach = 0,
    travel = 0,
    acc = 0
  let win = 0,
    gripSteps = 0,
    streak = 0,
    longest = 0,
    retained = false,
    fell = false
  let qChange = 0,
    edge = 0,
    thumb = 0,
    bent = 0,
    mismatch = 0,
    leftEdge = 0,
    n = 0
  let emptyPress = 0,
    selfPeak = 0,
    latePress = 0
  let earlyOdd = 0,
    lateOdd = 0,
    earlyThumb = 0,
    lateThumb = 0
  let firstNear = 0,
    peakWrist = 0,
    holdCheck = null,
    afterGrip = 0
  let wasHeld = false,
    losses = 0,
    recovered = 0,
    released = 0,
    releaseSum = 0,
    waiting = 0,
    lostAt = 0
  let fast = 0,
    idleCurl = 0,
    idle = 0,
    pipMax = 0
  for (let i = 1; i <= 360 || (win && i <= win + 90); i++) {
    w.bin_step()
    if (reaction && (w.motor_read(1, 10) || w.motor_read(1, 11))) responses++
    const s = sample()
    // Freeze the first failed sample, or the successful three-second check.
    // A later re-grasp must never erase the first loss.
    if (win && !holdCheck && (s[2] || !s[3] || s[291] < s[13] || i === win + 90)) {
      holdCheck = {
        win,
        after: i - win,
        grip: !!s[3],
        aboveMM: Math.round(1000 * (s[291] - s[13])),
        fell: !!s[2],
      }
      retained = !s[2] && !!s[3] && s[291] >= s[13] && i === win + 90
    }
    if (s[2]) {
      fell = true
      break
    }
    if (s[1] && !win && i <= 360) win = i
    // Generic touch also sees self-contact. A 21 cm wrist-to-core distance
    // starts the near phase. Only the solver can classify opposed grip.
    if (!firstNear && dist(pos(s, 4), s.subarray(290, 293)) < 0.21) firstNear = i
    if (s[3]) {
      gripSteps++
      streak++
      longest = Math.max(longest, streak)
    } else streak = 0
    if (i > 360) continue
    n++
    const p = pos(s, 4),
      v = p.map((x, k) => 30 * (x - prev[k]))
    maxReach = Math.max(maxReach, dist(p, start))
    travel += dist(p, prev)
    if (speed) acc += (30 * dist(v, speed)) ** 2
    prev = p
    speed = v
    for (const [b, parent, l] of lengths)
      maxDrift = Math.max(maxDrift, Math.abs(dist(pos(s, b), pos(s, parent)) - l))
    const distance = dist(p, s.subarray(290, 293))
    const q = s.subarray(1040 + 956, 1040 + 956 + 46)
    const nearLimit = (j) => {
      const offset = 1040 + 1193 + 68 * 37 + 2 * j
      return Math.abs(q[j]) >= 0.85 * Math.abs(s[offset + Number(q[j] > 0)])
    }
    const wrist = Math.abs(q[1]),
      ip = q[22] < -10
    const odd = [3, 7, 11, 15].filter(
      (j) => q[j + 3] > q[j + 2] + 20 || q[j] > q[j + 2] + 40 || (q[j] < 5 && q[j + 2] > 60),
    ).length
    const pip = [5, 9, 13, 17].map((j) => Math.abs(q[j]))
    for (const j of [5, 9, 13, 17])
      if (lastQ) {
        const speed = 30 * Math.abs(Math.abs(q[j]) - Math.abs(lastQ[j]))
        pipMax = Math.max(pipMax, speed)
        if (speed > 193.5) fast++
      }
    if (distance > 0.21 && !s[3]) {
      idle++
      idleCurl += pip.filter((x) => x > 33.25).length / 4
    }
    if (w.bin_self_force) {
      const f = w.bin_self_force()
      if (wasHeld && !s[3]) {
        losses++
        lostAt = i
        waiting = i
      }
      if (lostAt && s[3]) {
        recovered++
        lostAt = 0
        waiting = 0
      }
      if (waiting && f < 3 && Math.max(...pip) < 45) {
        released++
        releaseSum += i - waiting
        waiting = 0
      }
      wasHeld = !!s[3]
      selfPeak = Math.max(selfPeak, f)
      if (f > 20 && !s[3] && dist(p, s.subarray(290, 293)) > 0.21) {
        emptyPress++
        if (i > 270) latePress++
      }
    }
    if (i <= 90) {
      earlyOdd += odd
      earlyThumb += +ip
    }
    if (i > 270) {
      lateOdd += odd
      lateThumb += +ip
    }
    const limit = nearLimit(1) || nearLimit(2)
    const section = s[3]
      ? s[291] > s[13]
        ? 'lifting'
        : 'gripping'
      : gripSteps
        ? 'afterLoss'
        : firstNear
          ? 'search'
          : 'approach'
    const row = (phase[section] ??= { frames: 0, wristDeg: 0, oddDigits: 0, thumbHyper: 0 })
    row.frames++
    row.wristDeg += wrist
    row.oddDigits += odd
    row.thumbHyper += +ip
    if (section === 'afterLoss') afterGrip++
    peakWrist = Math.max(wrist, peakWrist)
    edge += +limit
    leftEdge += +(nearLimit(24) || nearLimit(25))
    thumb += +ip
    bent += +(wrist > 45)
    mismatch += odd
    if (lastQ) for (let k = 0; k < 23; k++) qChange += (q[k] - lastQ[k]) ** 2
    lastQ = q.slice()
  }
  assert.ok(n > 0)
  for (const row of Object.values(phase))
    for (const key of ['wristDeg', 'oddDigits', 'thumbHyper']) row[key] = round(row[key] / row.frames)
  return {
    seed,
    rim,
    junk,
    ...(reaction ? { responses } : {}),
    lift: +!!win,
    retained: +retained,
    fall: +fell,
    grip: +!!gripSteps,
    longestSec: longest / 30,
    reachM: maxReach,
    travelM: travel,
    accRms: Math.sqrt(acc / Math.max(1, n - 1)),
    angularRms: 30 * Math.sqrt(qChange / (23 * Math.max(1, n - 1))),
    wrist45: bent / n,
    wristStop: edge / n,
    leftStop: leftEdge / n,
    thumbHyper: thumb / n,
    oddDigits: mismatch / n,
    earlyOdd: earlyOdd / Math.min(90, n),
    lateOdd: n > 270 ? lateOdd / (n - 270) : null,
    earlyThumb: earlyThumb / Math.min(90, n),
    lateThumb: n > 270 ? lateThumb / (n - 270) : null,
    peakWrist,
    driftMM: 1000 * maxDrift,
    firstNear,
    afterGrip,
    fastPip: fast / (4 * Math.max(1, n - 1)),
    peakPip: pipMax,
    idleCurl: idle ? idleCurl / idle : null,
    ...(w.bin_self_force
      ? {
          losses,
          recovered,
          released,
          releaseSteps: releaseSum,
          emptyPress: emptyPress / n,
          latePress: n > 270 ? latePress / (n - 270) : null,
          selfPeak,
        }
      : {}),
    holdCheck,
    phase,
  }
}
for (const file of files) {
  const w = (await WebAssembly.instantiate(wasm, {})).instance.exports
  const net = readFileSync(file),
    ptr = w.bin_room(net.length)
  new Uint8Array(w.memory.buffer, ptr, net.length).set(net)
  w.bin_learned()
  if (fingers) {
    const policy = readFileSync(fingers)
    const at = w.bin_room(policy.length)
    new Uint8Array(w.memory.buffer, at, policy.length).set(policy)
    assert.equal(w.bin_fingers(), 1, 'incompatible independent hand policy')
  }
  w.bin_who(0)
  w.bin_inner(0, -1, 0)
  const rows = Array.from({ length: count }, (_, i) => {
    if (split === 'interruption') return trial(w, first, 0.71, 0)
    if (split === 'comparison') return trial(w, first + i, 0.67, 1)
    return trial(w, first + i, [0.67, 0.61, 0.71, 0.65][i % 4], [1, 0, 2, 1, 2, 1, 0, 2][i % 8])
  })
  const means = {}
  for (const key of Object.keys(rows[0])) {
    if (['seed', 'rim', 'junk', 'holdCheck', 'phase'].includes(key)) continue
    const values = rows.map((r) => r[key]).filter((v) => v !== null)
    means[key] = values.length ? round(avg(values)) : null
  }
  const totals = Object.fromEntries(
    ['lift', 'retained', 'grip', 'fall'].map((k) => [k, Math.round(means[k] * count)]),
  )
  console.log(
    JSON.stringify({
      file,
      fingers,
      split,
      external,
      count,
      totals,
      means,
      maxDriftMM: Math.max(...rows.map((r) => r.driftMM)),
      rows,
    }),
  )
}
