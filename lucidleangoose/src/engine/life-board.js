// Conway's Life on Drift City's towers (#titancity): Drift's two boards (drift-city/src/life.js, the same rules,
// patterns and seeding) as a small texture for the mesh pass (gpu-facade.js ldnDrift), in place of a pattern that
// only looked like Life. Pure: no DOM, no GPU; the world steps it and uploads `texels` when `step` reports a change.
// - flat: 64 columns (they wrap) by 40 rows from the top down (the top and the bottom are dead edges): the towers'
//   flat faces. Reseeded every couple of minutes, or when the board dies or stops changing.
// - round: 32 columns by 80 rows: a cylinder (no seam) that always runs one glider gun at the top, turned on its
//   side; its gliders go down and round. The bottom two rows are a sink (cleared each step).
// texels: one byte a cell, its colour class times 51 (0 dead, 1 dead with three neighbours (born next), 2 alive with
// one or none (dies of loneliness), 3 two, 4 three, 5 four or more (dies of crowding)): rows 0..39 the flat board
// (64 wide), rows 40..119 the round board (its 32 columns, then 32 dead). Drift counted the neighbours on the page,
// not per pixel: in Drift's shader that cost a fifth of the scene's time (Dawn, September 2026).
// Docs: docs/titan-world-20261214.md, section 11. Skill: drift-city ("Life boards").

export const LIFE_W = 64
export const LIFE_H = 40
export const LIFER_W = 32
export const LIFER_H = 80
/** The texture's size: the flat board over the round one. */
export const LIFE_TEX = Object.freeze({ width: 64, height: LIFE_H + LIFER_H })
/** Seconds a generation (Drift: four a second). */
export const LIFE_STEP_S = 0.25

// patterns as rows of text, "#" alive; [name, rows, weight] (Drift's list)
export const LIFE_PATTERNS = [
  ["Gosper glider gun", [
    "........................#...........",
    "......................#.#...........",
    "............##......##............##",
    "...........#...#....##............##",
    "##........#.....#...##..............",
    "##........#...#.##....#.#...........",
    "..........#.....#.......#...........",
    "...........#...#....................",
    "............##......................"], 10],
  // Michael Simkin's gun (2015): one glider every 120 generations, from two blocks, a pair of eaters and a small
  // reaction between them
  ["Simkin glider gun", [
    "##.....##........................",
    "##.....##........................",
    ".................................",
    "....##...........................",
    "....##...........................",
    ".................................",
    ".................................",
    ".................................",
    ".................................",
    "......................##.##......",
    ".....................#.....#.....",
    ".....................#......#..##",
    ".....................###...#...##",
    "..........................#......",
    ".................................",
    ".................................",
    ".................................",
    "....................##...........",
    "....................#............",
    ".....................###.........",
    ".......................#........."], 5],
  ["pulsar", [
    "..###...###..",
    ".............",
    "#....#.#....#",
    "#....#.#....#",
    "#....#.#....#",
    "..###...###..",
    ".............",
    "..###...###..",
    "#....#.#....#",
    "#....#.#....#",
    "#....#.#....#",
    ".............",
    "..###...###.."], 1],
  ["pentadecathlon", [
    "..#....#..",
    "##.####.##",
    "..#....#.."], 1],
  ["acorn", [
    ".#.....",
    "...#...",
    "##..###"], 1],
  ["R-pentomino", [
    ".##",
    "##.",
    ".#."], 1],
  ["lightweight spaceship", [
    "#..#.",
    "....#",
    "#...#",
    ".####"], 1],
  ["glider", [
    ".#.",
    "..#",
    "###"], 1],
];

