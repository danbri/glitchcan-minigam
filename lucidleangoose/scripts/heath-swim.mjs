import {treadRing,treadOptions} from './heath-cut.mjs'
// Two open-water racing suits. All sections are in the walker's rest space (mm).
// A section is [height, forward offset, lateral offset, depth radius, half width].
const graphite = '#101929'
const pearl = '#e8f6f2'
const kits = [
  { skin: '#976b55', suit: '#19233b', panel: '#2057a3', trim: '#ff773c', cap: '#ff602b' },
  { skin: '#cfab97', suit: '#152347', panel: '#007f93', trim: '#61f1d6', cap: '#00a699' },
]

// Wrap fabric insets around a loft. The long edges can sweep independently
// across the section as the cut changes between waist, ribs and shoulders.
function inset(g, rows, side, part, colour, columns, edge, lift = 3) {
  let prev
  for (const [y, x, z, rx, rz] of rows) {
    const [start, end] = edge(y)
    const row = Array.from({ length: columns + 1 }, (_, i) => {
      const a = start + ((end - start) * i) / columns
      return [x + (rx + lift) * Math.cos(a), y, z + side * (rz + lift) * Math.sin(a)]
    })
    if (prev) {
      for (let i = 0; i < columns; i++) {
        const quad = [prev[i], row[i], row[i + 1], prev[i + 1]]
        g.patch(side > 0 ? quad : quad.reverse(), colour, part, 'silk')
      }
    }
    prev = row
  }
}

function suit(g, f, kit) {
  const rows = [
    [757, -9, 0, 49, 88],
    [782, -12, 0, 76, 128],
    [816, -13, 0, 101, 158],
    [851, -12, 0, 111, f ? 178 : 171],
    [888, -9, 0, 113, f ? 181 : 174],
    [930, -3, 0, 106, f ? 172 : 167],
    [973, 3, 0, 99, f ? 155 : 160],
    [1018, 5, 0, f ? 91 : 101, f ? 138 : 154],
    [1057, 6, 0, f ? 87 : 102, f ? 130 : 151],
    [1094, 4, 0, f ? 88 : 102, f ? 129 : 153],
    [1135, 1, 0, f ? 94 : 104, f ? 135 : 161],
    [1182, -2, 0, f ? 102 : 109, f ? 143 : 173],
    [1220, 4, 0, f ? 113 : 116, f ? 150 : 181],
    [1251, 5, 0, f ? 117 : 118, f ? 154 : 186],
    [1284, 0, 0, f ? 112 : 115, f ? 157 : 189],
    [1320, -7, 0, f ? 100 : 108, f ? 165 : 196],
    [1350, -11, 0, f ? 91 : 101, f ? 172 : 202],
    [1370, -14, 0, f ? 85 : 95, f ? 168 : 196],
    [1386, -15, 0, f ? 78 : 89, f ? 150 : 179],
    [1398, -16, 0, f ? 73 : 84, f ? 119 : 147],
    [1411, -15, 0, f ? 70 : 79, f ? 87 : 105],
    [1422, -13, 0, f ? 68 : 77, f ? 72 : 82],
  ]
  g.loft(rows, kit.suit, 'body', 'cloth', { n: 36 })

  const panels = rows.slice(4, -2)
  const front = (y) => 0.51 + Math.abs(y - (f ? 1080 : 1230)) * (f ? 0.0022 : 0.002)
  const back = (y) => 2.56 - Math.abs(y - 1090) * 0.002
  for (const side of [-1, 1]) {
    inset(g, panels, side, 'body', kit.panel, 7, (y) => [front(y), back(y)])
    inset(g, panels, side, 'body', kit.trim, 1, (y) => [front(y) - 0.075, front(y)], 4)
    inset(g, panels, side, 'body', kit.trim, 1, (y) => [back(y), back(y) + 0.042], 4)
    // Shoulder flashes taper towards the clavicle.
    inset(g, rows.slice(14, 20), side, 'body', pearl, 1, (y) => {
      const a = 0.70 - (y - 1284) * 0.004
      return [a, a + 0.03 + (y - 1284) * 0.0009]
    })
  }

  // A rear zip on the sleeveless suit, a front zip on the short-sleeved one.
  const direction = f ? -1 : 1
  const zip = rows.slice(8).map(([y, x, , rx]) => [x + direction * (rx + 2), y, 0])
  g.pipe(zip, 5, graphite, 'body', 'rubber', 8)
  g.box([zip.at(-2)[0] + 4 * direction, 1406, 0], [7, 25, 11], pearl, 'body', 'metal', 2)
  g.loft(
    [[1414, -14, 0, f ? 72 : 81, f ? 85 : 99], [1421, -13, 0, f ? 71 : 80, f ? 77 : 86],
      [1431, -12, 0, f ? 70 : 79, f ? 75 : 84]],
    kit.trim, 'body', 'silk', { n: 28 },
  )
}

