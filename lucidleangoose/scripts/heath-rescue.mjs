// Specialist equipment in the Heath rest frame, in mm. The pack and helmet
// have rigid anchors. Garment fittings follow the cloth on the torso.
const black = '#182126', webbing = '#303a3e', steel = '#97a8aa', silver = '#e2e8de'
const naval = '#19273a', royal = '#195080'
const shell = '#f5c417', brass = '#df9c26', lime = '#eaed55'
const ivory = '#e6dfc8', teal = '#23515a', rust = '#b54f32', cyan = '#83edf1'

// The helmet front is open. Each horizontal section sweeps from one
// temple round the back of the head to the other temple. The last value
// is the angle of the cut from the forward direction, in radians.
function arc([y, x, rx, rz, start], end, count) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const a = start + (end - start) * i / count
    return [x + rx * Math.cos(a), y, rz * Math.sin(a)]
  })
}

function strip(g, a, b, color, material) {
  for (let i = 0; i + 1 < a.length; i++)
    g.patch([a[i], b[i], b[i + 1], a[i + 1]], color, 'head', material)
}

function openShell(g, rows, color, material, trim) {
  const rings = rows.map(r => arc(r, 2 * Math.PI - r[4], 32))
  for (let i = 1; i < rings.length; i++) strip(g, rings[i - 1], rings[i], color, material)
  for (const side of [0, 32]) g.pipe(rings.map(r => r[side]), trim, black, 'head', 'rubber')
  g.pipe(rings[0], trim, black, 'head', 'rubber')
}

function brow(g, lower, upper, color) {
  const edge = arc(lower, -lower[4], 24)
  strip(g, edge, arc(upper, -upper[4], 24), color, 'glass')
  g.pipe(edge, 5, black, 'head', 'rubber')
}

function belt(g, radius, color) {
  g.loft([[962, -5, 0, 148, radius], [969, -5, 0, 151, radius + 3],
    [1015, -5, 0, 151, radius + 3], [1022, -5, 0, 148, radius]],
  color, 'body', 'leather', { shape: .83 })
  g.box([149, 993, 0], [21, 55, 77], black, 'body', 'rubber', 6)
  g.box([160, 993, 0], [6, 34, 44], steel, 'body', 'metal', 2)
  g.box([164, 993, 0], [5, 24, 29], color, 'body', 'rubber', 1)
}

function radio(g, z) {
  g.box([131, 1298, z], [53, 103, 61], black, 'body', 'rubber', 8)
  g.box([160, 1305, z], [10, 73, 48], webbing, 'body', 'rubber', 4)
  g.pipe([[139, 1340, z - 16], [139, 1362, z - 16], [122, 1420, z - 12]], 5, black, 'body', 'rubber')
  g.box([139, 1351, z + 12], [17, 16, 18], '#e37738', 'body', 'rubber')
  for (let i = 0; i < 4; i++)
    g.box([165, 1293 + i * 9, z], [3, 4, 34], black, 'body', 'rubber', 1)
  g.box([165, 1332, z - 11], [4, 6, 9], '#a7eaa3', 'body', 'reflect', 1)
}

