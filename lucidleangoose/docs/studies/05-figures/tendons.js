import { createHingeTendon } from '../../../src/engine/characters/hinge-tendon.js'

const el = (id) => document.getElementById(id)
const frame = el('frame'),
  speed = el('speed'),
  take = el('take'),
  play = el('play'),
  pin = el('pin')
const labels = { vas: 'Knee extensor', ffl: 'Wrist flexor', fex: 'Wrist extensor' }
const names = { vas: 'Knee', ffl: 'Wrist · flexor', fex: 'Wrist · extensor' }
const query = new URLSearchParams(location.search)
const canvas = el('graph'),
  ctx = canvas.getContext('2d')
const paper = document.createElement('canvas')
const buttons = [...document.querySelectorAll('[data-part]')]
const degrees = 180 / Math.PI
const fixed = (v) => v.toFixed(2)
const text = (v) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1) + ' mm'
const xy = (p) => fixed(1000 * p[2]) + ' ' + fixed(-1000 * p[1])
let name,
  spec,
  record,
  poses,
  route,
  samples,
  worst,
  preview = true
let running = false,
  startTime,
  request
const point = [0, 0, 0]
const inset = 30
const x = (i) => inset + (i * (canvas.clientWidth - inset - 2)) / (samples.length - 1)
const y = (mm) => 6 + ((60 - mm) * (canvas.clientHeight - 12)) / 110
function chart() {
  const width = canvas.clientWidth,
    height = canvas.clientHeight
  const scale = Math.min(devicePixelRatio, 2)
  canvas.width = paper.width = Math.round(width * scale)
  canvas.height = paper.height = Math.round(height * scale)
  const c = paper.getContext('2d')
  c.scale(scale, scale)
  c.fillStyle = '#efd7a6'
  const step = x(1) - x(0)
  for (const [i, p] of samples.entries())
    if (p.outside) c.fillRect(x(i) - step / 2, 4, step + 0.3, height - 8)
  c.font = '11px system-ui'
  c.textBaseline = 'middle'
  for (const mm of [50, 0, -40]) {
    c.strokeStyle = mm === 0 ? '#756655' : '#d8cdbb'
    c.beginPath()
    c.moveTo(inset, y(mm))
    c.lineTo(width, y(mm))
    c.stroke()
    c.fillStyle = '#5b4a3b'
    c.fillText(mm > 0 ? '+50' : mm === 0 ? '0' : '−40', 1, y(mm))
  }
  for (const key of ['direct', 'guided']) {
    c.strokeStyle = key === 'direct' ? '#a33722' : '#086660'
    c.setLineDash(key === 'direct' ? [5, 3] : [])
    c.lineWidth = 2
    c.beginPath()
    samples.forEach((p, i) => c.lineTo(x(i), y(p[key])))
    c.stroke()
  }
  cursor()
}
function cursor() {
  const i = frame.valueAsNumber
  ctx.resetTransform()
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(paper, 0, 0)
  ctx.scale(canvas.width / canvas.clientWidth, canvas.height / canvas.clientHeight)
  ctx.fillStyle = '#38291d'
  ctx.fillRect(x(i) - 0.65, 0, 1.3, canvas.clientHeight)
  for (const key of ['direct', 'guided']) {
    ctx.beginPath()
    ctx.arc(x(i), y(samples[i][key]), 3.3, 0, Math.PI * 2)
    ctx.fillStyle = key === 'direct' ? '#a33722' : '#086660'
    ctx.fill()
  }
}
function link() {
  pin.hidden = running
  pin.href = '?part=' + name + '&speed=' + record.speed + '&take=' + take.value + '&frame=' + frame.value
}
function show() {
  const i = frame.valueAsNumber,
    q = poses[i],
    sample = samples[i]
  const state = route.solve(q)
  const turn = -degrees * q
  el('lower').setAttribute('transform', 'rotate(' + turn + ')')
  const end = route.point(1, point),
    tip = xy(end)
  el('tip').setAttribute('cx', end[2] * 1000)
  el('tip').setAttribute('cy', -end[1] * 1000)
  const line = 'M' + xy(spec.origin)
  el('chord').setAttribute('d', line + 'L' + tip)
  let curve = line
  if (state.arc) {
    const a = xy(route.point(state.enter, point)),
      b = xy(route.point(state.exit, point))
    const r = 1000 * spec.radius
    // +X angular motion projects clockwise on the page.
    curve +=
      'L' +
      a +
      'A' +
      r +
      ' ' +
      r +
      ' 0 ' +
      Number(state.arc > Math.PI) +
      ' ' +
      Number(spec.sign > 0) +
      ' ' +
      b
  }
  curve += 'L' + tip
  el('route').setAttribute('d', curve)
  el('contact').setAttribute('d', curve)
  const t = state.arc ? (state.enter + state.exit) / 2 : 0.89
  el('pull').setAttribute(
    'd',
    'M' + xy(route.point(t + 0.003, point)) + 'L' + xy(route.point(t - 0.003, point)),
  )
  el('angle').textContent = (q * degrees).toFixed(1).replace('-', '−') + '° at the hinge'
  el('flag').textContent = sample.outside ? 'Past the soft limit' : 'Within the soft limits'
  el('flag').dataset.beyond = String(sample.outside)
  el('straight').textContent = text(sample.direct)
  el('guided').textContent = text(sample.guided)
  el('time').textContent = (i / record.hz).toFixed(2) + ' s'
  el('plate-desc').textContent =
    labels[name] +
    '. ' +
    el('angle').textContent +
    '. Straight ' +
    text(sample.direct) +
    '. Guided ' +
    text(sample.guided) +
    '.'
  if (!running) link()
  cursor()
}

