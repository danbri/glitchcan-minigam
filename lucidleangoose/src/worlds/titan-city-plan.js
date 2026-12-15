// What to draw for one district of Drift City and its skyline, as plain
// instance lists (no three.js): every lot of the generator (titan-gen.js)
// becomes a few parts of shared meshes (boxes, caps, gables, drums, baked SDF
// forms), the sealed traffic tubes and their junctions run along the street
// lines, and the rest of the city is a far skyline of one box per lot
// (farInfo, Drift's own distant-skyline table). Heights are metres above the
// city floor; the world (titan-city.js) adds the planet's curvature.
// Units: metres, x east, z south of the city centre (Drift's local frame).
// Design: docs/titan-world-20261214.md, section 2.

export const TUBE_Y = 11 // scene.wgsl TUBE_Y
export const TUBE_R = 1.7 // scene.wgsl tubesFx TRAD
// scene.wgsl isCityTyp: lots the tubes run beside
export const isCityTyp = (t) => t <= 3 || t === 8 || t === 9 || t === 10 || t === 11 || t === 13

/** scene.wgsl tubeOff: a lane's tube centre (across the street, height) at `along` metres. */
export function tubeOff(gen, k, ax, lane, along) {
  const h = gen.hsh(k, ax * 13 + 5, 870)
  const ph = gen.hsh(k, ax * 13 + 6, 871) * 6.2832
  const side = lane === 1 ? 1.6 : -1.6
  if (h < 0.4) return [side, TUBE_Y]
  if (h < 0.75) return [side, TUBE_Y + 2.4 * Math.sin(along / 52 + ph)]
  const th = along / 41 + ph + (lane === 1 ? Math.PI : 0)
  return [1.7 * Math.cos(th), TUBE_Y + 1.7 * Math.sin(th)]
}
export const tubeStation = (gen, i, j) => gen.hsh(i, j, 880) < 0.07

// District tints (linear, multiplied by the facade's lighting), after Drift's district looks:
// 0 financial core (dark glass), 1 neon strip, 2 old town (stone), 3 Chinatown (red-brown), 4 works, 5 spaceport,
// 6 dorms (grey slabs), 7 crystal gardens (cool).
const ZONE_TINT = [
  [0.05, 0.07, 0.11],
  [0.1, 0.07, 0.1],
  [0.16, 0.13, 0.1],
  [0.17, 0.08, 0.06],
  [0.12, 0.1, 0.08],
  [0.13, 0.13, 0.14],
  [0.12, 0.12, 0.13],
  [0.08, 0.1, 0.13],
]

/**
 * The kinds of market stall (Drift's two: marketSDF's counter under a striped awning, and propSDF's tea stall),
 * with what each sells; the market stall's goods vary by its hash: 'crates' (fruit and roots in crates), 'jars'
 * (pickles and spice jars), 'bowls' (noodle bowls and a pot), 'lamps' (paper lanterns for sale, hung under the
 * awning). From a stall's hash (0..1).
 */
export const STALL_KINDS = Object.freeze(['crates', 'jars', 'bowls', 'lamps', 'tea'])
export function marketStallKind(s) {
  return s < 0.22 ? 'tea' : STALL_KINDS[Math.floor(((s - 0.22) / 0.78) * 4) % 4]
}

/**
 * A tower's Life board as one number for the facade (the instance colour's fourth component, gpu-facade.js
 * ldnDrift): 1 none; a flat board (scene.wgsl lifeF) 2 + its top in metres + the tower's column offset (Drift's
 * cseed & 63) / 64; a round board (lifeT) the same, negative. The top is whole metres (the plan's heights are).
 */
export function lifeCode(kind, top, cseed) {
  const c = 2 + Math.round(top) + (cseed & 63) / 64
  return kind === 'round' ? -c : c
}
/**
 * Drift's heart (scene.wgsl material 9, egg 28: one tall tower in about thirty shows a heart in its lit windows at
 * 0.6 of its height) added to a life code: a board's code moves 20000 further from 0; a tower with no board gets
 * 40002 + its height in metres.
 */
