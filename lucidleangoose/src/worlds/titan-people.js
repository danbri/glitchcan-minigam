// The people of the district: each walker has a home and a workplace among
// nearby lots, Drift's rule (src/expedition/pick.js personPlaces): homes are
// the crystal housing clusters (typ 3) and the dorm towers, workplaces the
// office towers, the organic towers and the old buildings, within ten lots.
// No names and no jobs: Drift leaves those to the owner's lists (the
// drift-city skill, "Words on screen"). They walk the pavements of the street
// grid from home to work and back, at a Titan pace, and are hidden indoors.
// Plain data and functions (no three.js); docs/titan-world-20261214.md, section 2.

export const PAVEMENT = 3.2 // metres from the street line, under the tubes' outer edge
export const PACE = 1.1 // m/s, Drift's walkers (the ground stripes of tests/walkers.html)

/** Homes and workplaces of a planned district (planDistrict().lots). */
export function placesOf(lots) {
  const homes = [],
    works = []
  for (const l of lots) {
    if (!(l.h > 6)) continue
    if (l.typ === 3 || (l.zone === 6 && l.typ === 1)) homes.push(l)
    else if (l.typ === 1 || l.typ === 2 || l.typ === 8) works.push(l)
  }
  return { homes, works }
}

// The pavement route between two lots: along the home's street to the workplace's column, then up to its door.
export function route(gen, home, work) {
  const C = gen.C
  const sz = work.z > home.z ? 1 : -1,
    sx = home.x > work.x ? 1 : -1
  const zA = (home.cz + (sz > 0 ? 1 : 0)) * C - sz * PAVEMENT
  const xB = (work.cx + (sx > 0 ? 1 : 0)) * C - sx * PAVEMENT
  const zB = (work.cz + 0.5) * C
  const pts = [
    [(home.cx + 0.5) * C, zA],
    [xB, zA],
    [xB, zB],
  ]
  let length = 0
  for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  return { pts, length }
}

/**
 * count walkers spread over the district's lots; each gets a home and a
 * workplace within ten lots of where it starts (twenty if there is none),
 * a route and a timetable (seconds): out, at work, back, at home.
 * seed: a number that varies the draw (the streamed city gives each block its
 * own); id: (k) -> the walker's id (default 'person:' + k).
 */
export function residents(gen, lots, count = 120, { seed = 0, id = (k) => 'person:' + k } = {}) {
  const { homes, works } = placesOf(lots)
  const people = []
  if (!homes.length || !works.length) return people
  const near = (list, c, r) => list.filter((l) => Math.abs(l.cx - c.cx) <= r && Math.abs(l.cz - c.cz) <= r)
  for (let k = 0; k < count; k++) {
    const q = k + seed
    const start = lots[Math.floor(gen.hsh(q, 17, 310) * lots.length)]
    const hs = near(homes, start, 10).length ? near(homes, start, 10) : near(homes, start, 20).length ? near(homes, start, 20) : homes
    const ws = near(works, start, 10).length ? near(works, start, 10) : near(works, start, 20).length ? near(works, start, 20) : works
    const home = hs[Math.floor(gen.hsh(q, 1, 311) * hs.length)]
    const work = ws[Math.floor(gen.hsh(q, 2, 311) * ws.length)]
    const r = route(gen, home, work)
    const pace = PACE * (0.75 + 0.5 * gen.hsh(q, 3, 312))
    const walk = r.length / pace
    const atWork = 40 + 160 * gen.hsh(q, 4, 313),
      atHome = 40 + 160 * gen.hsh(q, 5, 314)
    people.push({
      id: id(k),
      home: home.id,
      work: work.id,
      route: r,
      pace,
      timetable: { walk, atWork, atHome, cycle: 2 * walk + atWork + atHome, offset: gen.hsh(q, 6, 315) * (2 * walk + atWork + atHome) },
      tint: gen.hsh(q, 7, 316),
    })
  }
  return people
}

/**
 * Where a walker is at time t (s): { x, z, heading (rad, 0 = +z), walking, at }
 * with at one of 'to work', 'at work', 'to home', 'at home'; walked (m) drives the gait.
 */
export function walkerAt(p, t) {
  const { walk, atWork, cycle, offset } = p.timetable
  let u = (((t + offset) % cycle) + cycle) % cycle
  let dir = 0,
    at
  if (u < walk) (at = 'to work'), (dir = 1)
  else if ((u -= walk) < atWork) at = 'at work'
  else if ((u -= atWork) < walk) (at = 'to home'), (dir = -1)
  else at = 'at home'
  const pts = p.route.pts
  if (!dir) {
    const end = at === 'at work' ? pts[pts.length - 1] : pts[0]
    return { x: end[0], z: end[1], heading: 0, walking: false, at, walked: 0 }
  }
  let s = (u / walk) * p.route.length
  if (dir < 0) s = p.route.length - s
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i]
    const L = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (s <= L || i === pts.length - 1) {
      const f = L ? Math.min(1, s / L) : 0
      const dx = (b[0] - a[0]) * dir,
        dz = (b[1] - a[1]) * dir
      return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, heading: Math.atan2(dx, dz), walking: true, at, walked: u * p.pace }
    }
    s -= L
  }
}