function policeHat(g, f) {
  // Bowler and custodian. Both have a bound brim and Sillitoe tartan.
  const x = f ? 19 : -8, rx = f ? 139 : 128, rz = f ? 117 : 101
  const brim = f ? 26 : 36
  g.loft([[1634, x, 0, rx + brim - 4, rz + 14], [1639, x, 0, rx + brim, rz + 18],
    [1646, x, 0, rx + 13, rz + 11], [1651, x, 0, rx, rz]], black, 'head', 'leather', { n: 48 })
  const crown = f
    ? [[1712, x, 0, 133, 111], [1739, x, 0, 124, 104], [1759, x, 0, 102, 83], [1766, x, 0, 73, 56]]
    : [[1720, x, 0, 119, 96], [1760, x, 0, 108, 86], [1796, x, 0, 89, 70],
      [1820, x, 0, 60, 48], [1832, x, 0, 27, 21]]
  g.loft([[1642, x, 0, rx, rz], [1685, x, 0, rx, rz], ...crown], naval, 'head', 'cloth', { n: 48 })
  if (!f) {
    g.loft([[1827, x, 0, 45, 30], [1836, x, 0, 29, 24], [1842, x, 0, 15, 14],
      [1851, x, 0, 15, 14], [1856, x, 0, 8, 8]], steel, 'head', 'metal', { n: 20 })
    for (const side of [-1, 1])
      g.pipe([[x, 1684, side * 101], [x, 1720, side * 96], [x, 1760, side * 86],
        [x, 1796, side * 70], [x, 1820, side * 48], [x, 1832, side * 21]], 3, black, 'head', 'cloth')
  }
  const cells = 48
  for (let j = 0; j < 2; j++) {
    const edge = y => arc([y, x, rx + 2, rz + 2, 0], 2 * Math.PI, cells)
    const a = edge(1649 + 16 * j), b = edge(1665 + 16 * j)
    for (let i = 0; i < cells; i++)
      g.patch([a[i], b[i], b[i + 1], a[i + 1]], (i + j) % 2 ? black : silver, 'head', 'cloth')
  }
  // Fictional enamel roundel, clear of the band.
  const h = 1710, front = x + rx - 3
  for (let i = 0; i < 8; i++) {
    const point = (a, r) => [front, h + Math.cos(a) * r, Math.sin(a) * r]
    const a = i * Math.PI / 4
    g.patch([point(a, 29), point(a + .51, 16), point(a, 5), point(a - .51, 16)], silver, 'head', 'metal')
  }
  g.oval([front, h, 0], [7, 18, 18], steel, 'head', 'metal', 14)
  g.oval([front + 4, h, 0], [6, 13, 13], royal, 'head', 'glass', 14)
}

function police(g, f) {
  policeHat(g, f)
  g.loft([[1386, -8, 0, 111, 125], [1428, -9, 0, 100, 106], [1463, -12, 0, 92, 97]],
    naval, 'body', 'cloth')
  radio(g, -87)
  // Body-worn camera, lens surround, record switch and retaining clip.
  g.box([139, 1254, 4], [26, 102, 69], naval, 'body', 'cloth', 6)
  g.box([158, 1256, 4], [31, 83, 62], black, 'body', 'rubber', 7)
  g.oval([175, 1272, 4], [7, 20, 20], steel, 'body', 'metal', 14)
  g.oval([180, 1272, 4], [8, 15, 15], '#0b2334', 'body', 'glass', 14)
  g.oval([186, 1278, 9], [3, 4, 5], '#89b8cf', 'body', 'reflect', 8)
  g.box([175, 1233, 4], [5, 11, 24], '#bc4431', 'body', 'rubber', 2)
  belt(g, f ? 168 : 179, black)
  for (const s of [-1, 1]) {
    const z = s * (f ? 103 : 111)
    g.box([121, 982, z], [51, 117, 69], naval, 'body', 'cloth', 8)
    g.box([147, 1011, z], [13, 49, 70], webbing, 'body', 'leather', 6)
    g.oval([154, 998, z], [4, 7, 7], black, 'body', 'metal', 10)
    g.box([-124, 995, z * .81], [53, 90, 76], naval, 'body', 'cloth', 8)
    g.box([-151, 1016, z * .81], [11, 38, 80], webbing, 'body', 'leather', 5)
  }
}