export function heartCode(code, h) {
  return Math.abs(code ?? 1) > 1.5 ? Math.sign(code) * (Math.abs(code) + 20000) : 40002 + Math.round(h)
}
/** The board of a life code: { kind: 'flat' | 'round' | null, top, column, heart (the tower's height, or 0) }. */
export function lifeOf(code) {
  let a = Math.abs(code)
  if (a > 30000) return { kind: null, top: 0, column: 0, heart: a - 40002 }
  const heart = a > 10000
  if (heart) a -= 20000
  if (!(a > 1.5)) return { kind: null, top: 0, column: 0, heart: 0 }
  a -= 2
  const top = Math.floor(a)
  return { kind: code > 0 ? 'flat' : 'round', top, column: Math.round((a - top) * 64), heart: heart ? (code > 0 ? Math.round(top / 1.06) : top) : 0 }
}

// Drift's tree slot is 6.5 m (scene.wgsl TS, titan-wild.js TS); slot ids wrap every 768 * 4.
/**
 * Drift's city trees (scene.wgsl treeParams, the branch for cells that are not wild): the 16 slots of city cell
 * (cx, cz), kept on the cell's edge slots (all of them in an open lot, type 5) where a hash is under 1.1 times the
 * forest density (smoothstep 0.12 to 0.55 of forestF); not on the Assembly Hall's avenue. Broadleaf crowns:
 * R = (2.3 to 4.0) (0.72 + 0.28 dens), trunk 2.2 + 3 h55 (0.6 + 0.4 dens). [{ x, z, R, th, s, h }] (local metres).
 */
export function cityTrees(gen, cx, cz, typ, out = []) {
  const mix = (a, b, t) => a + (b - a) * t
  for (let k = 0; k < 16; k++) {
    const mx = k % 4,
      mz = k >> 2
    const inner = (mx === 1 || mx === 2) && (mz === 1 || mz === 2)
    if (inner && typ !== 5) continue
    const idx = cx * 4 + mx,
      idz = cz * 4 + mz
    const ix = gen.wrapN(idx, 768 * 4),
      iz = gen.wrapN(idz, 768 * 4)
    const x = (idx + 0.5 + (gen.hsh(ix, iz, 56) - 0.5) * 0.35) * 6.5,
      z = (idz + 0.5 + (gen.hsh(ix, iz, 57) - 0.5) * 0.35) * 6.5
    const wx = gen.wrapP(x),
      wz = gen.wrapP(z)
    const dens = gen.sstep(0.12, 0.55, gen.forestF(wx, wz))
    const avenue = !!gen.REG.city && Math.abs(wx - 728) < 40 && wz > -640 && wz < -140
    if (avenue || !(gen.hsh(ix, iz, 58) < dens * 1.1)) continue
    out.push({
      x,
      z,
      R: mix(2.3, 4.0, gen.hsh(ix, iz, 59)) * (0.72 + 0.28 * dens),
      th: 2.2 + 3 * gen.hsh(ix, iz, 55) * (0.6 + 0.4 * dens),
      s: mix(0.85, 1.3, gen.hsh(ix, iz, 60)),
      h: gen.hsh(ix, iz, 53),
    })
  }
  return out
}

