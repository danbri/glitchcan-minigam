import { ShapeUtils, Vector2 } from 'three'
import { towerGeometry } from '../../worlds/london.js'
import { rooftops } from '../../worlds/londonFacade.js'
import { londonContext } from '../../worlds/london-context.js'
import { nightTable } from '../night-windows.js'
import { compileField } from '../field-program.js'
import { foxPose } from '../../worlds/fox-pose.js'
import { gullPose, gullPerchHeight } from '../../worlds/gull-pose.js'
import fox from '../../../public/wildlife/fox.json' with { type: 'json' }
import gull from '../../../public/wildlife/gull.json' with { type: 'json' }
import { position } from './company.js'

const quay = 3.8
export const deck = 4.08,
  post = deck + 0.54
export const views = {
  river: [[-910, 9, 12], [0, 72, 158], 0.436],
  skyline: [[-1120, 182, -178], [0, 65, 20], 0.282],
  aerial: [[-680, 710, -830], [-50, 35, 60], 0.304],
  pier: [[-932.34, 4.76, 20.15], [-930, 4.56, 20.47], 0.418],
  fox: [[-931.42, 4.44, 20.61], [-930.04, 4.39, 20.01], 0.407],
  gull: [[-930.94, 4.94, 20.64], [-929.6, 4.81, 21.19], 0.269],
  bend: [[-881.7, 6, 1136.9], [-134.32, 102, 73.22], 0.24],
}
// The run controller clears the circumscribed discs of these same post caps.
export const pierPosts = [18.5, 23, 21.19].flatMap((z) =>
  (z === 21.19 ? [-929.6] : [-929.6, -933.5, -938]).map((x) => ({ x, z, r: 0.295 / Math.SQRT2 })),
)

