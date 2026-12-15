// People of the shared character system (src/engine/characters/) hail taxis of
// the traffic (traffic.js): a person bound for a place far along their day's
// schedule (home, work, the market) walks to the kerb and hails; a taxi comes,
// stops at the kerb, the person gets in (out of the crowd while riding), the
// taxi drives them to the street by that place and they get out and walk on
// to its door. Agents hail for a person through steer_character (goal hail).
// Docs: docs/traffic-20261215.md, section 4. Lessons: skills/traffic/SKILL.md.

/**
 * traffic: createTraffic; system: createCharacters (people with x, z, indoors, mind.goal; places.get).
 * Options: every (s between looks for someone to hail), chance (a person's chance at a look), maxOpen (hails at
 * once), minDistance (metres to the goal's place to take a taxi), toTraffic / fromTraffic ([x, z] between the
 * crowd's frame and the traffic's), rand. Returns { step(dt), hailFor(person id, place id?), rides }.
 */
export function crowdHails(traffic, system, { every = 2, chance = 0.08, maxOpen = 3, minDistance = 160, toTraffic = (x, z) => [x, z], fromTraffic = (x, z) => [x, z], rand = Math.random, auto = true } = {}) {
  const rides = new Map() // person id -> { hail, goal, person }
  let clock = 0
  const open = () => [...rides.values()].filter((r) => r.hail.state !== 'done' && r.hail.state !== 'lapsed').length
  const placeOf = (p, g) => (g?.place ? system.places.get(g.place) : null)

  /** A person hails a taxi to `place` (a place record of the crowd) or their goal's place. */
  function hailFor(id, placeId = null) {
    const p = system.find(id)
    if (!p) throw new Error('Unknown person ' + JSON.stringify(id) + '.')
    if (p.indoors) throw new Error(p.label + ' is indoors.')
    if (rides.has(p.id)) return status(p.id)
    const goal = p.mind.goal
    const place = placeId ? system.places.get(placeId) : placeOf(p, goal) ?? system.places.get(p.mind.home)
    if (!place) throw new Error('No place ' + JSON.stringify(placeId) + ' for ' + p.label + '.')
    const [tx, tz] = toTraffic(p.x, p.z)
    const hit = traffic.graph.nearest(tx, tz, 60, (L) => L.len > 14)
    if (!hit) throw new Error('No road near ' + p.label + ' (within 60 m).')
    const s = Math.max(6, Math.min(traffic.graph.links[hit.id].len - 6, hit.s))
    // wait on the pavement 1.2 m past the kerb, by the taxi's door
    const [kx, kz] = traffic.kerbPoint(hit.id, s, 1.2)
    const [wx, wz] = fromTraffic(kx, kz)
    const [dx, dz] = toTraffic(place.front?.[0] ?? place.x, place.front?.[1] ?? place.z)
    const keep = goal?.kind === 'go' && goal.why === 'waiting for a cab' ? null : goal
    const until = system.time + 600
    p.mind.goal = { kind: 'go', target: [wx, wz], from: 'agent', why: 'waiting for a cab', until, since: system.time }
    p.arrived = false
    p.mind.remember?.(system.time, 'hailed a cab')
    const ride = { person: p.id, goal: keep ?? { kind: place.kind === 'work' ? 'work' : 'home', place: place.id, from: 'rules', why: 'after a cab ride' }, place: place.id }
    ride.hail = traffic.hail({
      who: p.id,
      x: tx,
      z: tz,
      to: { x: dx, z: dz, name: place.name ?? place.id },
      // in when the person stands by the cab
      ready: (cab) => {
        const [px, pz] = toTraffic(p.x, p.z)
        return Math.hypot(px - cab.x, pz - cab.z) < 6
      },
      onBoard: () => {
        p.indoors = p.mind.indoors = true
        p.active = false
        p.activity = 'indoors'
        p.mind.goal = { kind: 'wait', from: 'agent', why: 'riding a cab', until: system.time + 900, since: system.time }
        p.mind.remember?.(system.time, 'got in a cab')
      },
      onAlight: (cab) => {
        // out on the pavement by the cab's kerb door, then on to the place
        const L = traffic.graph.links[cab.link]
        const [ax, az] = L ? traffic.kerbPoint(cab.link, cab.s, 1.2) : [cab.x, cab.z]
        const [x, z] = fromTraffic(ax, az)
        p.x = x
        p.z = z
        p.indoors = p.mind.indoors = false
        p.active = true
        p.activity = 'stand'
        p.mind.goal = { ...ride.goal, since: system.time, until: system.time + 300 }
        p.arrived = false
        p.mind.remember?.(system.time, 'got out of a cab', ride.place)
        rides.delete(p.id)
      },
    })
    rides.set(p.id, ride)
    return status(p.id)
  }
  function status(id) {
    const r = rides.get(id)
    if (!r) return null
    return { person: id, hail: r.hail.id, state: r.hail.state, cab: r.hail.cab?.id ?? null, to: r.hail.to.name }
  }
  /** Look for someone bound far away, now and then; drop rides whose hail lapsed. */
  function step(dt) {
    clock += dt
    for (const [id, r] of rides)
      if (r.hail.state === 'lapsed') {
        const p = system.find(id)
        if (p && p.mind.goal?.why === 'waiting for a cab') p.mind.goal = { ...r.goal, since: system.time, until: system.time + 300 }
        rides.delete(id)
      }
    if (!auto || clock < every) return
    clock = 0
    if (open() >= maxOpen) return
    for (const p of system.people) {
      if (p.indoors || rides.has(p.id)) continue
      const g = p.mind.goal
      if (!g || g.from === 'agent' || !['home', 'work', 'eat', 'browse'].includes(g.kind)) continue
      const pl = placeOf(p, g)
      if (!pl || Math.hypot(pl.x - p.x, pl.z - p.z) < minDistance) continue
      if (rand() > chance) continue
      try {
        hailFor(p.id)
      } catch {
        continue
      }
      if (open() >= maxOpen) break
    }
  }
  return { step, hailFor, rides, status }
}