// The parts of one lot (cx, cz) into acc { parts, signs, stalls, markets, trees, lots, giants }; returns the lot or null (wild).
function planLot(gen, cx, cz, acc) {
  const { C, hsh } = gen
  const { parts, signs, stalls, markets, trees, lots, giants } = acc
  const part = (mesh, x, y, z, sx, sy, sz, ry = 0, tint = [0.1, 0.1, 0.1]) =>
    parts.push({ mesh, x, y, z, sx, sy, sz, ry, tint })
  // Drift's warm stone with arched windows (scene.wgsl material 2, the historic cells): the old buildings, and the
  // low towers on a night market's side, drawn with the stone facade (gpu-facade.js kind 6)
  const stonePart = (...a) => {
    part(...a)
    parts[parts.length - 1].stone = true
  }
  const o = gen.cellAt(cx, cz)
  if (o.wild) return null
  // Drift's city trees on the cell's slots (cityTrees: the verges, and all of an open lot), only in cells Drift marks
  // with a tree top (scene.wgsl cellSDF: treesSDF runs where cell.treeTop > 0)
  if (o.treeTop > 0) cityTrees(gen, cx, cz, o.typ, trees)
  const x = (cx + 0.5) * C + o.offx,
    z = (cz + 0.5) * C + o.offz
  const zone = (o.fl >> 15) & 7
  const tint = ZONE_TINT[zone].map((c) => c * (0.75 + 0.6 * o.s))
  const id = 'building:' + gen.wrapS(cx) + ',' + gen.wrapS(cz)
  const lot = { id, cx, cz, x, z, typ: o.typ, zone, h: o.h, top: o.top, fl: o.fl, v: o.v }
  lots.push(lot)
  const v = o.v,
    h = o.h,
    wx = o.wx,
    wz = o.wz
  if (o.typ === 1) {
    const marketSide = !o.wild && o.h < 48 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => {
      const n = gen.cellAt(cx + i, cz + j)
      return !n.wild && n.typ === 0 && (n.fl & 16) !== 0
    })
    const first = parts.length
    // Drift's Life boards (scene.wgsl lifeF and lifeT, the same hash): a flat board on the faces of a stepped tower
    // (v < 0.4) in half of those 43.2 m or taller and 15 % of the lower ones, 40 rows down from the top of its top
    // tier (1.06 h); the round board round a round tower (0.4 <= v < 0.72) in 85 % of the tall ones and 25 % of the
    // others, 80 rows down from its top. Not in the dorms (Drift's mega slabs). The facade reads it per instance
    // (gpu-facade.js ldnDrift): lifeCode.
    const wcx = gen.wrapS(cx),
      wcz = gen.wrapS(cz)
    const cseed = (Math.imul(wcx, 7919) + Math.imul(wcz, 104729)) | 0
    const tall = h >= 12 * 3.6
    const pick = hsh(cseed, 5, 781)
    const life = zone === 6 ? null : v < 0.4 && pick < (tall ? 0.5 : 0.15) ? lifeCode('flat', 1.06 * h, cseed) : v >= 0.4 && v < 0.72 && pick < (tall ? 0.85 : 0.25) ? lifeCode('round', h, cseed) : null
    if (zone === 6) {
      // the dorms: broad slabs of capsule homes, banded
      part('wall', x, 0, z, 2 * wx, h, 2 * wz, 0, tint)
      for (let k = 1; k * 9 < h - 4; k++) part('ledge', x, k * 9, z, 2 * wx + 0.6, 0.5, 2 * wz + 0.6, 0, [0.2, 0.19, 0.18])
    } else if (v < 0.4) {
      // setback: a full podium, a narrower shaft to 1.06 h
      part('wall', x, 0, z, 2 * wx, 0.62 * h, 2 * wz, 0, tint)
      part('wall', x, 0.62 * h, z, 1.5 * wx, 0.44 * h, 1.5 * wz, 0, tint)
    } else if (v < 0.72) part('round', x, 0, z, 2 * wx, h, 2 * wz, 0, tint)
    else {
      // twisted: stacked floors turning a little each (Drift's twisted towers)
      const n = Math.max(4, Math.round(h / 9))
      for (let k = 0; k < n; k++)
        part('wall', x, (k * h) / n, z, 1.8 * wx, h / n, 1.8 * wz, (k / n) * 1.1 + v * 3, tint)
    }
    // a low tower on a night market's side: Drift's stone in its own shape (no Life board there: Drift's stone
    // towers have none)
    if (marketSide) for (let k = first; k < parts.length; k++) Object.assign(parts[k], { stone: true, tint: [0.19, 0.15, 0.11].map((c) => c * (0.8 + 0.4 * o.s)) })
    else if (life || o.egg === 28) for (let k = first; k < parts.length; k++) parts[k].life = o.egg === 28 ? heartCode(life, h) : life
    const roofY = v < 0.4 ? 1.06 * h : h
    if (o.roof) part('cap', x, roofY, z, 1.6 * Math.min(wx, wz), 5 + 0.12 * h, 1.6 * Math.min(wx, wz), Math.PI / 4, tint.map((c) => c * 1.4))
    // Drift's antenna on a tower over 80 m (scene.wgsl modern: to h + 15) and its red light, the top 2 m (material 10:
    // 1, 0.08, 0.04, a blink of 0.4 + 5 a beat: the beacon emitter with blink, titan-city.js)
    if (h > 80) {
      part('mast', x, roofY, z, 0.5, Math.max(2, h + 15 - roofY), 0.5, 0, [0.6, 0.55, 0.5])
      signs.push({ kind: 'beacon', x, y: Math.max(roofY + 1, h + 14), z, face: 0, w: 0.7, h: 0.7 })
    }
    if (o.fl & 2) part('wall', x, h, z, wx, 7.3, wz, 0, tint.map((c) => c * 1.3))
    // a scrolling LED strip under the crown (Drift's facadeFx, fl 4 or 256): a band 0.75 m tall, 2.6 m under the top,
    // in Drift's cyan (0.2, 0.9, 1)
    if (o.fl & 260 && v >= 0.4 && v < 0.72) part('ring', x, h - 2.6, z, 2 * wx + 0.12, 0.75, 2 * wz + 0.12, 0, [0.2, 0.9, 1])
    // skywalks to the east and south neighbours (fl 2048, 4096)
    if (o.fl & 2048) {
      const y = gen.walkY(gen.wrapS(cx), gen.wrapS(cz), 0)
      part('walk', (cx + 1) * C, y, (cz + 0.5) * C, 2 * (C - 2 * 8) + 4, 1.8, 2.6, 0, [0.5, 0.55, 0.6])
    }
    if (o.fl & 4096) {
      const y = gen.walkY(gen.wrapS(cx), gen.wrapS(cz), 1)
      part('walk', (cx + 0.5) * C, y, (cz + 1) * C, 2.6, 1.8, 2 * (C - 2 * 8) + 4, 0, [0.5, 0.55, 0.6])
    }
  } else if (o.typ === 2) {
    const stone = [0.19, 0.15, 0.11].map((c) => c * (0.8 + 0.4 * o.s))
    stonePart('wall', x, 0, z, 2 * wx, h, 2 * wz, 0, stone)
    if (v < 0.45) part('gable', x, h, z, 2 * wx + 0.8, 4 + Math.min(wx, wz) * 0.62, 2 * wz + 0.8, wx > wz ? 0 : Math.PI / 2, [0.12, 0.07, 0.05])
    else if (v < 0.78) stonePart('wall', x, h, z, wx, 1.2 * h, wz, 0, stone)
    else part('ledge', x, h, z, 2 * wx + 0.4, 0.5 + wx * 0.32, 2 * wz + 0.4, 0, stone.map((c) => c * 1.2))
    if (o.roof) part('drum', x, h, z, 0.9 * Math.min(wx, wz), 6.5 + 0.1 * h, 0.9 * Math.min(wx, wz), 0, [0.25, 0.3, 0.28])
  } else if (o.typ === 3) part('crystal', x, 0, z, 1, h / 40, 1, o.s * 6.28, [1, 1, 1])
  else if (o.typ === 8) {
    // the organic facade (gpu-facade.js ldnDriftOrganic); its tint is the bake's mean for the WebGL2 fallback. Drift's
    // Life screen (scene.wgsl organicLife: 90 % of those 50.4 m or taller, 30 % of the others) from 1.5 m under the
    // top, as a round board's code
    const cseed = (Math.imul(gen.wrapS(cx), 7919) + Math.imul(gen.wrapS(cz), 104729)) | 0
    part('organic', x, 0, z, 1, (h + 4.5) / 61, 1, o.s * 6.28, [0.36, 0.37, 0.37])
    if (hsh(cseed, 5, 781) < (h >= 12 * 4.2 ? 0.9 : 0.3)) parts[parts.length - 1].life = lifeCode('round', h - 1.5, cseed)
  }
  else if (o.typ === 4) {
    // Drift's ruin (scene.wgsl ruin(), material 8): a roofless stone shell, baked at half widths 6 m and 30 m high
    // (titan-forms.js driftRuin), scaled to the cell's half widths times 0.7 and its height
    part('ruin', x, 0, z, (o.wx * 0.7) / 6, o.h / 30, (o.wz * 0.7) / 6, 0, [1, 1, 1])
  }
  else if (o.typ === 13) {
    // the corporate pyramid: stepped, glass and stone
    for (let k = 0; k < 8; k++) {
      const w = 24 * (1 - k / 8)
      part('wall', x, (k * o.h) / 8, z, w, o.h / 8, w, 0, [0.09, 0.1, 0.12])
    }
  } else if (o.typ === 11) {
    if ((o.fl & 3) === 1) part('pagoda', x, 0, z, 1, 1, 1, 0, [1, 1, 1])
    else {
      // a lattice signal tower, 134 m: four legs and cross bands
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part('mast', x + a * 3, 0, z + b * 3, 0.6, 128, 0.6, 0, [0.35, 0.3, 0.28])
      for (let k = 1; k < 12; k++) part('ledge', x, k * 11, z, 6.6 - k * 0.2, 0.4, 6.6 - k * 0.2, 0, [0.35, 0.3, 0.28])
      signs.push({ kind: 'beacon', x, y: 131, z, face: 0, w: 1.5, h: 1.5 })
    }
  } else if (o.typ === 6) {
    const bx = Math.floor((cx + 0.5) / 8),
      bz = Math.floor((cz + 0.5) / 8)
    giants.add(bx + ',' + bz)
  } else if (o.typ === 0) {
    if (o.fl & 16) {
      // a night market (Drift's marketSDF): two rows of five stalls, 3.1 m apart, 3.6 m either side of the aisle,
      // each facing it, under strings of lanterns (marketStall: the kinds and their goods)
      // on the lot's own centre, as Drift's (scene.wgsl: marketSDF of lq, the point from the cell's centre, not jittered)
      const first = stalls.length
      const mx = (cx + 0.5) * C,
        mz = (cz + 0.5) * C
      for (let k = 0; k < 10; k++) {
        const row = k < 5 ? -1 : 1
        const s = hsh(cx, cz, 300 + k)
        stalls.push({ x: mx + ((k % 5) - 2) * 3.1, z: mz + row * 3.6, ry: row < 0 ? 0 : Math.PI, s, kind: marketStallKind(s), colour: Math.floor(hsh(cx * 11 + k, cz, 71) * 6) })
      }
      markets.push({ x: mx, z: mz, first, count: 10 })
      signs.push({ kind: 'lanterns', x: mx, y: 4.2, z: mz, face: 0, w: 22, h: 14 })
    } else if (o.fl & 8) {
      part('wheel', x, 1, z, 1, 1, 1, 0, [0.7, 0.62, 0.5])
    }
  }
  // signage: blade signs (fl 1), shop-front bands (fl 1024), screens on tall towers (fl 256), the Org's posters (fl 512)
  if (o.typ === 1 || o.typ === 2) {
    const s0 = Math.floor(hsh((Math.imul(cx, 7919) + Math.imul(cz, 104729)) | 0, 1, 40) * 4)
    const face = (s0 + 1) % 4
    const word = Math.floor(hsh(cx, cz, 41) * 16)
    if (o.fl & 1) signs.push({ kind: 'blade', lot: id, x, z, wx, wz, face, y: Math.min(h - 3, 6 + 10 * hsh(cx, cz, 42)), w: 1.4, h: 6, word })
    if (o.fl & 1024) signs.push({ kind: 'shop', lot: id, x, z, wx, wz, face: (s0 + 2) % 4, y: 2.6, w: 1.6 * Math.min(wx, wz), h: 1.2, word: (word + 5) % 16 })
    if ((o.fl & 256) && h > 45) signs.push({ kind: 'poster', lot: id, x, z, wx, wz, face: (s0 + 3) % 4, y: h * 0.55, w: 1.5 * Math.min(wx, wz), h: 1.5 * Math.min(wx, wz) * 0.75, poster: Math.floor(hsh(cx, cz, 43) * 6) })
    if (o.fl & 512) signs.push({ kind: 'poster', lot: id, x, z, wx, wz, face: s0, y: 3.2, w: 3, h: 2.2, poster: 5 })
  }
  return lot
}

