// Work clothes in the human rig's rest pose. All pattern measurements are in mm.
const sides = [-1, 1]

// Cut a curved panel from horizontal sections [height, left edge, right edge].
// Follow the front of the jacket between sections. Turn the hem in at each
// side so the lapels and other raised pieces also have depth in profile.
function panel(g, rows, colour, lift, roll = 0, material = 'cloth') {
  const columns = Math.max(2, ...rows.map(([, l, r]) => Math.ceil(Math.abs(r - l) / 23)))
  const point = ([y, l, r], t) => g.front(y, l + (r - l) * t, lift + 4 * roll * t * (1 - t))
  const hem = ([, y, z]) => g.front(y, z, 0)
  let prev
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i]
    const count = Math.ceil((b[0] - a[0]) / 20)
    for (let j = i === 1 ? 0 : 1; j <= count; j++) {
      const row = a.map((value, k) => value + (b[k] - value) * j / count)
      if (row[1] > row[2]) [row[1], row[2]] = [row[2], row[1]]
      const line = Array.from({ length: columns + 1 }, (_, k) => point(row, k / columns))
      if (prev) {
        for (let k = 0; k < columns; k++)
          g.patch([prev[k], line[k], line[k + 1], prev[k + 1]], colour, 'body', material)
        g.patch([line[0], prev[0], hem(prev[0]), hem(line[0])], colour, 'body', material)
        g.patch([prev[columns], line[columns], hem(line[columns]), hem(prev[columns])],
          colour, 'body', material)
      }
      if (!prev || (i === rows.length - 1 && j === count)) {
        for (let k = 0; k < columns; k++) {
          const edge = [line[k], line[k + 1], hem(line[k + 1]), hem(line[k])]
          g.patch(prev ? edge.reverse() : edge, colour, 'body', material)
        }
      }
      prev = line
    }
  }
}

function button(g, y, z, lift, radius, colour, material = 'metal') {
  g.oval(g.front(y, z, lift), [4, radius, radius], colour, 'body', material, 12)
}

function jacket(g, f) {
  const facing = f ? '#514967' : '#354f6d'
  const lapel = f ? '#453f5d' : '#2d4562'
  const lining = f ? '#f1e3d5' : '#deebf3'
  const buttonColour = f ? '#c69b65' : '#7c6a54'
  const close = f ? 1100 : 1064
  g.loft([[1384, 0, 0, 95, 95], [1436, 0, 0, 87, 80], [1463, 0, 0, 79, 77]],
    lining, 'body', 'cloth', {
      warp: ([x, y, z], a, j) => [x, y - j * 11 * Math.max(0, Math.cos(a)), z],
    })
  panel(g, [[close, -4, 4], [1190, -36, 36], [1350, -78, 78], [1420, -69, 69]], lining, 4)

  // Notched lapels. The lower blade covers both sides of the tie where
  // the jacket closes. The turned shirt collar lies over the top blade.
  for (const s of sides) {
    const mirror = rows => rows.map(([y, a, b]) => [y, s * a, s * b])
    panel(g, mirror([[close, 0, 7], [1190, 29, 74], [1325, 60, 137],
      [1342, 64, 145], [1359, 68, 94]]), lapel, 12, 6)
    panel(g, mirror([[1353, 66, 81], [1373, 67, 123], [1418, 57, 84]]), facing, 12, 5)
    panel(g, mirror([[1340, 48, 52], [1394, 12, 70], [1421, 42, 61]]), '#faf7ef', 14, 4)
  }
  panel(g, [[924, 9, 13], [close, 9, 13]], f ? '#241f34' : '#19263a', 3)
  for (const y of [close - 8, close - 106]) button(g, y, -4, 5, 11, buttonColour)
  if (f) {
    // Asymmetric silk neckerchief tucked into the blouse.
    panel(g, [[1218, -13, -9], [1250, -36, 3], [1325, -23, 24],
      [1385, 4, 27]], '#ac483b', 10, 7, 'silk')
    panel(g, [[1280, 19, 24], [1304, -10, 32], [1379, 4, 25]], '#e88454', 17, 5, 'silk')
    panel(g, [[1370, 12, 22], [1388, -23, 39], [1418, -50, 53]], '#ca5b44', 19, 5, 'silk')
    g.oval(g.front(1378, 14, 24), [15, 21, 23], '#d06949', 'body', 'silk', 16)
    button(g, 1375, 14, 36, 9, buttonColour)
  } else {
    panel(g, [[close + 13, -4, 4], [1190, -31, 31], [1370, -14, 14]], '#87263d', 8, 4, 'silk')
    for (const y of [1194, 1248, 1302, 1356]) {
      const w = 29 - (y - 1194) * 0.093
      g.pipe([g.front(y - 8, -w, 9), g.front(y, 0, 12), g.front(y + 8, w, 9)],
        2, '#e4ad76', 'body', 'silk', 6)
    }
    panel(g, [[1366, -13, 13], [1398, -26, 26], [1405, -20, 20]], '#952a41', 15, 12, 'silk')
    panel(g, [[1215, -141, -94], [1241, -130, -107], [1251, -124, -121]], lining, 5)
    panel(g, [[1208, -146, -83], [1223, -146, -83]], facing, 9, 2)
  }
}