export function wildlife() {
  const vixen = compileField(fox),
    perch = compileField(gull),
    flight = compileField(gull)
  const pair = [
    position(
      {
        name: 'Fox',
        program: vixen,
        animal: 1,
        pose(t) {
          vixen.update(
            foxPose({
              time: t,
              alert: 0.66 + 0.3 * Math.sin(t * 1.04),
              look: 0.43 * Math.sin(0.92 * t) - 0.16,
            }),
          )
        },
      },
      1,
      -930,
      20,
      -0.58,
    ),
    position(
      {
        name: 'Gull',
        program: perch,
        animal: 2,
        pose(t) {
          perch.update(gullPose({ time: t, fold: 1, look: 0.64 * Math.sin(t * 1.52) + 0.14 }))
        },
      },
      2,
      -929.6,
      21.19,
      -2.28,
    ),
    position(
      {
        name: 'Gull',
        program: flight,
        animal: 2,
        pose(t) {
          const a = t * 0.24
          this.yaw = Math.atan2(18 * Math.cos(a), 32 * Math.sin(a))
          this.matrix
            .makeRotationY(this.yaw)
            .setPosition(-886 + 18 * Math.sin(a), 9.42 + 1.38 * Math.cos(2 * a), 19 - 32 * Math.cos(a))
          this.inverse.copy(this.matrix).invert()
          flight.update(
            gullPose({
              time: t,
              phase: 19 * t,
              power: 0.3 + 0.29 * Math.sin(t * 1.2),
              bank: 0.34,
              look: 0.2,
            }),
          )
        },
      },
      2,
      -886,
      -13,
      0,
    ),
  ]
  for (const [i, y] of [deck, post + gullPerchHeight].entries()) {
    pair[i].matrix.elements[13] = y
    pair[i].inverse.copy(pair[i].matrix).invert()
  }
  return pair
}
function ring(p) {
  const a = []
  for (let i = 0; i < p.length; i += 2) a.push(new Vector2(p[i] / 10, p[i + 1] / 10))
  return a
}
// x east, y metres ODN, z south. Only map rings are in decimetres.
export function waterfront(map) {
  const points = [],
    indices = [],
    lights = []
  const add = (x, y, z, k) => points.push(x, y, z, k)
  function fill([outer, ...holes], y, k) {
    let offset = points.length / 4
    const tris = ShapeUtils.triangulateShape(outer, holes)
    for (const loop of [outer, ...holes]) for (const p of loop) add(p.x, y, p.y, k)
    for (const tri of tris) indices.push(offset + tri[0], offset + tri[1], offset + tri[2])
  }
  function quad(a, b, c, d, k) {
    const i = points.length / 4
    for (const v of [a, b, c, d]) add(...v, k)
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function box(x, y, z, w, h, d, k) {
    const a = x - w / 2,
      b = x + w / 2,
      c = z - d / 2,
      e = z + d / 2
    const path = [
      [a, y, c],
      [a, y, e],
      [b, y, e],
      [b, y, c],
    ]
    const top = path.map(([x, y, z]) => [x, y + h, z])
    quad(...top, k)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      quad(path[i], path[j], top[j], top[i], k)
    }
  }
  for (const poly of map.land) {
    const paths = poly.map(ring)
    fill(paths, quay, 0)
    // Closed interior rings are dock basins. Keep their own still surface.
    for (const [j, path] of paths.entries()) {
      if (j) fill([path], 0, 5)
      let carried = 0
      for (let i = 0; i < path.length; i++) {
        const a = path[i],
          b = path[(i + 1) % path.length],
          l = a.distanceTo(b)
        quad([a.x, -3, a.y], [b.x, -3, b.y], [b.x, quay, b.y], [a.x, quay, a.y], 1)
        for (; carried < l; carried += 18) {
          const p = a.clone().lerp(b, carried / l)
          if (Math.abs(p.x) < 2200 && Math.abs(p.y) < 1700) lights.push(p.x, 6, p.y, 1)
        }
        carried -= l
      }
    }
  }
  for (const poly of map.parks) fill(poly.map(ring), 3.89, 2)
  for (const [bridge, raw] of map.roads) {
    const path = ring(raw),
      y = bridge ? 7.8 : 3.98
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i],
        l = a.distanceTo(b)
      if (l < 0.1) continue
      const x = (3 * (a.y - b.y)) / l,
        z = (3 * (b.x - a.x)) / l
      quad([a.x - x, y, a.y - z], [b.x - x, y, b.y - z], [b.x + x, y, b.y + z], [a.x + x, y, a.y + z], 3)
      for (let j = 9; j < l; j += 35)
        lights.push(a.x + ((b.x - a.x) * j) / l + x, y + 3, a.y + ((b.y - a.y) * j) / l + z, 2)
    }
  }
  // A fictional timber landing projecting from the Rotherhithe bank.
  box(-938, deck - 0.35, 20.6, 18, 0.35, 4.8, 6)
  for (const { x, z } of pierPosts) {
    box(x, -3, z, 0.28, post + 3, 0.28, 7)
    box(x, post - 0.095, z, 0.295, 0.068, 0.295, 8)
    box(x, post - 0.29, z, 0.294, 0.044, 0.294, 8)
  }
  for (const z of [18.45, 22.95]) {
    box(-933.5, deck + 0.42, z, 8, 0.13, 0.13, 7)
    box(-933.5, deck + 0.13, z, 8, 0.06, 0.08, 8)
  }
  // Fast catamaran. Local coordinates are moved with its wake in WGSL.
  // Each cross-section narrows and rakes towards the stem (+Z).
  function loft(x, stations, k) {
    let prev
    for (const [z, bottom, beam, top, offset = 0] of stations) {
      const w = beam * 0.5
      const row = [
        [x - w, bottom, z],
        [x + w, bottom, z],
        [x + w, top, z + offset],
        [x - w, top, z + offset],
      ]
      if (!prev) quad(...row, k)
      else
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4
          quad(prev[i], prev[j], row[j], row[i], k)
        }
      prev = row
    }
    quad(...prev, k)
  }
  for (const s of [-1, 1]) {
    loft(
      s * 2.55,
      [
        [-12, -0.54, 1.45, 1.26],
        [8, -0.54, 1.45, 1.26],
        [12, -0.3, 0.17, 1.44, 2],
      ],
      10,
    )
    for (const z of [-11, -8, 9, 11]) box(s * 3.35, 1.68, z, 0.063, 0.75, 0.063, 11)
    box(s * 3.35, 2.42, 0, 0.08, 0.07, 22, 11)
    box(s * 2.95, 4, -8, 0.62, 1.53, 1.09, 10)
  }
  loft(
    0,
    [
      [-12, 0.95, 7, 1.72],
      [9, 0.95, 7, 1.72],
      [12, 1.21, 5.5, 1.88, 1.3],
    ],
    11,
  )
  box(0, 1.64, -1, 6.52, 0.56, 20, 13)
  loft(
    0,
    [
      [-10, 2.17, 6.5, 3.85],
      [9, 2.17, 6.5, 3.85, -1.6],
    ],
    12,
  )
  loft(
    0,
    [
      [-11, 3.85, 7, 4.19],
      [8, 3.85, 7, 4.19, -0.3],
    ],
    11,
  )
  loft(
    0,
    [
      [1, 4.19, 4.7, 5.48, -0.4],
      [6, 4.19, 4.7, 5.48, 0.55],
    ],
    12,
  )
  box(0, 5.48, 3.65, 5, 0.21, 6.6, 11)
  box(0, 5.69, 3, 0.13, 2.5, 0.13, 11)
  box(0, 7.2, 3, 0.17, 0.13, 1.14, 11)
  box(0, 8.19, 3, 0.27, 0.27, 0.27, 14)
  return { points: new Float32Array(points), indices: new Uint32Array(indices), lights }
}
export async function district(base = '../../../public/london/') {
  const [map, context, night] = await Promise.all(
    ['map', 'context', 'night-use'].map(async (n) => {
      const r = await fetch(base + n + '.json')
      if (!r.ok) throw Error(n + ' map unavailable')
      return r.json()
    }),
  )
  const shore = waterfront(map)
  const towers = towerGeometry(
    map,
    [0, 0.8, 0],
    false,
    {
      vertex(x, y, z) {
        shore.lights.push(x, y, z, 3)
      },
    },
    nightTable(night),
  )
  return {
    ...towers,
    shore,
    outer: londonContext(context).geometry,
    atlas: rooftops(map).image,
    counts: {
      core: map.buildings.length,
      outer: context.buildings.length,
      lamps: shore.lights.length / 4,
    },
  }
}