// The landmark of big block (bx, bz) (8 x 8 lots): the ringed spire, the Assembly Hall, the Hive, the pod fab.
function planGiant(gen, bx, bz, acc) {
  const { parts, signs } = acc
  const part = (mesh, x, y, z, sx, sy, sz, ry = 0, tint = [0.1, 0.1, 0.1]) =>
    parts.push({ mesh, x, y, z, sx, sy, sz, ry, tint })
  const x = (bx + 0.5) * gen.BIG,
    z = (bz + 0.5) * gen.BIG,
    H = gen.giantH(bx, bz)
  if (gen.hallAt(bx, bz)) {
    part('wall', x, 0, z, 120, 30, 120, 0, [0.2, 0.17, 0.13])
    part('dome', x, 30, z, 50, H - 30, 50, 0, [0.6, 0.62, 0.6])
  } else if (gen.hiveHas(bx, bz) || gen.fabHas(bx, bz)) {
    part('wall', x, 0, z, 200, gen.hiveHas(bx, bz) ? 190 : gen.FAB_H, 200, 0, [0.13, 0.12, 0.11])
  } else {
    // the megatower: Drift's twisted crystal cluster (scene.wgsl giantSDF, baked in titan-forms.js driftGiant) and
    // its one ring, 42 m in radius at 0.62 of the height, tilted 0.25 + 0.2 s2 (Drift turns its tilt slowly; here
    // it stands still), only on the spire in the core
    const bw = [gen.wrapN(bx, 96), gen.wrapN(bz, 96)]
    const s2 = gen.hsh(bw[0], bw[1], 23)
    part('giant', x, 0, z, 1, 1, 1, 0, [0.08, 0.09, 0.12])
    parts[parts.length - 1].block = bw
    part('ring', x, H * 0.62 - 1, z, 84, 2, 84, 0, [0.4, 0.8, 1])
    parts[parts.length - 1].rx = 0.25 + 0.2 * s2
    signs.push({ kind: 'beacon', x, y: H + 2, z, face: 0, w: 3, h: 3 })
  }
}
/**
 * Plan a district. gen: createDriftGen(). centre [x, z] (m), radius (m) of
 * the full-detail district, far (m) of the skyline, tubes (m): the radius of
 * the tube network. Returns { parts, tubes, junctions, columns, signs, stalls,
 * trees, far, lots, stats }; each part is { mesh, x, y, z, sx, sy, sz, ry, tint }
 * with y at the bottom of the part.
 */
