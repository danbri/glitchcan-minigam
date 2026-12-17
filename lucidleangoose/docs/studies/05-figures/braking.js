// Read the paired trials. All positions and forces come from the contact solve.
const panel = document.querySelector('#braking')
const grid = panel.querySelector('#grid')
const plot = panel.querySelector('#feet')
const outcome = panel.querySelector('#outcome')
const labels = ['Left foot', 'Left hand', 'Right foot', 'Right hand']

function footprints(row) {
  const ctx = plot.getContext('2d')
  const { side, point } = row.trial
  const free = side > 0 ? 1 : 3
  const x = a => 200 - 193 * a
  const y = z => 227 - 193 * z
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  ctx.clearRect(0, 0, 400, 360)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#ddcfba'
  ctx.beginPath()
  for (let i = -4; i <= 4; i++) {
    ctx.moveTo(x(i / 5), 14)
    ctx.lineTo(x(i / 5), 346)
    ctx.moveTo(30, y((i + 1) / 5))
    ctx.lineTo(370, y((i + 1) / 5))
  }
  ctx.stroke()
  ctx.beginPath()
  ctx.strokeStyle = '#5f8178'
  ctx.lineWidth = 1.5
  ctx.fillStyle = '#8ab9a329'
  row.before.forEach(([a, z], i) => { if (i !== free) ctx.lineTo(x(a), y(z)) })
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  const tx = x(point[0]), ty = y(point[2])
  ctx.fillStyle = '#35261e'
  ctx.beginPath()
  ctx.moveTo(tx, ty - 7)
  ctx.lineTo(tx + 7, ty)
  ctx.lineTo(tx, ty + 7)
  ctx.lineTo(tx - 7, ty)
  ctx.fill()
  ctx.textAlign = 'center'
  ctx.font = '500 14px system-ui, sans-serif'
  ctx.fillText('35.5 kg', tx, ty - 13)
  row.before.forEach(([a, z, force], i) => {
    const ink = i === free ? '#9d3820' : '#146963'
    const radius = Math.sqrt(force) * 0.49
    ctx.fillStyle = ink
    ctx.beginPath()
    ctx.arc(x(a), y(z), radius, 0, 2 * Math.PI)
    ctx.fill()
    ctx.strokeStyle = ink
    ctx.beginPath()
    ctx.arc(x(a), y(z), radius + 3, 0, 2 * Math.PI)
    ctx.stroke()
    const left = i < 2
    const textX = left ? 6 : 394
    ctx.textAlign = left ? 'left' : 'right'
    ctx.font = '600 14px system-ui, sans-serif'
    ctx.fillText(labels[i], textX, y(z) - 3)
    ctx.font = '14px system-ui, sans-serif'
    ctx.fillText(Math.round(force) + ' N', textX, y(z) + 15)
  })
  plot.setAttribute('aria-label', row.before.map((v, i) => labels[i] + ' ' + Math.round(v[2]) + ' N').join(', '))
}

function reasons(row) {
  const { trial, transfer } = row
  const failures = []
  if (transfer.low) failures.push('Ground force fell below 2% of body weight during the change of control.')
  if (!row.ready) failures.push('Crumb had yet to settle.')
  if (trial.phases.reach.bad) failures.push('Support failed on approach.')
  if (row.firstLoss) {
    const free = trial.side > 0 ? 1 : 3
    const missing = labels.filter((_, i) => i !== free && row.firstLoss.forces[i] <= 0.01 * 355 * 9.81)
    if (missing.length) failures.push('Below the cutoff at ' + row.firstLoss.time.toFixed(2) +
      ' s into the task — ' + missing.join(' and ').toLowerCase() + '.')
  }
  if (trial.bad) failures.push('Support failed during the hold.')
  if (trial.phases.release.bad) failures.push('Support failed after release.')
  if (!trial.held) failures.push('The grip missed or slipped.')
  else if (trial.limited) failures.push('The grip reached its force limit.')
  const gap = Math.max(trial.initialPad, trial.peakPad) * 1000
  if (gap > 25 && trial.held) failures.push('The grip held, but the hand exceeded the 25 mm limit.')
  if (!row.ok && !failures.length) failures.push('The trial failed the release check.')
  return (row.ok ? '' : failures.join(' ') + ' ') + 'Peak hand error from transfer to release was ' + gap.toFixed(1) + ' mm.'
}

export async function start() {
  const response = await fetch('./ape-stop.json')
  if (!response.ok) throw Error('Missing stop trials')
  const rows = await response.json()
  let speed = 1.5, method = 'short', index = 5
  const controls = panel.querySelectorAll('.presets button')
  function render() {
    const data = rows.filter(r => r.top === speed && r.method === method)
    const phases = speed === 1.5 ? ['0', '¼', '½', '¾'] : ['⅛', '⅜', '⅝', '⅞']
    for (const b of controls) {
      const on = b.dataset.rule ? b.dataset.rule === method : +b.dataset.speed === speed
      b.setAttribute('aria-pressed', on)
    }
    panel.querySelector('#total').textContent = data.filter(r => r.ok).length + ' of 24 passed'
    grid.replaceChildren()
    for (const label of ['', ...phases]) {
      const span = document.createElement('span')
      span.textContent = label
      grid.append(span)
    }
    const buttons = []
    function choose(i) {
      index = i
      const row = data[i]
      buttons.forEach((b, j) => b.setAttribute('aria-pressed', i === j))
      footprints(row)
      outcome.textContent = buttons[i].getAttribute('aria-label') + '. The reach command came ' +
        row.delay.toFixed(2) + ' s after the stop. ' + reasons(row)
    }
    data.forEach((r, i) => {
      const hand = r.trial.side === 1 ? 'left' : 'right'
      const label = r.trial.hz + ' Hz · ' + hand
      if (i % 4 === 0) {
        const title = document.createElement('div')
        title.textContent = label
        grid.append(title)
      }
      const button = document.createElement('button')
      button.textContent = r.ok ? '✓' : '×'
      button.dataset.ok = r.ok
      button.setAttribute('aria-label', label + ' hand · ' + phases[i % 4] + ' stride offset' + (r.ok ? ' · pass' : ' · fail'))
      button.addEventListener('click', () => choose(i))
      buttons.push(button)
      grid.append(button)
    })
    choose(index)
  }
  controls.forEach(b => b.addEventListener('click', () => {
    if (b.dataset.rule) method = b.dataset.rule
    if (b.dataset.speed) speed = +b.dataset.speed
    render()
  }))
  render()
}