// The F mesh has a broader sweep of hair above the temples. Fit the bands
// at the same height on both meshes, just under the 1645 mm cut.
function headwear(g, f, theatre) {
  const x = f ? 19 : -10, rx = f ? 130 : 121, rz = f ? 127 : 97
  const ring = (y, ease, dx = 0) => [y, x + dx, 0, rx + ease, rz + ease]
  const cloth = theatre ? '#329d96' : '#faf6ed'
  const band = theatre ? '#196e70' : '#e8e1d2'
  g.loft([ring(1637, -2), ring(1640, 2), ring(theatre ? 1663 : 1707, 3),
    ring(theatre ? 1667 : 1711, 0)], band, 'head', 'cloth', { n: 40 })
  if (theatre) {
    g.loft([ring(1658, 0), ring(1663, 6), ring(1700, 7, -6), ring(1738, 1, -12),
      ring(1754, -12, -15), ring(1762, -42, -15), ring(1764, -80, -15)],
      cloth, 'head', 'cloth', { n: 40 })
    const back = x - rx - 5
    g.oval([back, 1650, 0], [12, 13, 19], band, 'head', 'cloth', 12)
    for (const s of sides) {
      g.pipe([[back, 1653, 0], [back - 6, 1663, 29 * s], [back - 8, 1658, 48 * s],
        [back - 8, 1647, 39 * s], [back - 4, 1648, 5 * s],
        [back - 8, 1613, 14 * s], [back - 4, 1575 + 9 * s, 24 * s]],
        5, band, 'head', 'cloth')
    }
    return
  }

  // Pleated linen. Narrow valleys at the band open out over the crown.
  const crown = [[1705, 0, 0], [1735, 18, 8], [1804, 34, 12], [1831, 28, 9],
    [1850, 9, 6], [1861, -24, 2], [1865, -74, 0]]
  const folds = 20
  g.loft(crown.map(([y, ease]) => ring(y, ease)), cloth, 'head', 'cloth', {
    n: 6 * folds,
    warp: ([x, y, z], a, j) => {
      const fullness = crown[j][2]
      const fold = (1 + Math.cos(folds * a + 0.5 * Math.sin(3 * a))) / 2
      const r = fullness * (1 - fold * fold)
      return [x + r * Math.cos(a), y + 0.27 * fullness * Math.sin(3 * a), z + r * Math.sin(a)]
    },
  })
}

