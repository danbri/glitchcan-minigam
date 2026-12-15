// The tools' view of a world's traffic (traffic.js): world.traffic, read by webmcp-world.js. Vehicles are listed
// with the characters (list_characters), located for follow= and go_to follow, steered by steer_character (a place,
// a point, the rank, stop, release), and a person of the crowd hails a cab (goal hail). Moglob (moglob-traffic.js)
// and Drift City (robotaxis.js) both use it. Docs: docs/traffic-20261215.md, section 7.

/**
 * world: the world (its crowd for place goals); t: { traffic, hails, places(), stats() }; scale: world units a
 * metre; toLocal(lon, lat) -> [x, y, z] metres (lon, lat goals; null: none); at(car) -> [x, y, z] world units of
 * the car's roof; toTraffic(x, z) world units -> [x, z] traffic metres; fromCrowd(x, z): the crowd's metres (its
 * places) -> the traffic's.
 */
export function trafficFacade(world, t, { scale, toLocal = null, at: atOf = null, toTraffic = null, fromCrowd = (x, z) => [x, z] }) {
  const traffic = t.traffic
  // a car's roof in world units (the default: the traffic frame is the world frame, scaled)
  const at = atOf ?? ((c) => [c.x * scale, (c.y + 1.2) * scale, c.z * scale])
  // a world-unit point to the traffic's metres
  const fromWorld = toTraffic ?? ((x, z) => [x / scale, z / scale])
  return {
    traffic,
    scale,
    stats: t.stats,
    characters(x, z, n = 8) {
      const [tx, tz] = fromWorld(x, z)
      return traffic.near(tx, tz, 600, n).map((c) => ({ ...traffic.describe(c), name: c.id, at: at(c) }))
    },
    locate(id) {
      const c = traffic.find(String(id).toLowerCase())
      return c ? at(c) : null
    },
    find: (id) => traffic.find(String(id).toLowerCase()),
    places: () => t.places?.() ?? [],
    /** steer_character for a vehicle: { goal, lon, lat, east_m, north_m, action }. */
    steer(id, a, { places = [] } = {}) {
      const c = traffic.find(String(id).toLowerCase())
      if (!c) throw new Error('Unknown vehicle ' + JSON.stringify(id) + '.')
      if (a.action === 'stop') return traffic.steer(c, 'stop')
      if (a.action === 'wander') return traffic.steer(c, 'release')
      if (a.lon != null || a.lat != null) {
        if (!toLocal || a.lon == null || a.lat == null) throw new Error('Give both lon and lat.')
        const [x, , z] = toLocal(a.lon, a.lat)
        return traffic.steer(c, { x, z, name: a.lat.toFixed(5) + ', ' + a.lon.toFixed(5) })
      }
      if (a.east_m != null || a.north_m != null) return traffic.steer(c, { x: c.x + (a.east_m ?? 0), z: c.z - (a.north_m ?? 0), name: 'a point' })
      const g = String(a.goal ?? '')
      if (g === 'rank') return traffic.steer(c, 'rank')
      if (g === 'wander' || g === 'home') return traffic.steer(c, 'release')
      if (g.startsWith('place:')) {
        const id2 = g.slice(6)
        const own = places.find((q) => q.id === id2) ?? t.places?.().find((q) => q.id === id2)
        if (own) return traffic.steer(c, { x: own.x, z: own.z, name: own.name ?? own.id })
        const p = world.characterSystem?.system?.places?.get?.(id2)
        if (!p) throw new Error('Unknown place ' + JSON.stringify(id2) + ' (street:<name>, station:<x,z> or a door id).')
        const [px, pz] = fromCrowd(p.front?.[0] ?? p.x, p.front?.[1] ?? p.z)
        return traffic.steer(c, { x: px, z: pz, name: p.name ?? p.id })
      }
      throw new Error('A vehicle takes goal place:<id> or rank or wander, lon and lat, east_m and north_m, or action stop or wander.')
    },
    /** A person hails a cab (to place id, or their goal's place). */
    hail(personId, placeId = null) {
      const h = t.hails
      if (!h) throw new Error('No crowd here to hail a cab.')
      return h.hailFor(personId, placeId)
    },
    vehicleGoals: ['place:<street:name or door id>', 'rank', 'wander'],
  }
}