function fireHelmet(g) {
  // Heat curtain, side shields and up-stowed visor.
  openShell(g, [[1420, -6, 147, 128, 1.28], [1476, -8, 131, 112, 1.21],
    [1550, -5, 138, 115, 1.17]], '#574c40', 'cloth', 4)
  openShell(g, [[1516, -13, 144, 121, 1.37], [1555, -6, 152, 132, 1.15],
    [1602, -2, 155, 133, 1.14], [1649, 4, 154, 132, .76]], shell, 'metal', 6)
  g.loft([[1639, 8, 0, 159, 135], [1650, 8, 0, 163, 138], [1690, 5, 0, 152, 132],
    [1732, -3, 0, 132, 118], [1763, -9, 0, 98, 88], [1781, -13, 0, 58, 54],
    [1787, -15, 0, 18, 17]], shell, 'head', 'metal', { n: 40 })
  g.loft([[1696, -7, 0, 145, 21], [1735, -6, 0, 138, 20], [1771, -4, 0, 109, 17],
    [1790, -9, 0, 74, 15], [1799, -14, 0, 32, 12]], brass, 'head', 'metal', { n: 24, shape: .68 })
  brow(g, [1638, 8, 175, 141, -1.23], [1685, 8, 156, 139, -1.11], '#334651')
  // Silver tape runs round the rear and over the temples.
  strip(g, arc([1665, 8, 163, 140, 1.15], 5.133, 28),
    arc([1686, 6, 158, 137, 1.15], 5.133, 28), silver, 'reflect')
  for (const s of [-1, 1]) {
    g.oval([42, 1611, s * 125], [35, 37, 12], black, 'head', 'rubber', 14)
    g.oval([42, 1611, s * 134], [22, 23, 7], steel, 'head', 'metal', 12)
    g.oval([42, 1611, s * 139], [10, 11, 5], webbing, 'head', 'rubber', 10)
    g.pipe([[36, 1557, s * 111], [58, 1518, s * 78], [85, 1486, s * 46],
      [93, 1485, 0]], 8, black, 'head', 'rubber')
  }
  // Small helmet lamp on the right with a recessed lens.
  g.box([0, 1636, 144], [92, 33, 29], webbing, 'head', 'rubber', 7)
  g.box([39, 1636, 145], [27, 40, 39], black, 'head', 'rubber', 6)
  g.oval([53, 1636, 145], [4, 15, 15], silver, 'head', 'reflect', 14)
}

function fire(g, f) {
  fireHelmet(g)
  g.loft([[1380, -15, 0, 129, 139], [1436, -14, 0, 121, 123], [1461, -11, 0, 114, 119]],
    '#a37b41', 'body', 'cloth')
  belt(g, f ? 174 : 183, webbing)
  // Harness on the jacket, with reflective shoulder tabs.
  for (const s of [-1, 1]) {
    const z = s * (f ? 104 : 113)
    g.loft([[1004, 83, z * 1.29, 16, 22], [1100, 107, z, 21, 24],
      [1220, 124, z * .87, 22, 26], [1312, 120, z * .88, 22, 27],
      [1392, 85, z, 21, 28], [1433, 23, z, 28, 27], [1447, -36, z, 34, 27]],
    webbing, 'body', 'cloth', { n: 14, shape: .55 })
    g.pipe([[-164, 1343, z * .8], [-134, 1403, z], [-83, 1430, z],
      [-34, 1436, z]], 18, webbing, 'body', 'rubber')
    g.loft([[1340, 126, z * .92, 6, 19], [1383, 106, z, 6, 19]],
      silver, 'body', 'reflect', { n: 10, shape: .6 })
    g.box([139, 1148, z * .95], [16, 39, 56], black, 'body', 'rubber', 5)
    g.box([149, 1148, z * .95], [6, 16, 39], steel, 'body', 'metal', 2)
  }
  radio(g, -92)
  // One compressed-air cylinder, protective end caps and a lower valve.
  g.box([-161, 1182, 0], [60, 424, 193], black, 'pack', 'rubber', 16)
  const tank = (rows, color, material) => g.loft(rows.map(([y, r]) => [y, -241, 0, r, r]),
    color, 'pack', material, { n: 24 })
  tank([[965, 24], [988, 54], [1010, 68], [1030, 73], [1363, 73],
    [1384, 69], [1407, 55], [1421, 28]], '#d2ccab', 'metal')
  tank([[966, 25], [984, 55], [1010, 72], [1033, 76]], black, 'rubber')
  tank([[1365, 76], [1389, 71], [1410, 57], [1426, 30], [1429, 12]], black, 'rubber')
  tank([[1290, 74], [1352, 74]], lime, 'reflect')
  for (const h of [1084, 1247]) {
    tank([[h - 21, 75], [h - 17, 79], [h + 17, 79], [h + 21, 75]], webbing, 'rubber')
    g.box([-236, h, 80], [50, 39, 13], steel, 'pack', 'metal')
    g.box([-236, h, 87], [35, 23, 6], black, 'pack', 'rubber')
  }
  tank([[936, 18], [968, 22]], brass, 'metal')
  g.oval([-241, 945, 35], [25, 25, 16], black, 'pack', 'rubber', 14)
  // The hose passes over the shoulder to the pressure gauge.
  g.pipe([[-241, 946, 0], [-182, 946, 69], [-163, 1093, 104], [-148, 1350, 105],
    [-103, 1424, 113], [-31, 1453, 121], [41, 1438, 119], [107, 1377, 107],
    [143, 1298, 99], [157, 1226, 88]], 11, black, 'body', 'rubber', 10)
  g.oval([157, 1211, 88], [22, 37, 34], webbing, 'body', 'rubber', 16)
  g.oval([175, 1211, 88], [8, 25, 25], silver, 'body', 'glass', 16)
  g.pipe([[183, 1211, 88], [182, 1225, 96]], 2, black, 'body', 'metal')
}