export function arm(g, f, kit, side, bare=false) {
  const rows = [
    [795, -18, 225, 26, 21], [808, -18, 225, 32, 25], [826, -19, 225, 31, 25],
    [855, -20, 224, 31, 26], [907, -20, 223, 36, 31], [955, -18, 222, 41, 37],
    [984, -16, 220, 44, 39], [1008, -16, 218, 43, 38], [1032, -19, 216, 38, 35],
    [1050, -23, 215, 36, 34], [1067, -23, 213, 36, 35], [1086, -20, 210, 36, 33],
    [1116, -16, 206, 43, 37], [1155, -13, 200, 49, 42], [1190, -11, 195, 51, 44],
    [1228, -12, 190, 50, 44], [1260, -13, 186, 51, 45], [1294, -13, 181, 59, 50],
    [1321, -11, 177, 64, 54], [1348, -10, 171, 63, 54], [1368, -11, 165, 56, 49],
    [1385, -13, 159, 40, 38], [1393, -15, 150, 22, 24],
  ].map(([y, x, z, rx, rz]) => {
    const k = f ? 1 : 1 + Math.min(0.16, 0.065 + (y - 795) * 0.0003)
    return [y, x, side * (z + (f ? 0 : y < 955 ? 20 : 22)), rx * k, rz * k]
  })
  g.loft(f || bare ? rows : rows.slice(0, 16), kit.skin, 'arm', 'skin', { n: 20 })
  if(bare)return
  if (!f) {
    const sleeve = rows.slice(14).map(([y, x, z, rx, rz]) => [y, x, z, rx + 4, rz + 4])
    g.loft(sleeve, kit.panel, 'arm', 'cloth', { n: 24 })
    const [, x, z, rx, rz] = sleeve[0]
    g.loft([[1185, x, z, rx, rz], [1203, x, z, rx + 2, rz + 3]], kit.trim, 'arm', 'silk', { n: 24 })
    inset(g, sleeve, side, 'arm', kit.suit, 2, (y) => [1.2 + (y - 1190) * 0.003, 1.95])
  }
  if (side === -1) {
    // Low-profile lap watch over the wrist.
    const z = side * (f ? 224 : 244)
    g.loft([[832, -20, z, 35, 30], [856, -20, z, 36, 31]], graphite, 'arm', 'rubber', { n: 18 })
    g.box([-18, 844, z - 30], [36, 38, 10], kit.trim, 'arm', 'rubber', 4)
    g.box([-18, 844, z - 35], [30, 33, 5], graphite, 'arm', 'glass', 2)
  }
}

export function leg(g, f, kit, side, bare=false) {
  // Narrow Achilles, asymmetric calf belly and the forward step at the kneecap.
  const shin = [
    [-19, 1, 77, 33, 25], [1, 0, 77, 35, 29], [17, -2, 77, 34, 30],
    [35, -4, 77, 33, 27], [68, -6, 77, 34, 26], [122, -8, 78, 37, 30],
    [171, -12, 79, 42, 35], [219, -17, 80, 49, 42], [263, -21, 81, 56, 49],
    [295, -21, 83, 58, 51], [324, -17, 85, 56, 49], [359, -11, 86, 50, 45],
    [386, -7, 87, 47, 43], [406, -3, 87, 47, 43], [428, -2, 86, 49, 45],
    [448, -2, 86, 50, 45], [465, -3, 86, 50, 45], [492, 0, 86, 54, 50],
    [519, 2, 86, 59, 54], [544, 3, 86, 63, 58],
  ]
  const thigh = [
    [507, 2, 86, 60, 57], [534, 4, 86, 66, 60], [570, 5, 86, 70, 64],
    [615, 6, 87, 79, 69], [663, 7, 88, 87, 76], [705, 5, 89, 92, 81],
    [751, -1, 90, 98, 86], [790, -9, 91, 101, 89], [821, -15, 91, 101, 89],
    [852, -16, 90, 98, 87], [878, -12, 86, 86, 77], [907, -7, 78, 65, 67],
  ]
  const fit = ([y, x, z, rx, rz]) => {
    const k = f ? 1 : 1 + Math.min(0.105, Math.max(0, (806 - y) * 0.00037))
    return [y, x, side * z, rx * k, rz * k]
  }
  g.loft(shin.map(fit), kit.skin, 'leg', 'skin', { n: 20 })
  if(bare)return
  const shorts = thigh.map(fit)
  g.loft(shorts, kit.suit, 'leg', 'cloth', { n: 24 })
  const panels = shorts.slice(0, 10)
  const edge = (y) => 0.69 + (y - 507) * 0.0024
  inset(g, panels, side, 'leg', kit.panel, 5, (y) => [edge(y), 2.03 - (y - 507) * 0.0008])
  inset(g, panels, side, 'leg', kit.trim, 1, (y) => [edge(y) - 0.083, edge(y)], 4)
  g.loft([[502, 2, 86, 61, 58], [518, 3, 86, 65, 61]].map(fit),
    kit.trim, 'leg', 'silk', { n: 24 })
}