function surgeon(g, f) {
  headwear(g, f, true)
  const dark = '#105d60'
  g.loft([[1409, 0, 0, 80, 82], [1445, 0, 0, 78, 77], [1452, 0, 0, 74, 73]],
    '#dbeae4', 'body', 'cloth', {
      warp: ([x, y, z], a, j) => [x, y - j * 9 * Math.max(0, Math.cos(a)), z],
    })
  panel(g, [[1302, -3, 3], [1428, -69, 69]], '#dbeae4', 4)
  for (const s of sides) {
    panel(g, [[1275, 0, 3 * s], [1301, 0, 25 * s], [1428, 64 * s, 92 * s]], dark, 7, 2)
  }

  // One continuous rubber tube over the neck, with bell and curved binaurals.
  const rubber = '#152a3b', steel = '#c4d3d6'
  const front = (y, z) => g.front(y, z, 15)
  g.pipe([front(1190, -75), front(1230, -83), front(1280, -91), front(1330, -97),
    front(1380, -99), front(1410, -94), [37, 1435, -89], [-22, 1443, -89],
    [-77, 1443, -62], [-97, 1443, 0], [-77, 1443, 62], [-22, 1443, 89],
    [37, 1435, 89], front(1410, 94), front(1380, 99), front(1330, 98), front(1286, 91)],
    6, rubber, 'body', 'rubber', 10)
  g.oval(front(1285, 91), [8, 13, 10], rubber, 'body', 'rubber', 12)
  for (const s of sides) {
    const fork = (y, d) => front(y, 91 + d * s)
    g.pipe([fork(1285, 0), fork(1267, 15), fork(1247, 25)], 5, rubber, 'body', 'rubber')
    g.pipe([fork(1248, 25), fork(1224, 35), fork(1192, 41), fork(1166, 39),
      fork(1152, 26), fork(1150, 18)], 3.5, steel, 'body', 'metal')
    g.oval(fork(1150, 16), [6, 6, 9], rubber, 'body', 'rubber', 12)
  }
  g.pipe([front(1198, -76), front(1171, -73)], 6.5, steel, 'body', 'metal')
  g.oval(front(1166, -73), [13, 25, 25], steel, 'body', 'metal')
  g.oval(g.front(1166, -73, 25), [5, 21, 21], rubber, 'body', 'rubber', 16)
  button(g, 1166, -73, 29, 17, '#e0e5dd')

  // Clip a generic portrait card to the pocket. No lettering or hospital mark.
  panel(g, [[1008, -123, -48], [1020, -137, -34], [1113, -137, -34]], '#20837d', 5)
  panel(g, [[1100, -137, -34], [1114, -137, -34]], dark, 7)
  panel(g, [[1044, -121, -42], [1098, -121, -42]], '#ebede5', 11)
  panel(g, [[1086, -121, -42], [1099, -121, -42]], '#346385', 13)
  g.box(g.front(1107, -82, 13), [8, 28, 15], steel, 'body', 'metal', 2)
  button(g, 1073, -60, 13, 7, '#547787', 'cloth')
  panel(g, [[1051, -72, -48], [1062, -67, -53]], '#547787', 14)
}

function baker(g, f) {
  headwear(g, f, false)
  const apron = '#3b4752', facing = '#f7f2e7', strap = '#925330', brass = '#cd9951'
  g.loft([[1387, 0, 0, 98, 98], [1421, 0, 0, 92, 88],
    [1461, 0, 0, 82, 82], [1465, 0, 0, 80, 80]], facing)
  g.loft([[1456, 0, 0, 84, 84], [1461, 0, 0, 83, 83]], apron)
  panel(g, [[1200, -69, 69], [1360, -73, 73], [1410, -43, 43]], facing, 4)
  g.pipe([g.front(1200, -69, 5), g.front(1250, -70, 5), g.front(1300, -71, 5),
    g.front(1360, -73, 5), g.front(1410, -43, 5), [89, 1430, -15], [83, 1458, 0]], 2.2, apron)
  for (const s of sides) {
    for (const y of [1248, 1301, 1354]) button(g, y, s * 49, 7, 9, '#313943', 'rubber')
    panel(g, [[1190, s * 67, s * 91], [1270, s * 74, s * 98],
      [1370, s * 88, s * 113], [1412, s * 83, s * 106]], strap, 10, 2, 'leather')
    button(g, 1201, s * 79, 15, 7, brass)
  }
  g.pipe([g.front(1408, -95, 8), g.front(1421, -95, 12), [27, 1439, -99],
    [-22, 1444, -102], [-61, 1442, -84], [-96, 1446, -45], [-103, 1446, 0],
    [-96, 1446, 45], [-61, 1442, 84], [-22, 1444, 102], [27, 1439, 99],
    g.front(1421, 95, 12), g.front(1408, 95, 8)], 10, strap, 'body', 'leather')
  panel(g, [[995, -144, 144], [1045, -123, 123], [1140, -100, 100],
    [1220, -97, 97]], apron, 8, 1)
  panel(g, [[1209, -97, 97], [1220, -97, 97]], '#495968', 10)
  panel(g, [[1045, -67, 67], [1129, -67, 67]], '#414f5d', 12)
  for (const s of sides) {
    g.pipe([g.front(1129, 64 * s, 14), g.front(1090, 64 * s, 14),
      g.front(1048, 64 * s, 14), g.front(1048, 34 * s, 14), g.front(1048, 0, 14)],
      1.4, '#a7997d', 'body', 'cloth', 5)
  }
}

export function addTailoring(g, look, f) {
  if (look === 'business') jacket(g, f)
  if (look === 'surgeon') surgeon(g, f)
  if (look === 'baker') baker(g, f)
}
