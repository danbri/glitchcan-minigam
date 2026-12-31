// Compare the default studio SDF with the external contact capsules at rest.
// Both measurements follow the same rays. Positive gap means the visible
// surface extends past the contact geometry. No inference about contact
// force, clothing, posed deformation or contact masks is possible here.
import { startShapes } from '../src/engine/ana/start-body.js'
import { surface } from '../src/engine/characters/body-tape.js'
import { person, LINK } from '../src/engine/characters/muscle-body/model.js'
import { add, dot, len, mul, sub } from '../src/engine/characters/muscle-body/vec.js'

const { links, caps } = person(), body = startShapes()
const shapes = caps.map(({ body, a, b, r }) => {
  const start = add(links[body].rest, a), d = sub(b, a)
  return {
    body, middle: add(start, mul(d, .5)),
    gap(p) {
      const v = sub(p, start)
      const t = Math.min(1, Math.max(0, dot(v, d)/dot(d, d)))
      return len(sub(v, mul(d, t))) - r
    },
  }
})

// First outward crossing, with linear interpolation in a 1 mm bracket.
function radius(distances) {
  const i = distances.findIndex(v => v >= 0)
  if (i < 1) throw Error('A ray must start inside and end outside')
  return i - distances[i]/(distances[i] - distances[i-1])
}

const rows = []
for (const name of ['pelvis','chest','upper','fore','thigh','shank']) {
  const arm = name === 'upper' || name === 'fore'
  for (const { middle: [x,y,z] } of shapes.filter(s => s.body === LINK[name])) {
    const row = { name, y: Math.round(y*1000) }
    rows.push(row)
    for (const direction of [1,-1]) {
      const ray = Array.from({length: 350}, (_, i) => [x + direction*i/1000, y, z])
      const skin = radius(surface(body, ray.flat(), arm ? 'arms' : 'rest'))
      const capsule = radius(ray.map(p => Math.min(...shapes.map(s => s.gap(p)))))
      row[direction > 0 ? 'front' : 'back'] = { capsule, skin, gap: skin-capsule }
    }
  }
}
if (process.argv.includes('--svg')) {
  console.log(chart(rows))
} else {
  console.log('segment heightMm direction capsuleMm skinMm gapMm')
  for (const row of rows) for (const side of ['front','back']) {
    const { capsule, skin, gap } = row[side]
    console.log(row.name, row.y, side, ...[capsule, skin, gap].map(v => v.toFixed(1)))
  }
}

function chart(rows) {
  const titles = { pelvis: 'Pelvis', upper: 'Upper arm', fore: 'Forearm', thigh: 'Thigh', shank: 'Lower leg' }
  const label = row => titles[row.name] ?? (row.y > 1200 ? 'Upper torso' : 'Lower torso')
  const gap = value => (value > 0 ? '+' : '−') + Math.abs(value).toFixed(1)
  const lines = rows.sort((a,b) => b.y - a.y).map(({ name, y, back, front }, i) => {
    const bar = (key, dy, color) => `<rect x="${425-1.55*back[key]}" y="${dy}" width="${1.55*(back[key]+front[key])}" height="10" rx="4" fill="${color}"/>`
    return `<g transform="translate(0 ${176+65*i})">
      <text x="32" font-weight="bold">${label({name,y})}</text>
      <text x="32" y="19" class="small">${y} mm high</text>
      ${bar('skin', -10, '#078271')}${bar('capsule', 3, '#8357bf')}
      <path d="M425 -16v35" stroke="#163046" stroke-width="1.2"/>
      <text x="210" y="7" text-anchor="end">${gap(back.gap)}</text>
      <text x="654" y="7">${gap(front.gap)}</text>
      <path d="M32 35h656" stroke="#d5dedf"/>
    </g>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="731" viewBox="0 0 720 731" role="img">
    <title>Ana at rest — skin and collision depth in millimetres</title>
    <style>text{font:17px system-ui,sans-serif;fill:#163046;font-variant-numeric:tabular-nums}.small{font-size:14px;fill:#4e6272}.title{font:bold 28px system-ui,sans-serif}</style>
    <rect width="720" height="731" fill="#f7faf9"/>
    <text x="32" y="45" class="title">Ana at rest · skin and collision depth</text>
    <rect x="32" y="73" width="22" height="10" rx="4" fill="#078271"/><text x="64" y="84">Skin SDF</text>
    <rect x="198" y="73" width="22" height="10" rx="4" fill="#8357bf"/><text x="230" y="84">Collision capsules</text>
    <path d="M516 71v9h155v-9" fill="none" stroke="#163046"/><text x="592" y="66" text-anchor="middle" class="small">100 mm</text>
    <text x="32" y="131" class="small">SECTION</text>
    <text x="210" y="131" text-anchor="end" class="small">BACK</text>
    <text x="425" y="131" text-anchor="middle" class="small">CAPSULE MIDPOINT</text>
    <text x="654" y="131" class="small">FRONT</text>
    ${lines.join('')}
    <text x="32" y="640">Gaps in mm · Positive values put the skin outside the collider.</text>
    <text x="32" y="670" class="small">Front and back rays through seven capsule centres on the default body.</text>
    <text x="32" y="693" class="small">Right limbs and midline torso only. Excludes clothing, motion and compression.</text>
  </svg>`
}