function pause() {
  running = false
  cancelAnimationFrame(request)
  play.textContent = 'Play'
  if (record) link()
}
function step(now) {
  if (!running) return
  const i = Math.min(poses.length - 1, Math.max(0, Math.floor(((now - startTime) * record.hz) / 1000)))
  frame.value = i
  show()
  if (i === poses.length - 1) pause()
  else request = requestAnimationFrame(step)
}
function load(data, key, initial) {
  pause()
  name = key
  spec = (take.value[0] === 'L' ? data.left : data.profiles)[name]
  record = data.trials.find(
    (r) => r.hz === Number(take.value.slice(1)) && r.speed === Number(speed.value),
  )
  poses = record.trace[spec.joint]
  route = createHingeTendon(spec)
  samples = poses.map((q) => {
    const s = route.solve(q)
    return {
      direct: spec.sign * 1000 * s.directArm,
      guided: spec.sign * 1000 * s.arm,
      outside: q < spec.lo || q > spec.hi,
    }
  })
  worst = samples.reduce((best, p, i) => (p.direct < samples[best].direct ? i : best), 0)
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.part === name))
  el('part').textContent = (take.value[0] === 'L' ? 'L · ' : 'R · ') + names[name]
  el('guide').setAttribute('r', 1000 * spec.radius)
  el('peg').setAttribute('d', 'M0 ' + -1000 * spec.insertion[1] + 'L' + xy(spec.insertion))
  el('upper').setAttribute('transform', name === 'vas' ? 'scale(1)' : 'scale(.83 1)')
  el('explain').textContent =
    'Guide radius ' +
    (spec.radius * 1000).toFixed(1) +
    ' mm. ' +
    (samples[worst].direct <= 0
      ? 'Select Weakest pull to see the straight path turn the joint the wrong way.'
      : 'The straight path keeps the intended direction throughout this recording.')
  frame.max = poses.length - 1
  const pos = initial ? query.get('frame') : null
  preview = !(/^\d{1,3}$/.test(pos) && Number(pos) < poses.length)
  frame.value = preview ? worst : Number(pos)
  chart()
  show()
}
async function init() {
  const response = await fetch('ape-routes.json')
  if (!response.ok) throw Error('Trial data unavailable')
  const data = await response.json()
  for (const value of new Set(data.trials.map((r) => r.speed)))
    speed.add(new Option(value + ' m/s', String(value)))
  for (const side of ['R', 'L'])
    for (const hz of new Set(data.trials.map((r) => r.hz)))
      take.add(new Option((side === 'R' ? 'Right' : 'Left') + ' · ' + hz + ' Hz', side + hz))
  take.value = query.get('take') ?? 'R72'
  if (!take.value) take.value = 'R72'
  speed.value = query.get('speed') ?? '1.5'
  if (!speed.value) speed.value = '1.5'
  for (const [key, stats] of Object.entries(data.totals)) {
    const row = el('counts').insertRow()
    const link = document.createElement('a')
    link.textContent = labels[key]
    link.href =
      '?part=' +
      key +
      '&speed=' +
      stats.worst.speed +
      '&take=' +
      stats.worst.side +
      stats.worst.hz +
      '&frame=' +
      stats.worst.frame
    row.insertCell().append(link)
    row.insertCell().textContent = stats.reversed.toLocaleString('en-GB')
    const count = document.createElement('strong')
    count.textContent = stats.after
    row.insertCell().append(count)
  }
  const part = query.get('part')
  load(data, Object.hasOwn(labels, part) ? part : 'vas', true)
  for (const button of buttons)
    button.addEventListener('click', () => load(data, button.dataset.part, false))
  speed.addEventListener('change', () => load(data, name, false))
  take.addEventListener('change', () => load(data, name, false))
  play.addEventListener('click', () => {
    if (running) return pause()
    if (preview || frame.valueAsNumber === poses.length - 1) frame.value = 0
    preview = false
    startTime = performance.now() - (frame.valueAsNumber * 1000) / record.hz
    running = true
    play.textContent = 'Pause'
    pin.hidden = true
    request = requestAnimationFrame(step)
  })
  frame.addEventListener('input', () => {
    pause()
    preview = false
    show()
  })
  el('worst').addEventListener('click', () => {
    pause()
    frame.value = worst
    preview = false
    show()
  })
  new ResizeObserver(chart).observe(canvas)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  for (const control of [play, frame, el('worst')]) control.disabled = false
  el('status').textContent = ''
}
init().catch((error) => {
  el('status').textContent =
    'The recording could not load. Reload this page or open the measurements below.'
  console.error(error)
})