export function slide(g, f, kit, side) {
  const z = side * 77
  const w = f ? 46 : 49
  const tread = treadRing(side)
  g.loft(
    [tread, [-78, 52.5, z, 107.5, w], [-62, 52.5, z, 107.5, w]],
    graphite, 'foot', 'rubber', treadOptions(tread, 0.54),
  )
  g.loft([[-66, 52.5, z, 107.5, w + 1], [-61, 52.5, z, 107.5, w + 1]],
    kit.trim, 'foot', 'rubber', { n: 24, shape: 0.54 })
  g.loft(
    [[-62, 36, z, 75, w - 10], [-53, 39, z, 82, w - 6], [-39, 39, z, 84, w - 6],
      [-28, 30, z, 73, w - 8], [-11, 13, z, 52, w - 14], [4, 3, z, 35, w - 18]],
    kit.skin, 'foot', 'skin', { n: 20, shape: 0.79 },
  )
  for (let i = 0; i < 5; i++) {
    const r = 11.5 - i * 1.2
    g.oval([123 - i * i, -50, z + side * (-29 + i * 15)], [23 - i, r, r], kit.skin, 'foot', 'skin', 10)
  }
  // Bonded rubber strap follows the instep.
  g.loft(
    [[-64, 74, z, 35, w + 1], [-42, 74, z, 35, w + 1], [-26, 73, z, 34, w - 2],
      [-14, 69, z, 31, w - 10], [-7, 63, z, 26, w - 21], [-4, 57, z, 20, 14]],
    kit.panel, 'foot', 'rubber', { n: 20, shape: 0.5 },
  )
  for (const x of [63, 79]) {
    g.pipe([[x, -51, z + side * (w + 2)], [x, -28, z + side * w],
      [x - 4, -14, z + side * (w - 10)], [x - 8, -6, z + side * (w - 21)],
      [x - 10, -3, z]], 3, pearl, 'foot', 'rubber', 6)
  }
}

function cap(g, f, kit) {
  const base = f ? 1630 : 1640
  const cx = f ? 18 : -11
  const rx = f ? 128 : 121
  const rz = f ? 128 : 96
  const rows = [
    [0, 1], [8, 1.012], [25, 1.01], [46, 0.975], [65, 0.907], [84, 0.806],
    [101, 0.66], [114, 0.495], [123, 0.306], [128, 0.14], [129, 0.048],
  ].map(([h, k]) => [base + h, cx - h * 0.036, 0, rx * k, rz * k])
  g.loft(rows, kit.cap, 'head', 'rubber', { n: 36 })
  g.loft([[base, cx, 0, rx + 1, rz + 1], [base + 7, cx, 0, rx + 3, rz + 3]],
    kit.suit, 'head', 'rubber', { n: 36 })

  const y = base + 33
  const x = cx + rx
  g.pipe([[x + 9, y, -16], [x + 12, y + 4, 0], [x + 9, y, 16]], 4, graphite, 'head', 'rubber')
  for (const side of [-1, 1]) {
    // Two straps split at the temples. Their tension holds the lenses over the brow.
    for (const slope of [-1, 1]) {
      const strap = Array.from({ length: 16 }, (_, i) => {
        const angle = 0.43 + ((Math.PI - 0.43) * i) / 15
        const h = 33 + slope * i * 0.95
        const k = h < 25 ? 1.01 : 1.01 - (h - 25) * 0.00167
        return [cx - h * 0.036 + (rx * k + 3) * Math.cos(angle), base + h,
          side * (rz * k + 3) * Math.sin(angle)]
      })
      g.pipe(strap, 3.8, graphite, 'head', 'rubber', 6)
    }
    const z = 37 * side
    g.oval([x - 4, y, z], [18, 22, 34], graphite, 'head', 'rubber', 16)
    g.oval([x + 4, y, z], [14, 19, 30], pearl, 'head', 'rubber', 16)
    g.oval([x + 8, y, z], [13, 16, 27], '#16628a', 'head', 'glass', 16)
    g.pipe([[x + 20, y + 7, z - 7], [x + 19, y + 10, z + 6]], 1.8, '#9ee6fd', 'head', 'reflect', 6)
    inset(g, rows.slice(4, 10), side, 'head', pearl, 1, (height) => {
      const a = 1.12 + (height - base - 65) * 0.008
      return [a, a + 0.16]
    })
  }
}

export function addSwim(g, f) {
  const kit = kits[Number(f)]
  suit(g, f, kit)
  for (const side of [-1, 1]) {
    arm(g, f, kit, side)
    leg(g, f, kit, side)
    slide(g, f, kit, side)
  }
  cap(g, f, kit)
}
