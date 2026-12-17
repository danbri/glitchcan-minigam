import { illustrate } from './drive-plate.js'

const el = id => document.getElementById(id)
const model = el('model'), frame = el('frame'), orbit = el('orbit'), play = el('play')
const plate = el('plate').getContext('2d'), chart = el('chart').getContext('2d')
const draws = {
  fixed: '74.7 mm fixed knee',
  short: '40 mm fixed knee',
  knee: '40 mm knee guide',
  wrist: 'Wrist guides only',
  together: '40 mm + wrists',
  lower: '40 mm · lower + wrists',
  wider: '55 mm · lower',
  refit: '55 mm · lower + wrists'
}

function plot(row, peer, tick) {
  const ctx = chart
  const start = tick < 60 ? 0 : Math.min(360, tick - 30)
  const x = i => 39 + 6.7 * (i - start)
  const y = n => 116 - n * .053
  ctx.save()
  ctx.scale(2, 2)
  ctx.clearRect(0, 0, 450, 150)
  ctx.font = '14px system-ui'
  ctx.textAlign = 'right'
  ctx.fillStyle = '#586c67'
  for (const n of [0, 1000, 2000]) {
    ctx.fillText(n, 35, y(n) + 4)
    ctx.fillRect(40, y(n), 397, .6)
  }
  ctx.textAlign = 'center'
  for (let i = 0; i < 60; i += 12) {
    const time = start + i
    ctx.fillText((time / 60).toFixed(2) + ' s', x(time), 140)
  }
  for (let i = start; i < start + 60; i++) {
    if (row.loss[i]) {
      ctx.fillStyle = '#d348272b'
      ctx.fillRect(x(i) - 3, 10, 6.7, 108)
    }
  }
  for (const track of [peer, row]) {
    ctx.strokeStyle = track === peer ? '#a36841' : '#046760'
    ctx.lineWidth = track === peer ? 2 : 2.6
    ctx.setLineDash(track === peer ? [4, 4] : [])
    ctx.beginPath()
    for (let i = start; i < start + 60; i++) ctx.lineTo(x(i), y(track.force[i]))
    ctx.stroke()
  }
  ctx.fillStyle = row.loss[tick] ? '#aa3517' : '#112f39'
  ctx.fillRect(x(tick) - .7, 9, 1.4, 110)
  ctx.beginPath()
  ctx.arc(x(tick), y(row.force[tick]), 5.3, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.canvas.dataset.start = start
}

function show(data) {
  const traces = Object.fromEntries(data.lifts.filter(r => r.poses).map(r => [r.id, r]))
  const pairs = document.querySelectorAll('[data-key]')
  const query = new URLSearchParams(location.search)
  const key = query.get('drive')
  let handle, row
  const integer = (key, input, fallback) => {
    const val = Number(query.get(key))
    return query.has(key) && Number.isInteger(val) && val >= +input.min && val <= +input.max ? val : fallback
  }
  frame.value = integer('frame', frame, 15)
  orbit.value = integer('view', orbit, 48)
  for (const id in traces) {
    const v = data.variants[id]
    model.add(new Option(v.label, id))
    const tr = el('results').insertRow()
    tr.id = 'result-' + id
    const button = document.createElement('button')
    button.textContent = v.label
    button.onclick = () => {
      choose(id)
      el('plate').scrollIntoView({ block:'start' })
    }
    tr.insertCell().append(button)
    const [high, more, walks] = ['lifts', 'checks', 'walks'].map(k => data[k].filter(r => r.id === id))
    const total = (rows, k) => rows.reduce((s,r) => s + r[k], 0)
    const pct = n => (100 * n).toFixed(1) + '%'
    for (const runs of [high, more]) tr.insertCell().textContent = runs.length ? total(runs, 'pass') + '/' + runs.length : '—'
    tr.insertCell().textContent = pct(total(high, 'rms') / high.length)
    tr.insertCell().textContent = pct(total(walks, 'beyond') / (2 * total(walks, 'samples')))
  }
  function paint() {
    const tick = frame.valueAsNumber, fail = row.loss[tick] > 0
    const peer = traces[row.id === 'refit' ? 'lower' : 'refit']
    illustrate(plate, row, tick, orbit.valueAsNumber * Math.PI / 180, draws[row.id])
    plot(row, peer, tick)
    el('pressure').textContent = Math.round(row.force[tick]) + ' N'
    el('status').textContent = fail ? 'Support lost' : row.force[tick] <= 34.8 ? 'Left hand down' : 'Right hand loaded'
    el('pressure').dataset.loss = el('status').dataset.loss = fail
    el('legend').textContent = 'Right hand · solid. Dashes show ' + (peer.id === 'refit' ? '55' : '40') + ' mm with the lower attachment and wrist guides.'
    frame.setAttribute('aria-valuetext', (tick / 60).toFixed(2) + ' seconds, ' + el('pressure').textContent)
    el('link').href = '?drive=' + row.id + '&frame=' + tick + '&view=' + orbit.value
  }
  function pause() {
    cancelAnimationFrame(handle)
    handle = undefined
    play.textContent = +frame.value === 419 ? 'Replay' : 'Play'
  }
  function choose(id) {
    pause()
    row = traces[id]
    model.value = row.id
    for (const button of pairs) button.setAttribute('aria-pressed', button.dataset.key === row.id)
    for (const r of el('results').rows) r.dataset.active = r.id === 'result-' + id
    el('explain').textContent = row.low ?
      'The right hand lost support for ' + (row.low / .72).toFixed(1) + ' ms in this reach. ' +
      (row.missing ? 'It also lost contact for ' + (row.missing / .72).toFixed(1) + ' ms.' : 'The pad stayed in contact throughout the dip.') :
      'The right hand kept at least ' + Math.round(row.minN) + ' N on the ground while the left hand was free. This lift passed.'
    paint()
  }
  play.onclick = () => {
    if (handle !== undefined) return pause()
    if (+frame.value === 419) frame.value = 0
    play.textContent = 'Pause'
    const t = +frame.value
    const start = performance.now() - (t < 30 ? 4 * t : t + 90) * 1000 / 60
    const step = now => {
      const clock = (now - start) * .06
      frame.value = Math.floor(clock < 120 ? clock / 4 : clock - 90)
      paint()
      if (+frame.value === 419) return pause()
      handle = requestAnimationFrame(step)
    }
    handle = requestAnimationFrame(step)
  }
  frame.oninput = () => { pause(); paint() }
  orbit.oninput = paint
  el('dip').onclick = () => {
    frame.value = Math.floor((row.first ?? traces.lower.first) / 12)
    frame.oninput()
  }
  chart.canvas.onclick = e => {
    const ratio = e.offsetX / chart.canvas.clientWidth
    frame.value = +chart.canvas.dataset.start + Math.max(0, Math.min(59, Math.round((450 * ratio - 39) / 6.7)))
    frame.oninput()
  }
  for (const button of pairs) button.onclick = () => choose(button.dataset.key)
  model.onchange = () => choose(model.value)
  choose(Object.hasOwn(traces, key) ? key : 'lower')
  for (const e of [frame, play, el('dip'), model]) e.disabled = false
}

fetch('ape-drive.json').then(r => {
  if (!r.ok) throw Error('No drive data')
  return r.json()
}).then(show).catch(e => {
  el('explain').textContent = 'The replay could not load. Try the MP4 above.'
  console.error(e)
})
