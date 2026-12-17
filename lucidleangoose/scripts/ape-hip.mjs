// Two fixed views of the right hip. Draw the measured lever in the plane of the trunk.
import { readFileSync, writeFileSync } from 'node:fs'

const dir = new URL('../docs/studies/05-figures/', import.meta.url)
const { rows } = JSON.parse(readFileSync(new URL('ape-levers.json', dir)))
const data = (mode) => rows.find((r) => r.mode === mode && r.model).model
const n = (v) => Number(v.toFixed(2))
const segment = ([x, y], [u, v]) => 'M' + n(x) + ' ' + n(y) + ' L' + n(u) + ' ' + n(v)

function diagram(mode) {
  const raised = mode === 'flexor'
  const { insertion, origin, knee, direct } = data(mode)
  const other = data(raised ? 'roots' : 'flexor').origin
  const ink = raised ? '#146963' : '#a33722'
  const s = 0.84,
    x = 75,
    y = 108
  const mark = ([a, b]) => [x + s * a, y + s * b]
  const [A, B] = [mark(origin), mark(insertion)]
  const [u, v] = mark(knee),
    H = [x, y]
  const dx = B[0] - A[0],
    dy = B[1] - A[1]
  const t = ((x - A[0]) * dx + (y - A[1]) * dy) / (dx * dx + dy * dy)
  const point = (f) => [A[0] + f * dx, A[1] + f * dy]
  const end = point(Math.max(t - 0.34, (52 - A[1]) / dy))
  const thigh = [x + 0.8 * (u - x), y + 0.8 * (v - y)]
  const name = raised ? 'Flexor moved with hip' : 'Old attachment'
  const label = (p, text, offX = 0, offY = 0) =>
    '<text x="' + n(p[0] + offX) + '" y="' + n(p[1] + offY) + '">' + text + '</text>'
  const dot = (p, r, fill, stroke = '#483528') =>
    '<circle cx="' +
    n(p[0]) +
    '" cy="' +
    n(p[1]) +
    '" r="' +
    r +
    '" fill="' +
    fill +
    '" stroke="' +
    stroke +
    '" stroke-width="1.8"/>'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 382 460" role="img" aria-labelledby="title desc">
<title id="title">${name}. Hip flexor lever ${direct.toFixed(1)} mm.</title>
<desc id="desc">Side view of the right thigh at rest. Forward is to the right. The solid arrow pulls towards the anchor. The dotted line extends that pull past the hip.</desc>
<defs>
  <marker id="point" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" refX="12" refY="7" orient="auto">
    <path d="M0 0 L14 7 L0 14 L3 7 Z" fill="${ink}"/>
  </marker>
  <pattern id="paper" width="42" height="42" patternUnits="userSpaceOnUse" x="${x}" y="${y}">
    <path d="M0 42V0H42" fill="none" stroke="#d8cbb5" stroke-width="1.2"/>
  </pattern>
</defs>
<rect width="382" height="460" fill="#f5ecdb"/>
<rect width="382" height="460" fill="url(#paper)"/>
<g fill="#443126" font-family="Georgia,serif">
  <text x="18" y="31" font-size="21">${name}</text>
  <text x="364" y="31" text-anchor="end" font-size="21" fill="${ink}">${direct < 0 ? '−' : '+'}${Math.abs(direct).toFixed(1)} mm</text>
  <path d="M18 43H364" stroke="#beab91"/>
  <g transform="translate(${x} ${y}) rotate(${n((-Math.atan2(knee[0], knee[1]) * 180) / Math.PI)})">
    <path d="M-22 8Q-38 -9 -15 -23Q5 -36 21 -18C36 -2 9 25 12 62L13 285Q13 307 23 329C32 350 17 372 0 363C-19 370 -35 348 -23 330Q-13 309 -13 284L-12 54Q-11 19 -22 8Z" fill="#dbc39e" stroke="#9e7759" stroke-width="2"/>
    <path d="M-17 -10Q3 -21 10 -8M-6 56L-6 291Q-7 309 -16 332" fill="none" stroke="#fffae6" stroke-width="5"/>
  </g>
  <path d="${segment(A, mark(other))}" stroke="#675547" stroke-dasharray="3 5" stroke-width="1.5"/>
  ${dot(mark(other), 4, '#f5ecdb', '#8b7763')}
  <path d="${segment(A, end)}" stroke="${ink}" stroke-dasharray="5 4" stroke-width="2.5"/>
  <path d="${segment(H, point(t))}" stroke="#39241d" stroke-width="2.5"/>
  <path d="${segment(B, thigh)}" stroke="#8b7763" stroke-width="1.5" stroke-dasharray="3 4"/>
  <path d="${segment(B, A)}" stroke="${ink}" stroke-width="4"/>
  <path d="${segment(point(0.62), point(0.41))}" stroke="${ink}" stroke-width="3" marker-end="url(#point)"/>
  ${dot(A, 5, ink, ink)}
  ${dot(B, 5, ink, ink)}
  ${dot(H, 5, '#fffae6')}
  ${dot([u, v], 5, '#fffae6')}
  <g font-family="system-ui,sans-serif" font-size="16">
    ${label(H, 'Hip', -61, 6)}
    ${label([u, v], 'Knee', 37, 6)}
    ${label(A, 'Anchor', 15, -3)}
    ${label(B, 'Thigh', 14, 3)}
    <text x="18" y="428" font-size="14">50 mm</text>
    <path d="M18 435v7m0 -4h42m0 -3v7" stroke="#483528" stroke-width="2"/>
    <text x="364" y="441" text-anchor="end" font-size="14">Forward →</text>
  </g>
</g>
</svg>\n`
}
for (const name of ['roots', 'flexor'])
  writeFileSync(new URL('hip-' + name + '.svg', dir), diagram(name))
