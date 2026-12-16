const el = id => document.getElementById(id)
const scrub = el('scrub')
const view = [...document.querySelectorAll('article canvas')]
const colors = ['--old', '--new'].map(key => getComputedStyle(document.documentElement).getPropertyValue(key).trim())
const ink = '#15222a', paper = '#fff4df'

function line(ctx, points, color, width = 1.5) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  for (const [x, y] of points) ctx.lineTo(x, y)
  ctx.stroke()
}

function circle(ctx, [x, y], r, color, border) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
  if (border) {
    ctx.strokeStyle = border
    ctx.lineWidth = 3
    ctx.stroke()
  }
}

const point = ([z, y]) => [z - 2480, 434 - y]
function leg(series, i, panel) {
  const canvas = view[panel], color = colors[panel], ctx = canvas.getContext('2d')
  const row = series[i], [knee, ankle, heel, flat, ball] = row.slice(0, 5).map(point)
  const [, , , , , selected, contact, rate, load] = row
  const [x, y] = [heel, flat, ball][selected]
  el('load' + panel).textContent = load.toFixed(2) + ' × weight'
  el('rate' + panel).textContent = (rate > 0 ? '+' : '') + rate.toFixed(1) + ' rad/s'
  el('state' + panel).textContent = load > 0 ? ['Heel', 'Middle', 'Ball'][selected] + ' loaded' : contact ? 'No load' : 'In swing'

  ctx.clearRect(0, 0, 680, 480)
  ctx.lineJoin = ctx.lineCap = 'round'
  for (let x = 20; x < 680; x += 50) line(ctx, [[x, 0], [x, 480]], '#293944', 1)
  for (let y = 34; y < 480; y += 50) line(ctx, [[0, y], [680, y]], '#293944', 1)
  ctx.fillStyle = '#080f1644'
  ctx.fillRect(0, 434, 680, 46)
  for (let x = 0; x < 680; x += 17) line(ctx, [[x, 434], [x - 12, 448]], '#455a63', 1.4)
  line(ctx, [[0, 434], [680, 434]], '#b6c3c6', 2)

  // Draw only stored samples. Past ball positions stay in the same ground frame.
  line(ctx, series.slice(0, i + 1).map(r => point(r[4])), color + '99', 2)
  for (let k = 0; k < i; k += 7) circle(ctx, point(series[k][4]), 3, color)
  for (let k = i - 12; k < i; k += 3) if (k >= 0)
    line(ctx, [series[k][2], series[k][4]].map(point), color + '33', 6)

  ctx.save()
  ctx.translate(...knee)
  ctx.rotate(Math.atan2(knee[0] - ankle[0], ankle[1] - knee[1]))
  const len = Math.hypot(knee[0] - ankle[0], knee[1] - ankle[1])
  const shade = ctx.createLinearGradient(-40, 0, 35, 0)
  shade.addColorStop(0, color + '17')
  shade.addColorStop(1, color + '70')
  ctx.fillStyle = shade
  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(-19, 0)
  ctx.bezierCurveTo(-58, len * 0.33, -20, len * 0.63, -12, len)
  ctx.lineTo(12, len)
  ctx.quadraticCurveTo(27, len * 0.4, 19, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
  line(ctx, [knee, ankle], color, 3.5)
  circle(ctx, knee, 13, ink, color)
  circle(ctx, knee, 4, color)
  ctx.beginPath()
  ctx.moveTo(...heel)
  ctx.lineTo(...ankle)
  ctx.lineTo(...ball)
  ctx.closePath()
  ctx.fillStyle = color + '66'
  ctx.fill()
  ctx.strokeStyle = color
  ctx.lineWidth = 3.5
  ctx.stroke()
  line(ctx, [heel, ball], color, 7)
  for (const p of [heel, flat, ball]) circle(ctx, p, 10, ink, color)
  circle(ctx, ankle, 13, ink, color)
  circle(ctx, ankle, 5, paper)
  circle(ctx, [x, y], 6, paper)
  if (load > 0) {
    const top = y - load * 53
    line(ctx, [[x, y], [x, top]], paper, 5)
    line(ctx, [[x - 9, top + 11], [x, top], [x + 9, top + 11]], paper, 4)
  } else if (contact) {
    ctx.setLineDash([4, 5])
    circle(ctx, [x, y], 20, 'transparent', paper)
    ctx.setLineDash([])
  }
}

function chart(pair, i, ticks) {
  const c = el('chart'), w = c.clientWidth, h = c.clientHeight, ratio = devicePixelRatio || 1
  c.width = Math.round(w * ratio)
  c.height = Math.round(h * ratio)
  const ctx = c.getContext('2d')
  ctx.scale(ratio, ratio)
  const x = j => 2 + (w - 4) * j / (pair[0].length - 1)
  const y = f => h - 6 - f * (h - 12) / 4
  for (let j = 0; j < pair[0].length; j += ticks) line(ctx, [[x(j), 0], [x(j), h]], '#2a3b44', 1)
  for (let j = 0; j <= 4; j++) line(ctx, [[0, y(j)], [w, y(j)]], '#3b4c57', 1)
  ctx.lineJoin = 'round'
  pair.forEach((rows, k) => line(ctx, rows.map((row, j) => [x(j), y(row[8])]), colors[k], 2))
  line(ctx, [[x(i), 0], [x(i), h]], paper)
  pair.forEach((rows, k) => circle(ctx, [x(i), y(rows[i][8])], 4.5 - 1.5 * k, colors[k]))
}

function start(data) {
  const pair = [data.before.rows, data.after.rows], ticks = data.before.ticks
  const end = pair[0].length - 1, freq = ticks * data.hz
  const moments = [...document.querySelectorAll('[data-index]')]
  scrub.max = end
  function draw(i) {
    scrub.value = i
    pair.forEach((rows, panel) => leg(rows, i, panel))
    chart(pair, i, ticks)
    const label = 'Frame ' + (data.first + Math.floor(i / ticks)) + ' · Step ' + (1 + i % ticks) + '/' + ticks
    el('time').textContent = label + ' · ' + (1000 * i / freq).toFixed(1) + ' ms'
    scrub.setAttribute('aria-valuetext', label)
    el('prev').disabled = i === 0
    el('next').disabled = i === end
    for (const b of moments) b.setAttribute('aria-current', String(+b.dataset.index === i))
  }
  let raf
  function stop() {
    cancelAnimationFrame(raf)
    raf = null
    el('play').textContent = 'Play at 1/30×'
  }
  function seek(i) {
    stop()
    draw(i)
  }
  el('play').onclick = () => {
    if (raf) return stop()
    el('play').textContent = 'Pause'
    const first = +scrub.value === end ? 0 : +scrub.value, then = performance.now()
    function advance(now) {
      const i = Math.min(end, first + Math.floor(Math.max(0, now - then) * freq / 30000))
      if (+scrub.value !== i) draw(i)
      if (i === end) return stop()
      raf = requestAnimationFrame(advance)
    }
    raf = requestAnimationFrame(advance)
  }
  el('prev').onclick = () => seek(+scrub.value - 1)
  el('next').onclick = () => seek(+scrub.value + 1)
  scrub.oninput = () => seek(+scrub.value)
  for (const b of moments) b.onclick = () => seek(+b.dataset.index)
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })
  window.addEventListener('resize', () => chart(pair, +scrub.value, ticks))
  draw(+scrub.value)
}
fetch('steps.json').then(r => r.json()).then(start).catch(e => {
  el('time').textContent = 'Could not load the walk.'
  console.error(e)
})