function titanHelmet(g) {
  // Drift loper helmet with the forward pane cut away. The dark seal
  // follows the opening all the way down to the pressure collar.
  openShell(g, [[1472, 9, 155, 137, .51], [1500, 10, 165, 143, .86],
    [1540, 10, 175, 151, 1.12], [1600, 10, 181, 157, 1.21],
    [1634, 10, 180, 155, 1.04], [1659, 10, 179, 153, .72]], ivory, 'metal', 8)
  g.loft([[1646, 10, 0, 178, 154], [1684, 10, 0, 174, 151],
    [1724, 9, 0, 153, 132], [1756, 8, 0, 122, 103], [1780, 6, 0, 86, 73],
    [1792, 5, 0, 50, 44], [1797, 4, 0, 14, 14]], ivory, 'head', 'metal', { n: 40 })
  brow(g, [1642, 12, 184, 158, -1.3], [1691, 11, 176, 153, -1.26], '#b57834')
  strip(g, arc([1691, 12, 176, 153, -1.26], 1.26, 24),
    arc([1700, 11, 172, 149, -1.24], 1.24, 24), teal, 'rubber')
  for (const s of [-1, 1]) {
    g.oval([-13, 1593, s * 148], [66, 69, 25], teal, 'head', 'rubber', 20)
    g.oval([-13, 1593, s * 163], [53, 55, 17], rust, 'head', 'metal', 16)
    g.oval([-13, 1593, s * 175], [39, 40, 9], ivory, 'head', 'metal', 16)
    g.box([-13, 1593, s * 184], [48, 17, 6], teal, 'head', 'rubber', 3)
    g.box([-13, 1593, s * 188], [34, 7, 4], cyan, 'head', 'reflect', 2)
  }
  g.loft([[1380, -9, 0, 122, 132], [1416, -8, 0, 141, 139], [1446, 4, 0, 152, 137]],
    teal, 'body', 'rubber')
  g.loft([[1431, 6, 0, 157, 140], [1442, 6, 0, 171, 154],
    [1458, 6, 0, 171, 154], [1465, 6, 0, 163, 149]], rust, 'head', 'metal')
  g.loft([[1462, 6, 0, 164, 149], [1475, 6, 0, 168, 149], [1486, 6, 0, 162, 144]],
    teal, 'head', 'rubber')
  g.loft([[1458, 6, 0, 172, 155], [1464, 6, 0, 172, 155]], steel, 'head', 'metal')
  g.box([172, 1451, 0], [18, 50, 60], ivory, 'head', 'metal', 7)
  g.box([181, 1452, 0], [7, 26, 33], teal, 'head', 'rubber')
}

