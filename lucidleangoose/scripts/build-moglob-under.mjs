// Below ground for #moglob (the compositor's layers node, under: true): tunnels at a modelled
// level, basements, indoor levels below ground and the published slabs of Crossrail Place,
// from londat's Docklands model (cwplans/docklands/data/area.js lines with tunnel, and
// under.js), into public/moglob/under.json. Same source and licence as public/london/gap.json
// (OpenStreetMap, ODbL 1.0; londat cwplans/DATA-REGISTER.md rows area.js and under.js).
// The tunnel level follows the rule of Moglob's below-ground layer (londat docklands
// layers/under.js tunnelY, its default parameters): a measured level where the point has
// one; between controls (portals, open cuts, published levels) the straight line, dipping
// at most dmax under it at 1 in grad from either control; beyond one control, down at 1 in
// grad to ddeep (a published level holds flat); with no control, ddeep under the ground.
// Written anew from that rule. Design: docs/compositor-20261215.md, section 6.
//   node scripts/build-moglob-under.mjs [--londat /home/user/londat]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const i = process.argv.indexOf('--londat')
const LONDAT = i > 0 ? process.argv[i + 1] : '/home/user/londat'
const DATA = path.join(LONDAT, 'cwplans/docklands/data')
const load = (f) => {
  const t = fs.readFileSync(path.join(DATA, f), 'utf8')
  return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1))
}
const A = load('area.js')
const U = load('under.js')
export const PARAMS = Object.freeze({ storey: 4, dmax: 10, grad: 40, ddeep: 25 })

// The delta-coded decimetre rings and lines of the model (londat docklands/build.js dec).
function dec(q, stride = 2) {
  const out = []
  const acc = new Array(stride).fill(0)
  for (let k = 0; k < q.length; k++) {
    acc[k % stride] += q[k]
    out.push(acc[k % stride] / 10)
  }
  return out
}
const r1 = (v) => Math.round(v * 10) / 10

export function tunnelLevel(line, p, P = PARAMS) {
  if (p[4] != null) return p[4]
  const controls = []
  if (line.ends?.[0] != null) controls.push([0, line.ends[0], 'portal'])
  for (const q of line.pts) if (q[4] != null) controls.push([q[3], q[4], 'cut'])
  if (line.ends?.[1] != null) controls.push([line.len, line.ends[1], 'portal'])
  for (const s of line.src ?? []) controls.push([s[0], s[1], 'src'])
  controls.sort((a, b) => a[0] - b[0])
  const s = p[3]
  let a = null,
    b = null
  for (const c of controls) {
    if (c[0] <= s) a = c
    else {
      b = c
      break
    }
  }
  const shallow = line.k === 'road' || line.k === 'foot'
  if (!a && !b) return p[2] - (shallow ? Math.min(P.ddeep, 15) : P.ddeep)
  const dip = shallow ? Math.min(P.dmax, 12) : P.dmax
  if (a && b) return a[1] + ((b[1] - a[1]) * (s - a[0])) / Math.max(1, b[0] - a[0]) - Math.min(dip, (s - a[0]) / P.grad, (b[0] - s) / P.grad)
  const c = a || b
  return c[2] === 'src' ? c[1] : c[1] - Math.min(P.ddeep, Math.abs(s - c[0]) / P.grad)
}

const tunnels = A.lines
  .filter((l) => l.tunnel)
  .map((l) => ({
    k: l.k,
    name: l.name ?? null,
    // [x, z, level of the tunnel's centre line] in model metres (x east, z south, y above ODN)
    pts: l.pts.map((p) => [r1(p[0]), r1(p[1]), r1(tunnelLevel(l, p))]),
  }))
const basements = U.basements.map((b) => ({ name: b.name ?? null, ring: dec(b.p).map(r1), ground: b.b, storeys: b.n }))
const indoor = U.indoor
  .filter((o) => Math.min(...o.lv) < 0)
  .map((o) => ({
    kind: o.kind,
    name: o.name ?? null,
    levels: o.lv,
    ground: o.g,
    ...(o.p ? { ring: dec(o.p).map(r1) } : { line: dec(o.line).map(r1) }),
  }))
const slabs = U.structures
  .filter((s) => s.slabs && s.p)
  .map((s) => ({ name: s.place, ring: dec(s.p).map(r1), slabs: s.slabs }))
const out = {
  meta: {
    built: new Date().toISOString().slice(0, 10),
    from: ['londat cwplans/docklands/data/area.js (' + A.meta.built + ')', 'londat cwplans/docklands/data/under.js (' + U.meta.built + ')'],
    licence: 'ODbL 1.0',
    attribution: '© OpenStreetMap contributors',
    frame: 'Docklands model frame: x = E - 537550, z = -(N - 180300), y metres above ODN',
    rule: 'tunnel levels modelled (Moglob below-ground rule), params ' + JSON.stringify(PARAMS),
    storey: PARAMS.storey,
  },
  tunnels,
  basements,
  indoor,
  slabs,
}
const file = path.join(ROOT, 'public/moglob/under.json')
fs.writeFileSync(file, JSON.stringify(out))
console.log(file, (fs.statSync(file).size / 1024).toFixed(0) + ' kB', { tunnels: tunnels.length, basements: basements.length, indoor: indoor.length, slabs: slabs.length })