export function planDistrict(gen, { centre = [-221, 48], radius = 600, far = 7000, tubes = 420 } = {}) {
  const { C } = gen
  const acc = { parts: [], signs: [], stalls: [], markets: [], trees: [], lots: [], giants: new Set() }
  const { parts, signs, stalls, trees, lots, giants } = acc
  const farBoxes = []
  const [ox, oz] = centre
  const c0x = Math.floor((ox - radius) / C),
    c1x = Math.floor((ox + radius) / C),
    c0z = Math.floor((oz - radius) / C),
    c1z = Math.floor((oz + radius) / C)
  const inside = (cx, cz) => Math.hypot((cx + 0.5) * C - ox, (cz + 0.5) * C - oz) < radius
  for (let cz = c0z; cz <= c1z; cz++)
    for (let cx = c0x; cx <= c1x; cx++) if (inside(cx, cz)) planLot(gen, cx, cz, acc)
  for (const key of giants) {
    const [bx, bz] = key.split(',').map(Number)
    planGiant(gen, bx, bz, acc)
  }
  // Sealed traffic tubes along the street lines near the centre: two lanes per street,
  // in 13 m pieces (each piece straight between its ends), where a city lot is on either side.
  const tubeList = [],
    junctions = [],
    columns = []
  const k0x = Math.ceil((ox - tubes) / C),
    k1x = Math.floor((ox + tubes) / C),
    k0z = Math.ceil((oz - tubes) / C),
    k1z = Math.floor((oz + tubes) / C)
  const cityLot = (cx, cz) => {
    const c = gen.cellAt(cx, cz)
    return !c.wild && isCityTyp(c.typ)
  }
  for (let ax = 0; ax < 2; ax++) {
    const [ka, kb, ca, cb] = ax === 0 ? [k0x, k1x, k0z, k1z] : [k0z, k1z, k0x, k1x]
    for (let k = ka; k <= kb; k++) {
      const line = k * C
      const kid = ax === 0 ? k : k + 7777
      for (let b = ca; b < cb; b++) {
        // the lots on either side of this street piece
        const [l, r] = ax === 0 ? [[k - 1, b], [k, b]] : [[b, k - 1], [b, k]]
        if (!cityLot(...l) && !cityLot(...r)) continue
        const mid = (b + 0.5) * C
        if (Math.hypot(ax === 0 ? line - ox : mid - ox, ax === 0 ? mid - oz : line - oz) > tubes) continue
        for (let lane = 0; lane < 2; lane++)
          for (let half = 0; half < 2; half++) {
            const a0 = b * C + half * 13,
              a1 = a0 + 13
            const p0 = tubeOff(gen, kid, ax, lane, a0),
              p1 = tubeOff(gen, kid, ax, lane, a1)
            tubeList.push(
              ax === 0
                ? { a: [line + p0[0], p0[1], a0], b: [line + p1[0], p1[1], a1] }
                : { a: [a0, p0[1], line + p0[0]], b: [a1, p1[1], line + p1[0]] },
            )
          }
      }
    }
  }
  for (let i = k0x; i <= k1x; i++)
    for (let j = k0z; j <= k1z; j++) {
      if (Math.hypot(i * C - ox, j * C - oz) > tubes) continue
      if (![[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].some((c) => cityLot(...c))) continue
      const st = tubeStation(gen, i, j)
      junctions.push({ x: i * C, z: j * C, station: st, r: st ? 6.2 : 3.2, y0: TUBE_Y + (st ? 0.6 : 0) - (st ? 3.4 : 2.3), h: st ? 6.8 : 4.6 })
      columns.push({ x: i * C, z: j * C, r: st ? 1.5 : 0.7, h: TUBE_Y - 1 })
    }
  // The far skyline: Drift's distant table (farInfo), one box per lot, outside the district.
  const R = Math.ceil(far / C)
  for (let cz = -R; cz <= R; cz++)
    for (let cx = -R; cx <= R; cx++) {
      const x = (cx + 0.5) * C,
        z = (cz + 0.5) * C
      if (Math.hypot(x, z) > far || inside(cx, cz)) continue
      if (gen.citySdf(x, z) > 40) continue
      const f = gen.farInfo(cx, cz)
      if (!f) continue
      const zone = (f[3] >> 4) & 7
      farBoxes.push({ x, z, h: f[0], wx: f[1], wz: f[2], typ: f[3] & 15, zone, tint: ZONE_TINT[zone] })
    }
  return {
    centre,
    radius,
    parts,
    tubes: tubeList,
    junctions,
    columns,
    signs,
    stalls,
    markets: acc.markets,
    trees,
    far: farBoxes,
    lots,
    stats: {
      lots: lots.length,
      parts: parts.length,
      tubes: tubeList.length,
      junctions: junctions.length,
      signs: signs.length,
      stalls: stalls.length,
      trees: trees.length,
      far: farBoxes.length,
      giants: giants.size,
    },
  }
}

// ---- the whole city, block by block (docs/titan-world-20261214.md, section 7) ----
/** Lots on a side of a streaming block: Drift's big block (gen.BIG = 8 lots, 208 m), so a landmark is in one block. */
export const BLOCK_LOTS = 8

/**
 * Street pieces of one tube line `k` on axis `ax` for lot rows b0 <= b < b1 (both lanes, 13 m pieces).
 * runs (optional): the line's runs of consecutive lot rows with tubes, [{ ax, k, b0, b1 }], for tubeSpans.
 */
function tubePieces(gen, ax, k, b0, b1, cityLot, out, runs = null) {
  const C = gen.C
  const line = k * C
  const kid = ax === 0 ? k : k + 7777
  let run = null
  for (let b = b0; b < b1; b++) {
    const [l, r] = ax === 0 ? [[k - 1, b], [k, b]] : [[b, k - 1], [b, k]]
    if (!cityLot(...l) && !cityLot(...r)) {
      run = null
      continue
    }
    if (runs) {
      if (run) run.b1 = b + 1
      else runs.push((run = { ax, k, b0: b, b1: b + 1 }))
    }
    for (let lane = 0; lane < 2; lane++)
      for (let half = 0; half < 2; half++) {
        const a0 = b * C + half * 13,
          a1 = a0 + 13
        const p0 = tubeOff(gen, kid, ax, lane, a0),
          p1 = tubeOff(gen, kid, ax, lane, a1)
        out.push(
          ax === 0
            ? { a: [line + p0[0], p0[1], a0], b: [line + p1[0], p1[1], a1], ax, k }
            : { a: [a0, p0[1], line + p0[0]], b: [a1, p1[1], line + p1[0]], ax, k },
        )
      }
  }
}

/**
 * Plan one streaming block (bx, bz): the lots cx in [8 bx, 8 bx + 8), cz
 * likewise, at full detail (as planDistrict), its landmark, the tube pieces
 * of the street lines on the block's west and north edges and inside it, the
 * junctions at its lot corners, and the far boxes (farInfo) that stand for it
 * at a distance. centre: [x, z] of the block centre (m).
 */
export function planBlock(gen, bx, bz, { tubes = true } = {}) {
  const { C } = gen
  const N = BLOCK_LOTS
  const acc = { parts: [], signs: [], stalls: [], markets: [], trees: [], lots: [], giants: new Set() }
  const c0x = bx * N,
    c0z = bz * N
  for (let cz = c0z; cz < c0z + N; cz++) for (let cx = c0x; cx < c0x + N; cx++) planLot(gen, cx, cz, acc)
  if (acc.giants.size) planGiant(gen, bx, bz, acc)
  const tubeList = [],
    runs = [],
    junctions = [],
    columns = []
  if (tubes) {
    const cityLot = (cx, cz) => {
      const c = gen.cellAt(cx, cz)
      return !c.wild && isCityTyp(c.typ)
    }
    for (let k = c0x; k < c0x + N; k++) tubePieces(gen, 0, k, c0z, c0z + N, cityLot, tubeList, runs)
    for (let k = c0z; k < c0z + N; k++) tubePieces(gen, 1, k, c0x, c0x + N, cityLot, tubeList, runs)
    for (let i = c0x; i < c0x + N; i++)
      for (let j = c0z; j < c0z + N; j++) {
        if (![[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].some((c) => cityLot(...c))) continue
        const st = tubeStation(gen, i, j)
        junctions.push({ x: i * C, z: j * C, station: st, r: st ? 6.2 : 3.2, y0: TUBE_Y + (st ? 0.6 : 0) - (st ? 3.4 : 2.3), h: st ? 6.8 : 4.6 })
        columns.push({ x: i * C, z: j * C, r: st ? 1.5 : 0.7, h: TUBE_Y - 1 })
      }
  }
  return {
    bx,
    bz,
    key: bx + ',' + bz,
    centre: [(bx + 0.5) * N * C, (bz + 0.5) * N * C],
    parts: acc.parts,
    tubes: tubeList,
    tubeRuns: runs,
    junctions,
    columns,
    signs: acc.signs,
    stalls: acc.stalls,
    markets: acc.markets,
    trees: acc.trees,
    lots: acc.lots,
    far: farOfBlock(gen, bx, bz),
  }
}

/**
 * Tube pieces for a level of detail, from a block's runs (planBlock tubeRuns): both lanes of every run cut into
 * pieces of at most `step` metres (each straight between its ends, on tubeOff), and a straight line (tubeOff
 * constant) in one piece per run. The 13 m pieces of planBlock sag under 2 cm from Drift's curve; 26 m pieces
 * under 9 cm, 52 m under 35 cm (curvature at most 1.7 / 41^2 per metre, the twisting lines), against a tube radius of 1.7 m.
 * Returns [{ a, b, ax, k }] in local metres, as planBlock's tubes.
 */
export function tubeSpans(gen, runs, step = 26) {
  const C = gen.C
  const out = []
  for (const { ax, k, b0, b1 } of runs) {
    const line = k * C
    const kid = ax === 0 ? k : k + 7777
    const straight = gen.hsh(kid, ax * 13 + 5, 870) < 0.4
    const len = (b1 - b0) * C
    const n = straight ? 1 : Math.max(1, Math.ceil(len / step - 1e-9))
    for (let lane = 0; lane < 2; lane++)
      for (let i = 0; i < n; i++) {
        const a0 = b0 * C + (i * len) / n,
          a1 = b0 * C + ((i + 1) * len) / n
        const p0 = tubeOff(gen, kid, ax, lane, a0),
          p1 = tubeOff(gen, kid, ax, lane, a1)
        out.push(
          ax === 0
            ? { a: [line + p0[0], p0[1], a0], b: [line + p1[0], p1[1], a1], ax, k }
            : { a: [a0, p0[1], line + p0[0]], b: [a1, p1[1], line + p1[0]], ax, k },
        )
      }
  }
  return out
}

/** The far boxes of a block: Drift's distant table (farInfo), one box per lot of the city. */
export function farOfBlock(gen, bx, bz) {
  const { C } = gen
  const N = BLOCK_LOTS
  const out = []
  for (let cz = bz * N; cz < bz * N + N; cz++)
    for (let cx = bx * N; cx < bx * N + N; cx++) {
      const x = (cx + 0.5) * C,
        z = (cz + 0.5) * C
      if (gen.citySdf(x, z) > 40) continue
      const f = gen.farInfo(cx, cz)
      if (!f) continue
      const zone = (f[3] >> 4) & 7
      out.push({ x, z, h: f[0], wx: f[1], wz: f[2], typ: f[3] & 15, zone, tint: ZONE_TINT[zone] })
    }
  return out
}

/** The blocks of the city: every block with a lot of the city within `far` metres of the centre. [{ bx, bz, centre }] */
export function cityBlocks(gen, { far = 7000 } = {}) {
  const S = BLOCK_LOTS * gen.C
  const R = Math.ceil(far / S)
  const out = []
  for (let bz = -R; bz < R; bz++)
    for (let bx = -R; bx < R; bx++) {
      const x = (bx + 0.5) * S,
        z = (bz + 0.5) * S
      if (Math.hypot(x, z) > far + S) continue
      // a block's half diagonal is 147 m; citySdf > 40 for every lot means no lot of the city
      if (gen.citySdf(x, z) > 40 + 150) continue
      out.push({ bx, bz, key: bx + ',' + bz, centre: [x, z] })
    }
  return out
}
