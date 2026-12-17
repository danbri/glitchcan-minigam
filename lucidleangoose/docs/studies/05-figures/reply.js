// The 49 silhouettes in each sheet are parallel projections of the 3D field.
// A back view of a shadow reverses the horizontal screen coordinate. This
// lets two people face inwards with the same light and metres per pixel.
const el = (id) => document.getElementById(id)
const stage = el('stage'),
  ctx = stage.getContext('2d')
const paper = document.createElement('canvas')
paper.width = stage.width
paper.height = stage.height
const screen = paper.getContext('2d')
const scale = 2
screen.scale(scale, scale)
const W = 680,
  H = 480,
  floor = 446

// An original paper-cut backdrop. The ink on the screen stays fixed while
// the model moves, so fine texture cannot make an arm appear to shimmer.
function wharf(c) {
  let seed = 194
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function gradient(y0, y1, stops) {
    const ink = c.createLinearGradient(0, y0, 0, y1)
    for (const [position, colour] of stops) ink.addColorStop(position, colour)
    return ink
  }
  function fill(ink, x, y, w, h) {
    c.fillStyle = ink
    c.fillRect(x, y, w, h)
  }
  function polygon(ink, points) {
    c.fillStyle = ink
    c.beginPath()
    for (const point of points) c.lineTo(...point)
    c.closePath()
    c.fill()
  }
  fill(
    gradient(0, 360, [
      [0, '#716187'],
      [0.28, '#d98780'],
      [0.64, '#ffbf7d'],
      [1, '#ffe8ac'],
    ]),
    0,
    0,
    W,
    H,
  )
  const glow = c.createRadialGradient(334, 233, 50, 334, 233, 350)
  glow.addColorStop(0, '#ffdc90ac')
  glow.addColorStop(1, '#ffc88300')
  fill(glow, 0, 0, W, 360)
  c.fillStyle = '#ffedb8'
  c.beginPath()
  c.arc(350, 237, 101, 0, Math.PI * 2)
  c.fill()
  for (let i = 0; i < 50; i++) {
    const x = random() * 760 - 100,
      y = 24 + random() * 225
    polygon('#ffe0b223', [
      [x, y],
      [x + 60, y - random() * 4],
      [x + 80 + random() * 160, y - 2],
      [x + 42, y + random() * 3],
    ])
  }
  const horizon = 354
  function tower(x, w, h, ink, light, peak = false) {
    const y = horizon - h
    fill(ink, x, y, w, h)
    fill('#3b22451d', x + w * 0.66, y, w * 0.34, h)
    if (peak) {
      polygon(ink, [
        [x, y],
        [x + w / 2, y - w * 0.51],
        [x + w, y],
      ])
      polygon('#32193430', [
        [x + w * 0.66, y],
        [x + w / 2, y - w * 0.51],
        [x + w, y],
      ])
      fill(ink, x + w / 2, y - w * 0.51 - 8, 1, 9)
      fill('#fdf2c7', x + w / 2 - 1, y - w * 0.51 - 9, 3, 2)
    } else fill(ink, x + 3, y - 3, w * 0.54, 4)
    for (let r = y + 4; r < horizon - 3; r += 6) {
      fill('#ffe2b123', x + 1, r, w - 2, 1)
      for (let col = x + 3; col < x + w - 3; col += 5) if (random() < 0.18) fill(light, col, r, 2.4, 2)
    }
  }
  for (let x = -8; x < W; x += 11 + random() * 18) {
    tower(x, 14 + random() * 23, 35 + random() * 57, '#d38c7e', '#ffd49593')
  }
  tower(44, 36, 132, '#bd797a', '#ffd091')
  tower(224, 34, 95, '#c87f78', '#ffe69a')
  tower(269, 37, 122, '#c67e79', '#ffcf90')
  tower(364, 46, 156, '#b56c70', '#ffdb9f', true)
  tower(415, 32, 102, '#a66570', '#ffcf88')
  tower(567, 44, 142, '#ad6c74', '#ffdc97')
  for (let x = -7; x < W; x += 15 + random() * 20) {
    tower(x, 17 + random() * 31, 15 + random() * 35, '#875b70', '#edaa78')
  }
  fill('#694460', 0, horizon - 6, W, 8)
  fill(
    gradient(horizon, floor, [
      [0, '#ce8071'],
      [0.22, '#faad75'],
      [1, '#87557b'],
    ]),
    0,
    horizon,
    W,
    100,
  )
  for (let i = 0; i < 1400; i++) {
    const x = random() * W,
      y = random() * 92
    const sun = Math.abs(x - 341) < (1 - y / 170) * random() * 88
    fill(
      sun ? '#ffe8a69c' : random() < 0.5 ? '#ffe5b341' : '#692b582a',
      x,
      horizon + y,
      (1 + y / 50) * (1 + random() * 11),
      0.4 + random() * 1.3,
    )
  }
  for (const [x, y, s] of [
    [227, 107, 1],
    [254, 87, 0.62],
    [277, 101, 0.5],
    [209, 88, 0.4],
    [459, 138, 0.5],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    c.fillStyle = '#4b3042'
    c.beginPath()
    c.moveTo(-13, -4)
    c.quadraticCurveTo(-4, -4, 0, 1)
    c.quadraticCurveTo(5, -4, 13, -3)
    c.quadraticCurveTo(5, -2, 0, 4)
    c.quadraticCurveTo(-5, -2, -13, -4)
    c.fill()
    c.restore()
  }
  fill('#271c33', 0, floor, W, H - floor)
  fill('#684157', 0, floor + 6, W, 1)
  for (let i = 0; i < 22; i++)
    fill('#ce7a603b', random() * W, floor + 8 + random() * 21, random() * 60, 0.7)
  const image = c.getImageData(0, 0, paper.width, paper.height)
  for (let i = 0; i < image.data.length; i += 4) {
    const d = 10 * (random() - 0.5)
    for (let j = 0; j < 3; j++) image.data[i + j] += d
  }
  c.putImageData(image, 0, 0)
}
wharf(screen)
const left = el('left'),
  right = el('right')
const play = el('play'),
  swap = el('swap'),
  sync = el('sync')
const clock = el('clock'),
  loading = el('loading')
const still = el('still')
const tile = document.createElement('canvas')
tile.width = 288
tile.height = 400
const ink = tile.getContext('2d')
const stain = ink.createLinearGradient(0, 0, 0, 400)
stain.addColorStop(0, '#44213f')
stain.addColorStop(1, '#261b36')
const tMax = Number(clock.max)
let pair,
  serial = 0,
  leads = 0,
  unison = false,
  running = false,
  startAt = 0,
  request = 0,
  preview = true

function project(image, pose, x, sign) {
  ink.globalCompositeOperation = 'copy'
  ink.drawImage(image, (pose % 7) * 288, Math.floor(pose / 7) * 400, 288, 400, 0, 0, 288, 400)
  ink.globalCompositeOperation = 'screen'
  ink.fillStyle = stain
  ink.fillRect(0, 0, 288, 400)
  ctx.save()
  ctx.translate(x, floor)
  ctx.scale(sign, 1)
  ctx.globalCompositeOperation = 'multiply'
  ctx.drawImage(tile, -192, -400)
  ctx.restore()
}

function poseAt(t) {
  const progress = Math.max(0, Math.min(1, (t - 18) / 106, (300 - t) / 113))
  // Minimum-jerk timing with a brief pause at the top.
  return Math.round(48 * progress ** 3 * (10 - 15 * progress + 6 * progress ** 2))
}

function draw() {
  const t = clock.valueAsNumber
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(paper, 0, 0)
  ctx.scale(scale, scale)
  el('seconds').value = (t / 100).toFixed(2) + ' s'
  el('cue').textContent = unison ? 'Together' : leads ? 'Right leads' : 'Left leads'
  if (pair) {
    const poses = pair.map((image, i) => {
      const pose = poseAt(t - (unison ? 78 : i === leads ? 0 : 156))
      project(image, pose, i ? 522 : 158, i ? 1 : -1)
      return pose
    })
    stage.dataset.poses = poses.join(',')
    if (!running) frameLink()
  }
}

function frameLink() {
  const cue = unison ? 'together' : leads ? 'right' : 'left'
  still.href = '?cast=' + stage.dataset.cast + '&cue=' + cue + '&tick=' + clock.value + '#reply'
  still.hidden = !pair
}

function pause() {
  running = false
  cancelAnimationFrame(request)
  play.textContent = 'Play'
  if (pair) frameLink()
}

function tick(now) {
  if (!running) return
  clock.value = Math.min(tMax, Math.max(0, Math.round((now - startAt) / 10)))
  draw()
  if (clock.valueAsNumber >= tMax) pause()
  else request = requestAnimationFrame(tick)
}

function run() {
  if (running) return pause()
  if (clock.valueAsNumber === tMax || preview) clock.value = 0
  preview = false
  startAt = performance.now() - clock.valueAsNumber * 10
  running = true
  still.hidden = true
  play.textContent = 'Pause'
  request = requestAnimationFrame(tick)
}

function enabled(ready) {
  for (const c of [play, swap, sync, clock]) c.disabled = !ready
}

async function castPair() {
  const token = ++serial
  pause()
  enabled(false)
  still.hidden = true
  loading.textContent = 'Preparing the stage…'
  const ids = [left.value, right.value]
  const images = new Map()
  try {
    for (const id of ids) {
      if (images.has(id)) continue
      const image = new Image()
      image.src = 'reply-' + id + '.png'
      images.set(id, image)
    }
    await Promise.all([...images.values()].map((image) => image.decode()))
    if (token !== serial) return
    pair = ids.map((id) => images.get(id))
    stage.setAttribute(
      'aria-label',
      'Adult ' + ids[0] + ' on the left and adult ' + ids[1] + ' on the right at Canary Wharf',
    )
    stage.dataset.cast = ids.join(',')
    draw()
    enabled(true)
    loading.textContent = ''
  } catch {
    if (token !== serial) return
    pair = null
    delete stage.dataset.cast
    draw()
    loading.textContent = 'Could not load these figures. Choose a different pair or reload.'
  }
}

async function init() {
  const response = await fetch('cast-motion.json')
  if (!response.ok) throw Error('Missing cast measurements')
  const data = await response.json()
  for (const row of data) {
    for (const selector of [left, right]) {
      selector.add(new Option(row.actor + ' · ' + row.height.toFixed(2) + ' m', row.actor))
    }
  }
  const query = new URLSearchParams(location.search)
  const ids = query.get('cast')?.split(',')
  const known = (id) => data.some((row) => row.actor === id)
  if (ids?.length === 2 && ids.every(known)) {
    left.value = ids[0]
    right.value = ids[1]
    leads = Number(query.get('cue') === 'right')
    unison = query.get('cue') === 'together'
    sync.setAttribute('aria-pressed', String(unison))
    const tick = query.get('tick')
    if (/^\d{1,3}$/.test(tick) && Number(tick) <= tMax) {
      clock.value = tick
      preview = false
    }
  } else {
    left.value = 'VII'
    right.value = 'V'
  }
  left.addEventListener('change', castPair)
  right.addEventListener('change', castPair)
  play.addEventListener('click', run)
  swap.addEventListener('click', () => {
    leads = 1 - leads
    unison = false
    sync.setAttribute('aria-pressed', 'false')
    draw()
  })
  sync.addEventListener('click', () => {
    unison = !unison
    sync.setAttribute('aria-pressed', String(unison))
    draw()
  })
  clock.addEventListener('input', () => {
    preview = false
    pause()
    draw()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  await castPair()
}

draw()
const near = new IntersectionObserver(
  (entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      near.disconnect()
      init().catch(() => {
        loading.textContent = 'Could not load the cast.'
      })
    }
  },
  { rootMargin: '300px' },
)
near.observe(stage)
