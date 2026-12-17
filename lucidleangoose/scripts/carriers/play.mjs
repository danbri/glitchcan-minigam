import { bindFigure, stage } from './skin.mjs'
import { trial } from './stride.mjs'
import { loopWindow } from './loop.mjs'
import { J } from '../../src/engine/characters/gait.js'

const $ = (id) => document.getElementById(id)
const { sin, cos, round, min, max } = Math
const grid = $('grid').getContext('2d'),
  ink = $('marks').getContext('2d')
const body = $('body'),
  paper = $('paper')
const args = new URLSearchParams(location.search)
const free = args.get('walk') === 'free'
let compareArms = free && args.get('compare') === 'arms'
const load = async (url) => {
  const r = await fetch(url)
  if (!r.ok) throw Error(r.status + ' ' + url)
  return r
}
const play = $('play'),
  scrub = $('scrub'),
  bones = $('bones')
let cast,
  profile,
  skin,
  scene,
  walks,
  playing = false,
  sequence = 0
let at = +scrub.value,
  start = 0
const controls = free ? ['figure', 'speed', 'compliance', 'angle'] : ['figure', 'kg', 'strength', 'angle']
let loop = { first: 0, last: 287 }
const rate = () => $('slow').getAttribute('aria-pressed') === 'true' ? 36 : 72
const caption = () => profile.name + '   ·   ' + round(profile.height * 100) + ' cm'
const lines = (ctx, pts, color, width = 1) => {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  for (const pt of pts) ctx.lineTo(...pt)
  ctx.stroke()
}
function dot(ctx, [x, y], radius, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, 2 * Math.PI)
  ctx.fill()
}
// Frame the widest point of the whole take. Both sides keep one fixed
// scale as the arms swing, including the unfitted comparison.
let framed, viewAngle, armExtent
function armScale(a) {
  if (framed === walks && viewAngle === a) return armExtent
  const c = cos(a) / profile.height, s = sin(a) / profile.height
  const x = (p, i) => Math.abs(p[i] * c + p[i+2] * s - .051 * sin(a))
  armExtent = 0
  for (const take of new Set(walks)) for (const { joints, tips } of take.series) {
    armExtent = max(armExtent,
      .044 + max(x(joints, 3*J.lElbow), x(joints, 3*J.rElbow)),
      .031 + max(x(joints, 3*J.lWrist), x(joints, 3*J.rWrist), x(tips[0], 0), x(tips[1], 0)))
  }
  framed = walks
  viewAngle = a
  return armExtent
}
function draw() {
  if (!walks) return
  const W = paper.clientWidth,
    H = paper.clientHeight
  if (!W || !H) return
  const d = min(2, devicePixelRatio)
  for (const canvas of [grid.canvas, body, ink.canvas]) {
    if (canvas.width !== round(W * d) || canvas.height !== round(H * d)) {
      canvas.width = round(W * d)
      canvas.height = round(H * d)
    }
  }
  grid.setTransform(d, 0, 0, d, 0, 0)
  ink.setTransform(d, 0, 0, d, 0, 0)
  grid.fillStyle = '#eee5cf'
  grid.fillRect(0, 0, W, H)
  ink.clearRect(0, 0, W, H)
  const a = (+$('angle').value * Math.PI) / 180
  const pitch = +$('angle').value === 58 ? 0.098 : 0
  const detail = free && $('detail').getAttribute('aria-pressed') === 'true'
  const S = detail ? min(W * (W < 640 ? 1.02 : 1.14), W * .24 / armScale(a), (H - 55) * 1.82) : min(W * 0.74, (H - 55) * 0.92)
  const foot = H / 2 + (detail ? .605 : .5) * S + 8
  const rot = [
    cos(a),
    sin(a) * sin(pitch),
    -sin(a) * cos(pitch),
    0,
    cos(pitch),
    sin(pitch),
    sin(a),
    -cos(a) * sin(pitch),
    cos(a) * cos(pitch),
  ]
  scene?.start(rot)
  const tick = (S * 0.1) / profile.height
  for (let i = 0; i < profile.height * 10 + 1; i++) {
    const y = foot - i * tick
    lines(
      grid,
      [
        [0, y],
        [W, y],
      ],
      i % 5 ? '#73603f17' : '#73603f34',
    )
    for (const x of [0, W / 2, W])
      lines(
        grid,
        [
          [x - 4, y],
          [x + 4, y],
        ],
        '#73603f60',
      )
  }
  lines(
    grid,
    [
      [W / 2, 0],
      [W / 2, H],
    ],
    '#73603f53',
  )
  lines(
    grid,
    [
      [0, foot],
      [W, foot],
    ],
    '#73603f54',
  )
  const gold = '#bd7207'
  for (let side = 0; side < 2; side++) {
    const x0 = W * (side ? 0.75 : 0.25) - S * 0.051 * sin(a)
    const frame = walks[side].series[at]
    const toScreen = ([x, y, z]) => [
      x0 + ((rot[0] * x + rot[6] * z) * S) / profile.height,
      foot - ((rot[1] * x + rot[4] * y + rot[7] * z) * S) / profile.height,
    ]
    const point = (j) => frame.joints.subarray(j * 3, j * 3 + 3)
    const pose = (j) => toScreen(point(j))
    const mid = (a, b) => a.map((v, k) => (v + b[k]) * 0.5)
    const offset = free && !compareArms && side === 0 ? null : frame.offset
    scene?.draw(free ? 1 : side, skin(frame), (2 * S) / W, (2 * S) / H, (2 * x0) / W - 1, 1 - (2 * foot) / H, offset, profile.height)
    for (const left of [true, false]) {
      const k = left ? 'l' : 'r'
      const joint = (name) => J[k + name]
      const tip = frame.tips[left ? 0 : 1]
      const mean = mid(tip, point(joint('Wrist')))
      const [x, y] = toScreen(mean)
      const force = left ? frame.left : frame.right
      const support = mid(point(joint('Ankle')), point(joint('Toe')))
      support[1] = 0
      const [u, v] = toScreen(support)
      const shade = grid.createRadialGradient(0, 0, 0, 0, 0, 1)
      shade.addColorStop(0, '#2a1a0ab0')
      shade.addColorStop(1, '#2a1a0a00')
      grid.save()
      grid.translate(u, v)
      grid.scale(S * 0.15, S * 0.025)
      grid.globalAlpha = 0.23 + 0.67 * min(1, force / 500)
      grid.fillStyle = shade
      grid.fillRect(-1, -1, 2, 2)
      grid.restore()
      if (force > 0) {
        const width = force * S * 0.000065
        lines(
          ink,
          [
            [u - width, v + 4],
            [u + width, v + 4],
          ],
          gold,
          3,
        )
      }
      if (!scene || bones.getAttribute('aria-pressed') === 'true') {
        const paths = [
          [J.pelvis, J.chest, J.neck, J.head],
          [J.pelvis, joint('Hip'), joint('Knee'), joint('Ankle'), joint('Toe')],
          [J.chest, joint('Shoulder'), joint('Elbow'), joint('Wrist')],
        ]
        for (const path of paths) {
          const pts = path.map(pose)
          if (path.at(-1) === joint('Wrist')) pts.push(toScreen(tip))
          lines(ink, pts, '#362b26b8', 3.2)
          lines(ink, pts, '#f7deb1', 1.45)
          for (const pt of pts) {
            dot(ink, pt, S * 0.007 + 1, '#302825')
            dot(ink, pt, S * 0.005, '#ffe3af')
          }
        }
      }
      if (free) continue
      if (side) {
        const end = y + S * 0.011 * walks[side].report.kg
        lines(
          ink,
          [
            [x, y],
            [x, end],
          ],
          '#fff8db',
          4,
        )
        lines(
          ink,
          [
            [x, y],
            [x, end],
          ],
          gold,
          2,
        )
        lines(
          ink,
          [
            [x - 4, end - 6],
            [x, end],
            [x + 4, end - 6],
          ],
          gold,
          2,
        )
      }
      dot(ink, [x, y], 3.6, '#fff4dd')
      dot(ink, [x, y], 2.5, side ? gold : '#225961')
    }
  }
  $('clock').textContent = (at / 72).toFixed(2) + ' / 4 s'
  scrub.value = at
}
function setPlay(on) {
  playing = on
  play.textContent = on ? 'Pause' : 'Play'
  start = performance.now() - (at * 1000) / rate()
}
function tick(now) {
  if (playing && walks && !document.hidden) {
    const t = Math.floor(max(0, now - start) * rate() / 1000)
    const frame = t <= loop.last ? t : loop.first + (t - loop.first) % (loop.last - loop.first + 1)
    if (at !== frame) {
      at = frame
      draw()
    }
  }
  requestAnimationFrame(tick)
}
function bookmark() {
  const url = new URL(location)
  for (const id of controls) url.searchParams.set(id, $(id).value)
  url.searchParams.set('frame', at)
  url.searchParams.set('bones', bones.getAttribute('aria-pressed') === 'true' ? '1' : '0')
  url.searchParams.set('play', playing ? '1' : '0')
  url.searchParams.set('slow', rate() === 36 ? '1' : '0')
  if (free) url.searchParams.set('detail', $('detail').getAttribute('aria-pressed') === 'true' ? '1' : '0')
  if (compareArms) url.searchParams.set('compare', 'arms')
  else url.searchParams.delete('compare')
  history.replaceState(null, '', url)
  document.dispatchEvent(new Event('studychange'))
}
function failure(e) {
  console.error(e)
  $('message').textContent = 'Could not prepare the walk. Try reloading this page.'
}
async function setup() {
  const token = ++sequence
  play.disabled = $('save').disabled = true
  $('message').textContent = 'Preparing the two walks…'
  const next = cast.find((p) => p.name === $('figure').value)
  const strength = +$('strength').value,
    kg = +$('kg').value
  if (profile !== next) {
    const bytes = scene ? await (await load('walk/' + next.name + '.bin')).arrayBuffer() : null
    if (token !== sequence) return
    scene?.install(bytes)
    profile = next
    skin = bindFigure(profile, { free })
  }
  // The film match-cuts four shared frames across a continuous eight
  // seconds. Its annotation still describes the four-second experiment.
  if (free) {
    const double = $('compliance').value === 'double'
    const compliance = double ? 1.65 : +$('compliance').value
    const run = shape => {
      const take = trial(shape, { kg: 0, speed: +$('speed').value, compliance, record: true, free })
      if (double) for (const frame of take.series) {
        for (let i=0; i<frame.offset.length; i++) frame.offset[i] *= 2
      }
      return take
    }
    const take = run(profile)
    const before = compareArms && profile.swingFit ? run({ ...profile, swingFit: null }) : take
    walks = [before, take]
  } else walks = [0, kg].map((load) => trial(profile, { kg: load, strength, record: true }))
  if (!free && args.has('film') && ['I', 'II', 'III', 'IV'].includes(profile.name)) {
    for (const w of walks)
      w.series = trial(profile, { kg: w.report.kg, strength, record: true, seconds: 8 }).series
  }
  loop = loopWindow(walks[0].series.map(({ joints, tips, phase }, i) => {
    const compare = walks[1].series[i]
    return { joints: [...joints, ...compare.joints], tips: [...tips, ...compare.tips], phase }
  }))
  const [empty, carried] = walks.map((x) => x.report)
  const delta = (empty.handHeight - carried.handHeight) * 1000
  $('sag').textContent = (Math.abs(delta) < 10 ? delta.toFixed(1) : round(delta)) + ' mm'
  $('limit').textContent = round(100 * carried.elbowLimit) + '%'
  $('peak').textContent = round(carried.peak50N) + ' N'
  $('caption').textContent = kg + ' kg'
  $('note').textContent =
    caption() +
    ' · ' +
    strength +
    '× arm force. Each palm carries ' +
    ((kg * 9.81) / 2).toFixed(1) +
    ' N. Average support rises from ' +
    round(empty.groundN) +
    ' N to ' +
    round(carried.groundN) +
    ' N.'
  if (free) {
    const frames = walks[1].series
    const labels = compareArms ? ['Pelvis sway', 'Elbow shift', 'Wrist shift'] : ['Pelvis sway', 'Belly response', 'Thigh response']
    document.querySelectorAll('.metrics span').forEach((node, i) => { node.textContent = labels[i] })
    $('reference').textContent = compareArms ? 'Original swing' : 'Bone driven'
    $('guide').textContent = 'Watch a heel land, then follow the belly and thighs. Select Elbows to compare arm paths. Use 2× soft to exaggerate the displacement for a small screen.'
    const range = values => round(1000 * (max(...values) - min(...values))) + ' mm'
    $('sag').textContent = range(frames.map(f => f.joints[3 * J.pelvis]))
    $('limit').textContent = range(frames.map(f => f.offset[1]))
    $('peak').textContent = range(frames.map(f => f.offset[11]))
    $('caption').textContent = $('compliance').value === 'double' ? '2× tissue lag' : 'Tissue lag'
    $('note').textContent = caption() + ' · ' + $('speed').value + ' m/s. Both sides use one joint recording. The first number is the total sideways motion of the pelvis. The other two measure the range of the local response vertically at the abdomen and fore and aft at the left thigh. The skin blends these displacements down to zero near the joints.'
    if (compareArms) {
      const shift = (left, right) => round(1000 * max(...frames.map(({ joints }, i) => {
        const before = walks[0].series[i].joints
        return max(Math.abs(joints[3*left] - before[3*left]), Math.abs(joints[3*right] - before[3*right]))
      }))) + ' mm'
      $('limit').textContent = shift(J.lElbow, J.rElbow)
      $('peak').textContent = shift(J.lWrist, J.rWrist)
      $('caption').textContent = 'Fitted swing'
      $('guide').textContent = profile.swingFit
        ? 'Follow the elbow as it passes the waist. Both figures have the same tissue setting. Turn on Joints to see the change in the arm path.'
        : 'The original swing cleared this torso, so the paths match. Try II, III, IV or VII to see the elbow turn.'
      $('note').textContent = caption() + ' · The two shifts are the largest sideways differences between the two walks at a matching instant, counting both arms. The fit tests the skin near the elbow and middle of the forearm. The wrist still swings freely. Select Elbows again to compare tissue motion.'
    }
  }
  $('message').textContent = ''
  $('save').disabled = play.disabled = false
  setPlay(playing)
  draw()
  if (scene === null) $('note').textContent += ' Showing joints only because WebGL 2 is unavailable.'
  paper.dataset.take = free ? [profile.name, compareArms ? 'arms' : 'free', $('speed').value, $('compliance').value].join('-') : [profile.name, kg, strength].join('-')
}
function plate(film = false) {
  const canvas = document.createElement('canvas')
  canvas.width = grid.canvas.width
  const W = canvas.width,
    H = grid.canvas.height,
    bar = round(W * 0.083)
  canvas.height = H + 2 * bar
  const c = canvas.getContext('2d')
  c.fillStyle = '#f6f0df'
  c.fillRect(0, 0, W, canvas.height)
  for (const layer of [grid.canvas, body, ink.canvas]) c.drawImage(layer, 0, bar)
  c.textAlign = 'center'
  c.fillStyle = '#322718'
  c.font = 'italic ' + W * 0.034 + 'px Georgia,serif'
  const close = free && $('detail').getAttribute('aria-pressed') === 'true'
  c.fillText(
    (compareArms ? 'Elbow room' : free ? 'After the step' : film ? 'Twelve walks' : 'The same weight') +
      '   /   ' +
      caption() +
      '   /   ' +
      (free ? $('speed').value + ' m/s' : walks[1].report.strength + '×'),
    W * 0.5,
    bar * (close ? .42 : .64),
  )
  c.font = W * 0.024 + 'px Georgia,serif'
  c.fillStyle = '#215760'
  const baseline = close ? bar * .85 : bar + W * 0.038
  c.fillText($('reference').textContent, W * 0.25, baseline)
  c.fillStyle = '#993e20'
  c.fillText($('caption').textContent, W * 0.75, baseline)
  c.fillStyle = '#322718'
  c.font = W * 0.021 + 'px monospace'
  const tag = film ? '1.15 m/s' : $('clock').textContent
  c.fillText(
    free ? 'Lucid Goose   ·   pelvis travel ' + $('sag').textContent + '   ·   ' + (film ? '½ speed' : tag)
      : 'Lucid Goose   ·   ' + tag + '   ·   mean hand drop ' + $('sag').textContent,
    W * 0.5,
    H + bar * 1.61,
  )
  return canvas
}
function save() {
  const link = document.createElement('a')
  link.href = plate().toDataURL()
  link.download = 'Lucid-Goose-' + paper.dataset.take + '-' + at + '.png'
  link.click()
}
async function init() {
  $(free ? 'free' : 'compare').setAttribute('aria-current', 'page')
  if (free) {
    document.title = 'After the step · Lucid Goose'
    document.querySelector('h1').textContent = 'After the step'
    for (const id of ['kg', 'strength', 'speed', 'compliance']) $(id).parentElement.hidden = !controls.includes(id)
    $('arms').hidden = false
    $('arms').setAttribute('aria-pressed', String(compareArms))
    $('arms').onclick = () => {
      compareArms = !compareArms
      $('arms').setAttribute('aria-pressed', String(compareArms))
      setup().catch(failure)
      bookmark()
    }
    $('detail').hidden = false
    $('detail').setAttribute('aria-pressed', String(args.get('detail') === '1'))
    $('detail').onclick = () => {
      $('detail').setAttribute('aria-pressed', String($('detail').getAttribute('aria-pressed') !== 'true'))
      draw()
      bookmark()
    }
    $('loadNotes').hidden = true
    $('angle').value = '25'
  }
  $('slow').setAttribute('aria-pressed', String(args.get('slow') === '1'))
  $('slow').onclick = () => {
    $('slow').setAttribute('aria-pressed', String(rate() !== 36))
    setPlay(playing)
    bookmark()
  }
  cast = await (await load('walk/cast.json')).json()
  for (const { name, height } of cast)
    $('figure').add(new Option(name + ' · ' + round(height * 100) + ' cm', name))
  $('figure').value = free ? 'II' : 'A'
  for (const id of controls) {
    if (Array.from($(id).options).some((o) => o.value === args.get(id))) $(id).value = args.get(id)
    $(id).onchange = () => {
      if (id === 'angle') draw()
      else setup().catch(failure)
      bookmark()
    }
  }
  scene = stage(body)
  if (!scene) bones.disabled = true
  bones.setAttribute('aria-pressed', String(!scene || args.get('bones') === '1'))
  if (args.has('frame')) {
    scrub.value = args.get('frame')
    at = +scrub.value
  }
  setPlay(
    args.has('play')
      ? args.get('play') === '1'
      : !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  await setup()
  play.onclick = () => {
    setPlay(!playing)
    bookmark()
  }
  scrub.oninput = () => {
    at = +scrub.value
    setPlay(false)
    draw()
  }
  scrub.onchange = bookmark
  bones.onclick = () => {
    bones.setAttribute('aria-pressed', String(bones.getAttribute('aria-pressed') !== 'true'))
    draw()
    bookmark()
  }
  $('save').onclick = save
  if (args.has('film') && scene)
    window.expose = (frame) => {
      at = frame
      draw()
      const bytes = plate(true).toDataURL('image/jpeg', 0.974).split(',')[1]
      at = 0
      return bytes
    }
  new ResizeObserver(draw).observe(paper)
  requestAnimationFrame(tick)
}
init().catch(failure)
