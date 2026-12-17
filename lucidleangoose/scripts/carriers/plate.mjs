// A schematic over the solved left foot. All three pads, ankle and knee
// come from the same pre-integration pose. The graph uses its impulses.
const $ = (id) => document.getElementById(id)
const canvas = $('plate'),
  c = canvas.getContext('2d')
const url = new URL(location.href),
  args = url.searchParams
const { PI, atan2, round } = Math
const mint = '#71d8ca',
  orange = '#ff925f',
  gold = '#ffcd82',
  pale = '#f2ecdf',
  gray = '#b5c4ce',
  rule = '#374956',
  bg = '#13202b'
let data,
  tick = 64,
  mode = args.get('mode') === 'brake' ? 2 : 1,
  playing = false,
  epoch = 0
const w = 560
let compact = false,
  paneH = 500,
  W = 2 * w
const names = ['Heel', 'Middle', 'Ball']
function line(x, y, a, b, color, width = 1) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(a, b)
  c.stroke()
}
function dot(x, y, r, fill) {
  c.beginPath()
  c.arc(x, y, r, 0, 2 * PI)
  c.fillStyle = fill
  c.fill()
}
function text(value, x, y, size = 14, color = pale, align = 'left', face = 'mono') {
  c.font =
    face === 'mono'
      ? '500 ' + size + 'px ui-monospace, monospace'
      : (face === 'italic' ? 'italic ' : '') + size + 'px Georgia,serif'
  c.textAlign = align
  c.fillStyle = color
  c.fillText(value, x, y)
}
const paths = new Map()
function path(s, fill, stroke, width = 1.2) {
  if (!paths.has(s)) paths.set(s, new Path2D(s))
  const p = paths.get(s)
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = width
    c.stroke(p)
  }
}
function skeleton(sample, color, ground) {
  const {
    ankle: [x, y],
    knee: [kx, ky],
    pads,
  } = sample
  const pitch = atan2(pads[2][1] - pads[0][1], pads[2][0] - pads[0][0])
  // Local coordinates in mm. The drawing follows the solved ankle and
  // the projected pitch of the support line, without compressing a shoe.
  c.save()
  c.translate(18, ground)
  const scale = 0.955
  c.scale(scale, -scale)
  c.translate(x, y)
  c.save()
  c.rotate(atan2(x - kx, ky - y))
  const shank = c.createLinearGradient(-49, 0, 36, 0)
  shank.addColorStop(0, color + '14')
  shank.addColorStop(0.58, color + '50')
  shank.addColorStop(1, color + '1a')
  path(
    'M-56 -12 Q-35 51 -56 132 Q-87 218 -61 326 L42 326 Q49 210 31 128 L25 38 Q26 16 49 -12 L20 -31 Z',
    shank,
    color + '99',
  )
  path(
    'M-20 316 Q-10 130 -15 50 L-23 9 Q-27 -3 -17 -12 L-2 -8 Q-9 77 -3 124 L10 320 Z',
    color + '2a',
    color + '99',
  )
  path(
    'M-4 310 Q7 104 -4 35 L-13 12 Q-19 0 1 -3 Q24 -6 20 9 L14 33 Q13 178 32 314 Z',
    color + '77',
    pale,
  )
  path('M-50 153 Q-29 69 -47 -16 M-43 174 Q-22 79 -40 -4 M21 84 Q17 27 33 -2', null, color, 1.6)
  for (let i = 0; i < 17; i++)
    line(-50 + Math.sin(i * 0.13) * 7, 136 - i * 6, -27, 154 - i * 6, color + '77')
  c.restore()
  c.save()
  c.rotate(pitch)
  const body = c.createLinearGradient(0, 6, 0, -75)
  body.addColorStop(0, color + '19')
  body.addColorStop(1, color + '68')
  // Dorsal arch, calcaneus, talus, midfoot and metatarsals.
  path(
    'M-43 17 Q-47 -13 -62 -28 C-80 -60 -51 -72 -26 -68 Q11 -63 38 -59 Q79 -51 111 -62 Q145 -72 166 -67 L188 -64 Q205 -61 204 -52 Q203 -40 178 -40 L152 -36 Q121 -26 104 -25 Q58 -19 29 13',
    body,
    color,
    1.8,
  )
  path(
    'M-56 -48 Q-62 -31 -50 -27 L-32 -11 Q-21 -24 -1 -22 L23 -28 L22 -41 Q-3 -44 -22 -55 Q-54 -63 -56 -48 Z',
    color + '85',
    pale,
  )
  path('M-26 -5 Q-10 8 9 0 L25 -4 Q46 -6 32 -21 L7 -25 Q-14 -23 -20 -15 Z', color + '80', pale)
  path(
    'M39 -6 Q58 -8 61 -14 L55 -28 L33 -24 Z M28 -27 L55 -31 L57 -40 L32 -44 L25 -40 Z M62 -14 L78 -18 L75 -33 L58 -28 Z',
    color + '80',
    pale,
  )
  path(
    'M81 -19 L95 -24 Q120 -36 142 -37 Q156 -38 149 -49 Q143 -56 136 -50 Q112 -38 82 -35 Q72 -32 81 -19 Z M76 -37 Q106 -40 131 -52 L123 -55 L67 -45 Q60 -41 63 -34 Z',
    color + '68',
    pale,
  )
  path('M155 -43 L177 -46 L176 -54 L154 -52 Z M181 -46 Q197 -46 197 -52 L180 -55 Z', color + '82', pale)
  path('M-45 -57 Q38 -53 135 -56 M-38 -61 Q44 -57 159 -60 M15 16 Q53 -22 154 -32', null, color, 1.5)
  for (let i = 0; i < 9; i++) line(-51 + i * 3, -34 + i, -44 + i * 3, -52 + i * 0.3, color + '98')
  c.restore()
  dot(0, 0, 7, bg)
  dot(0, 0, 4, pale)
  c.restore()
  for (let k = 0; k < 3; k++) {
    const u = 18 + pads[k][0] * scale,
      v = ground - pads[k][1] * scale,
      chosen = k === sample.index
    if (chosen) {
      if (sample.leftN > 0) {
        const reach = sample.leftN * 0.047
        const light = c.createLinearGradient(u, ground, u, ground - reach)
        light.addColorStop(0, '#ffbd5366')
        light.addColorStop(1, '#ffbd5300')
        c.fillStyle = light
        c.fillRect(u - 11, ground - reach, 22, reach)
        line(u, v, u, v - reach, gold, 2)
        if (reach > 16) {
          line(u, v - reach, u - 5, v - reach + 8, gold, 2)
          line(u, v - reach, u + 5, v - reach + 8, gold, 2)
        }
      }
      dot(u, v, 11, '#ffc66833')
      dot(u, v, 7, bg)
      dot(u, v, 4.8, gold)
    } else {
      dot(u, v, 5, bg)
      dot(u, v, 3.2, pale)
    }
  }
}
function graph(test, color, top, h) {
  const X = 22,
    width = w - X * 2,
    N = data.count,
    dx = width / N,
    step = 30
  const floor = top + h
  const scale = h / 4200
  const samples = test.samples
  c.fillStyle = '#0d1821'
  c.fillRect(X, top, width, h)
  c.fillStyle = '#f0c88721'
  c.fillRect(X + dx * test.windowStart, top, dx * step, h)
  for (let i = 1; i < 4; i++) line(X, floor - 1000 * i * scale, w - X, floor - 1000 * i * scale, rule)
  for (let i = 0; i < N; i++) {
    const s = samples[i],
      x = X + dx * i
    const total = s.leftN + s.rightN
    c.fillStyle = '#c8d4dc66'
    c.fillRect(x, floor - total * scale, dx + 0.2, s.rightN * scale)
    c.fillStyle = color + 'a4'
    c.fillRect(x, floor - s.leftN * scale, dx + 0.2, s.leftN * scale)
    line(x, floor - total * scale, x + dx, floor - total * scale, pale, 1.25)
    if (i) {
      const prev = samples[i - 1]
      line(x, floor - (prev.leftN + prev.rightN) * scale, x, floor - total * scale, pale, 1.1)
    }
  }
  const x = X + dx * (tick + 0.5),
    s = samples[tick]
  line(x, top, x, floor, gold, 2)
  dot(x, floor - (s.leftN + s.rightN) * scale, 4, gold)
  line(X, floor, w - X, floor, rule, 1)
  text('4 kN', X + 6, top + (compact ? 17 : 15), compact ? 17 : 14, gray)
  for (let i = 0; i <= 4; i++)
    text(
      i * 50 + (i === 4 ? ' ms' : ''),
      X + (width * i) / 4,
      floor + 21,
      compact ? 18 : 14,
      gray,
      i === 0 ? 'left' : i === 4 ? 'right' : 'center',
    )
}
function panel(test, offset, color) {
  const s = test.samples[tick],
    y = compact ? 221 : 248,
    offsetY = compact ? offset * paneH : 0
  c.save()
  c.translate(compact ? 0 : offset * w, offsetY)
  c.fillStyle = bg
  c.fillRect(0, 0, w, paneH)
  c.save()
  c.beginPath()
  c.rect(0, 59, w, y - 59 + 21)
  c.clip()
  for (let i = 0; i < 11; i++) line(18 + i * 47.75, 60, 18 + i * 47.75, y, '#233645')
  for (let i = 0; i < 4; i++) line(0, y - i * 47.75, w, y - i * 47.75, '#233645')
  c.fillStyle = '#263846'
  c.fillRect(0, y, w, 22)
  for (let x = 0; x < w; x += 10) line(x, y + 8, x + 7, y + 1, rule, 1.3)
  line(0, y, w, y, '#8da3ad', 1)
  skeleton(s, color, y)
  const fade = c.createLinearGradient(0, 59, 0, 108)
  fade.addColorStop(0, bg)
  fade.addColorStop(1, bg + '00')
  c.fillStyle = fade
  c.fillRect(0, 59, w, 49)
  c.restore()
  const title = ['Current walk', 'Hold the middle', 'Brake earlier'][data.cases.indexOf(test)]
  text(title, 21, 39, compact ? 31 : 29, color, 'left', 'serif')
  text(
    names[s.index].toUpperCase() + (s.leftN > 0 ? ' · LOADED' : ' · FREE'),
    w - 20,
    36,
    compact ? 17 : 14,
    gold,
    'right',
  )
  line(20, 57, w - 20, 57, rule)
  const font = compact ? 20 : 16
  text('Left ' + round(s.leftN) + ' N', 22, y + 46, font, color)
  text('Right ' + round(s.rightN) + ' N', w * 0.36, y + 46, font, gray)
  text('Σ ' + round(s.leftN + s.rightN) + ' N', w - 22, y + 46, font, pale, 'right')
  graph(test, color, y + 60, paneH - y - 130)
  text('50 ms peak', 22, paneH - 14, compact ? 20 : 16, gray)
  text(
    ((tick * 1000) / data.physicsHz).toFixed(1) + ' ms',
    w * 0.5,
    paneH - 14,
    compact ? 18 : 15,
    gold,
    'center',
  )
  text(round(test.peak50N) + ' N', w - 22, paneH - 14, compact ? 25 : 23, pale, 'right', 'serif')
  c.restore()
}
function draw() {
  if (!data) return
  compact = canvas.clientWidth < 765
  paneH = compact ? 429 : 500
  W = compact ? w : w * 2
  const H = compact ? 2 * paneH : paneH
  if (canvas.width !== W * 2 || canvas.height !== H * 2) {
    canvas.width = W * 2
    canvas.height = H * 2
  }
  c.setTransform(2, 0, 0, 2, 0, 0)
  panel(data.cases[0], 0, mint)
  panel(data.cases[mode], 1, orange)
  if (compact) line(0, paneH, w, paneH, '#081016', 6)
  else line(w, 0, w, paneH, '#081016', 4)
  $('frame').value = tick
  $('clock').textContent = ((tick * 1000) / data.physicsHz).toFixed(1) + ' ms'
}
function compare() {
  $('middle').setAttribute('aria-pressed', mode === 1)
  $('brake').setAttribute('aria-pressed', mode === 2)
  const mean = (i) => round(data.cases[i].peak50N).toLocaleString('en-GB')
  if (mode === 1) {
    $('finding').innerHTML =
      '<b>Watch at 90 ms.</b> The left foot is already carrying 2,517 N. It first switches from the middle to the ball one step later.'
    $('numbers').innerHTML =
      'Hold the middle point of the left sole from 85 to 150 ms. The 50 ms peak falls from <b>' +
      mean(0) +
      ' to ' +
      mean(1) +
      ' N</b>. Both walks still have a sharp impact.'
  } else {
    $('finding').innerHTML =
      '<b>Watch the delay.</b> The foot starts moving back relative to the walker before landing. It meets the ground later, bringing this peak down from <b>' +
      mean(0) +
      ' to ' +
      mean(2) +
      ' N</b>.'
    $('numbers').innerHTML =
      '<b>Why keep the original?</b> Earlier braking raised the measured toe slip on 81 of 120 faster tracks. The worst reached 94 mm. Both panels show the same 200 ms interval.'
  }
  draw()
}
function stamp() {
  args.set('mode', mode === 1 ? 'middle' : 'brake')
  args.set('tick', tick)
  args.set('play', playing ? '1' : '0')
  history.replaceState(null, '', url)
  document.dispatchEvent(new Event('studychange'))
}
function run(on) {
  playing = on
  epoch = performance.now() - tick * 50
  $('play').textContent = on ? 'Pause' : 'Play'
}
function go(i) {
  run(false)
  tick = Math.max(0, Math.min(data.count - 1, i))
  draw()
  stamp()
}
function update(now) {
  if (playing && !document.hidden) {
    const next = Math.floor(Math.max(0, now - epoch) / 50) % data.count
    if (tick !== next) {
      tick = next
      draw()
    }
  }
  requestAnimationFrame(update)
}
function save() {
  const link = document.createElement('a')
  link.href = canvas.toDataURL()
  link.download = 'Lucid-Goose-landing-' + data.cases[mode].mode + '-' + tick + '.png'
  link.click()
}
async function openPlate() {
  const response = await fetch('landing.json')
  if (!response.ok) throw Error('Missing landing data')
  data = await response.json()
  $('alert').textContent = ''
  if (args.has('tick')) {
    $('frame').value = args.get('tick')
    tick = +$('frame').value
  }
  compare()
  run(args.get('play') === '1')
  $('play').disabled = $('save').disabled = false
  $('play').onclick = () => {
    run(!playing)
    stamp()
  }
  $('frame').oninput = (e) => go(+e.target.value)
  $('peak').onclick = () => go(data.cases[0].peak.index)
  $('back').onclick = () => go(tick - 1)
  $('forward').onclick = () => go(tick + 1)
  $('save').onclick = save
  for (const [i, id] of ['middle', 'brake'].entries())
    $(id).onclick = () => {
      mode = 1 + i
      compare()
      stamp()
    }
  function seek(e) {
    const rect = canvas.getBoundingClientRect()
    let x = ((e.clientX - rect.left) / rect.width) * W
    if (!compact && x > w) x -= w
    go(Math.floor(((x - 22) / (w - 44)) * data.count))
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    seek(e)
  }
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) seek(e)
  }
  new ResizeObserver(draw).observe(canvas)
  canvas.dataset.ready = 'yes'
  requestAnimationFrame(update)
}
openPlate().catch((e) => {
  $('alert').textContent = 'Could not load the foot forces. Try reloading this page.'
  console.error(e)
})