function titan(g, f) {
  titanHelmet(g)
  // One pressure vessel between the neck ring and waist bearing.
  // The keyed front is flat under the instrument panel, with room for
  // insulation. Only the bellows below the bearing ride over the thighs.
  const w=f?176:191
  const ring=(y,x,a,b)=>[y,x,0,a,b]
  const hull=(rows,c,m='leather',part='body')=>g.loft(rows,c,part,m,{n:40,shape:.78})
  hull([ring(872,-7,149,209),ring(905,-6,153,207),ring(942,-4,147,193),
    ring(991,-5,141,w)],ivory,'cloth','waist')
  for(const y of [897,921,945]){
    const a=155-(y-897)*.13,b=215-(y-897)*.36
    hull([ring(y,-5,a-5,b-6),ring(y+6,-5,a,b),ring(y+15,-5,a-6,b-8)],
      y===921?rust:webbing,'rubber','waist')
  }
  hull([ring(982,-5,143,w),ring(1030,-4,143,w),ring(1103,-2,143,w+1),
    ring(1176,1,148,w+3),ring(1297,0,150,w+7),ring(1365,-7,142,w+17),
    ring(1406,-12,121,w+8),ring(1438,-8,107,132)],ivory)
  hull([ring(1061,-3,146,w+3),ring(1070,-3,149,w+6),ring(1081,-3,146,w+3)],steel,'metal')
  hull([ring(1327,-2,152,w+15),ring(1355,-6,148,w+19)],rust)
  belt(g,w,teal)
  // Chest light and suit controls.
  g.box([133, 1255, 0], [51, 143, 182], teal, 'body', 'rubber', 17)
  g.box([159, 1255, 0], [31, 119, 160], ivory, 'body', 'metal', 12)
  g.box([174, 1272, 0], [14, 43, 135], teal, 'body', 'rubber', 6)
  g.box([181, 1273, 0], [6, 27, 118], cyan, 'body', 'reflect')
  g.box([177, 1226, -39], [12, 24, 44], rust, 'body', 'metal', 5)
  for (const z of [9, 31, 53])
    g.oval([175, 1227, z], [8, 7, 7], teal, 'body', 'rubber', 10)
  // Rigid, hard-sided life-support unit with two separate bottles.
  g.box([-186, 1204, 0], [109, 452, 224], teal, 'pack', 'rubber', 20)
  g.box([-242, 1217, 0], [103, 418, 169], ivory, 'pack', 'metal', 23)
  g.box([-287, 1298, 0], [26, 154, 156], rust, 'pack', 'metal', 11)
  g.box([-302, 1336, 0], [10, 23, 122], cyan, 'pack', 'reflect', 4)
  for (let j = 0; j < 4; j++)
    g.box([-293, 1158 - j * 23, 0], [10, 11, 115], teal, 'pack', 'rubber')
  for (const s of [-1, 1]) {
    const z = s * 113
    g.loft([[1031, -228, z, 25, 22], [1046, -228, z, 41, 36],
      [1071, -228, z, 46, 41], [1354, -228, z, 46, 41],
      [1376, -228, z, 39, 35], [1391, -228, z, 22, 19]], steel, 'pack', 'metal', { n: 16 })
    for (const y of [1090, 1310])
      g.loft([[y, -228, z, 49, 44], [y + 29, -228, z, 49, 44]],
        rust, 'pack', 'metal', { n: 16 })
    g.pipe([[-228, 1386, z], [-213, 1423, z], [-178, 1445, s * 99],
      [-145, 1448, s * 80], [-118, 1445, s * 71]], 17, teal, 'pack', 'rubber', 12)
    // Broad fabric reinforcement between the front panel and collar.
    g.loft([[1297, 144, s * 58, 17, 34], [1348, 136, s * 73, 14, 29],
      [1397, 108, s * 85, 14, 26], [1430, 65, s * 96, 18, 25]],
      teal, 'body', 'cloth', { n: 12, shape: .6 })
    g.oval([143, 1176, s * 63], [22, 22, 22], rust, 'body', 'metal', 12)
    g.pipe([[151, 1176, s * 63], [168, 1154, s * 71], [161, 1112, s * 84],
      [134, 1074, s * 102], [102, 1041, s * 124], [80, 1001, s * 145]],
    13, teal, 'body', 'rubber', 10)
  }
}

export function addRescue(g, look, f) {
  if (look === 'titan') titan(g, f)
  if (look === 'fire') fire(g, f)
  if (look === 'police') police(g, f)
}