/** The two boards and their clock. rng: a function giving 0..1 (Math.random; a seeded one for tests). */
export function createLifeBoards(rng = Math.random) {
  const L = { a: new Uint8Array(LIFE_W * LIFE_H), b: new Uint8Array(LIFE_W * LIFE_H), t: 0, acc: 0, gen: 0, seedAt: -1e9, hist: [], pat: '' }
  const R = { a: new Uint8Array(LIFER_W * LIFER_H), b: new Uint8Array(LIFER_W * LIFER_H), gen: 0, seedAt: -1e9, pat: '' }
  const texels = new Uint8Array(LIFE_TEX.width * LIFE_TEX.height)
  const floor = Math.floor

  function stamp(rows, x0, y0, flip) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++)
        if (row[i] === '#') {
          const x = ((flip ? row.length - 1 - i : i) + x0 + LIFE_W * 4) % LIFE_W,
            y = y0 + j
          if (y >= 0 && y < LIFE_H) L.a[y * LIFE_W + x] = 1
        }
    })
  }
  function pick() {
    let w = 0
    for (const p of LIFE_PATTERNS) w += p[2]
    let r = rng() * w
    for (const p of LIFE_PATTERNS) {
      r -= p[2]
      if (r < 0) return p
    }
    return LIFE_PATTERNS[0]
  }
  function seed() {
    L.a.fill(0)
    L.gen = 0
    L.hist = []
    const main = pick()
    L.pat = main[0]
    const gun = main[0].endsWith('glider gun')
    if (gun) {
      // the gun at the top, firing down the tower; a pulsar lower down for the gliders to hit, sometimes
      stamp(main[1], floor(rng() * LIFE_W), 1, rng() < 0.5)
      if (rng() < 0.5) stamp(LIFE_PATTERNS[2][1], floor(rng() * LIFE_W), 24)
    } else if (main[0] === 'glider' || main[0] === 'lightweight spaceship') {
      for (let k = 0; k < 8; k++) stamp(main[1], floor((k * LIFE_W) / 8 + rng() * 4), 1 + floor(rng() * 12), rng() < 0.5)
    } else {
      for (let k = 0; k < 3; k++) {
        const p = k === 0 ? main : pick()
        if (p[0].endsWith('glider gun')) continue
        stamp(p[1], floor((k * LIFE_W) / 3 + rng() * 8), 1 + floor(rng() * 8))
      }
    }
    // small things all round the top (most towers show only the top rows)
    for (let k = 0; k < 6; k++) {
      const small = [LIFE_PATTERNS[3], LIFE_PATTERNS[7], LIFE_PATTERNS[5], ['blinker', ['###']]][floor(rng() * 4)]
      stamp(small[1], floor((k * LIFE_W) / 6 + rng() * 5), floor(rng() * 5), rng() < 0.5)
    }
    // random soup in patches (owner, September 2026: "not obviously life" without it); below a gun's rows only
    for (let k = 0; k < (gun ? 4 : 7); k++) {
      const x0 = floor((k * LIFE_W) / (gun ? 4 : 7) + rng() * 4),
        y0 = (gun ? 16 : 2) + floor(rng() * (LIFE_H - (gun ? 24 : 12)))
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (rng() < 0.38) L.a[(y0 + j) * LIFE_W + ((x0 + i) % LIFE_W)] = 1
    }
    L.seedAt = L.t
  }
  // the round board: one gun turned on its side, in one of the two turns that fire down the board
  function seedR() {
    R.a.fill(0)
    R.gen = 0
    const simkin = rng() < 0.3,
      rows = LIFE_PATTERNS[simkin ? 1 : 0][1],
      mirror = rng() < 0.5
    const x0 = 26 - floor(rows.length / 2) + LIFER_W
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++)
        if (row[i] === '#') {
          const x = mirror ? rows.length - 1 - j : j,
            y = simkin ? row.length - 1 - i : i
          R.a[(y + 1) * LIFER_W + ((x + x0) % LIFER_W)] = 1
        }
    })
    R.pat = simkin ? 'Simkin glider gun' : 'Gosper glider gun'
    R.seedAt = L.t
  }
  function stepR() {
    const W = LIFER_W,
      H = LIFER_H,
      a = R.a,
      b = R.b
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (y >= H - 2) {
          b[y * W + x] = 0
          continue
        }
        let n = 0
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy
          if (yy < 0) continue
          for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += a[yy * W + ((x + dx + W) % W)]
        }
        b[y * W + x] = n === 3 || (n === 2 && a[y * W + x]) ? 1 : 0
      }
    R.a = b
    R.b = a
    R.gen++
  }
  function stepL() {
    const a = L.a,
      b = L.b
    let pop = 0
    for (let y = 0; y < LIFE_H; y++)
      for (let x = 0; x < LIFE_W; x++) {
        let n = 0
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy
          if (yy < 0 || yy >= LIFE_H) continue
          for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += a[yy * LIFE_W + ((x + dx + LIFE_W) % LIFE_W)]
        }
        const v = n === 3 || (n === 2 && a[y * LIFE_W + x]) ? 1 : 0
        b[y * LIFE_W + x] = v
        pop += v
      }
    L.a = b
    L.b = a
    L.gen++
    // a board that has stopped changing (still lifes and period-2 blinkers)
    let h = 0
    for (let i = 0; i < b.length; i++) if (b[i]) h = (h * 31 + i) | 0
    L.hist.push(h)
    if (L.hist.length > 6) L.hist.shift()
    const stale = L.hist.length === 6 && L.hist[5] === L.hist[3] && L.hist[4] === L.hist[2]
    return { pop, stale }
  }
  function classes(a, W, H, row0, stride) {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let n = 0
        for (let dy = -1; dy <= 1; dy++) {
          const yy = y + dy
          if (yy < 0 || yy >= H) continue
          for (let dx = -1; dx <= 1; dx++) if (dx || dy) n += a[yy * W + ((x + dx + W) % W)]
        }
        const k = a[y * W + x] ? (n <= 1 ? 2 : n === 2 ? 3 : n === 3 ? 4 : 5) : n === 3 ? 1 : 0
        texels[(row0 + y) * stride + x] = k * 51
      }
  }
  function pack() {
    classes(L.a, LIFE_W, LIFE_H, 0, LIFE_TEX.width)
    classes(R.a, LIFER_W, LIFER_H, LIFE_H, LIFE_TEX.width)
  }
  /** Advance by dt seconds; true when a generation passed (upload texels). */
  function step(dt) {
    L.t += dt
    let first = false
    if (L.seedAt < -1e8) (seed(), (first = true))
    if (R.seedAt < -1e8) (seedR(), (first = true))
    L.acc += dt
    if (L.acc < LIFE_STEP_S && !first) return false
    if (L.acc >= LIFE_STEP_S) {
      L.acc = 0
      const r = stepL()
      stepR()
      // a gun fires for ever; a new one every four minutes. The rest gets a couple of minutes, less if it dies or settles
      if (L.t - R.seedAt > 240) seedR()
      const limit = L.pat.endsWith('glider gun') ? 240 : 120
      if (r.pop < 4 || (r.stale && L.gen > 40) || L.t - L.seedAt > limit) seed()
    }
    pack()
    return true
  }
  return {
    texels,
    step,
    get state() {
      return { flat: { pattern: L.pat, generation: L.gen }, round: { pattern: R.pat, generation: R.gen } }
    },
  }
}
