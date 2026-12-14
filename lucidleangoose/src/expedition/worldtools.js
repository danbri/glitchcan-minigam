// Shared by Lucid Goose's in-page API and WebMCP. Preserve Drift's seven
// tool names and destination listing while exposing city addresses as well.
const WORLD_API = 'drift-1'
function worldWhere() {
  const [lead, where, far] = statusParts(true)
  const visit = NAV.mode === 'visit' ? NAV.visit : null
  const space = NAV.mode === 'space' ? NAV.space : null
  const trip = NAV.mode === 'trip' ? NAV.trip : null
  const destination = space
    ? DESTS.find((d) => d.space === space.kind && (d.space !== 3 || d.moon === space.moon))
    : trip?.dest || visit?.to || NAV.site
  return {
    app: 'drift',
    api_version: WORLD_API,
    id: destination?.id ?? null,
    place: visit?.to.name || where || NAV.siteName,
    doing: lead || 'Here',
    altitude: far || null,
    site: NAV.site.id,
    mode: NAV.mode,
    arriving: !!trip || !!(visit && visit.t < visit.T),
    venue: roomNow()?.id ?? null,
    time: ['day', 'dusk', 'night', 'snow'][todIdx],
    world: 'Titan',
    // where the camera is and looks, in IAU_2015:60600 (titanWhere in titan.js)
    at: titanWhere(),
    // Drift's local metres (x east, y up, z south) from the landing site's anchor; null away from the surface
    local: NAV.cam ? null : { x: Math.round((st.x + REG.ox) * 100) / 100, y: Math.round(st.y * 100) / 100, z: Math.round((st.z + REG.oz) * 100) / 100, anchor: NAV.site.id },
    ...(TITAN_CLOCK.instant && TITAN_CLOCK.look === ['day', 'dusk', 'night', 'snow'][todIdx]
      ? { clock: { ...TITAN_CLOCK } }
      : {}),
  }
}
// The titan-utc clock (the engine's titan-time.js computes the Sun; this keeps what it set). Cleared by a lighting name.
const TITAN_CLOCK = { instant: null, look: null, sun_iau: null }
// IAU body-fixed axes are [our X, our Z, our Y] (titan.js, "coordinates on Titan").
const fromIau = (v) => [v[0], v[2], v[1]]
// Drift city's own frame at its anchor (58 N 42 E): the city's addresses are local metres from it.
const HOME_FRAME = frameAt(llDir(HOME_DEST.lat, HOME_DEST.lon))
function homeDir(x, z) {
  const R0 = TITAN_RM, U = HOME_FRAME.U, E = HOME_FRAME.E, N = HOME_FRAME.N
  return norm3([0, 1, 2].map((i) => U[i] * R0 + E[i] * x - N[i] * z))
}
function homeLocal(dir) {
  const u = dot3(dir, HOME_FRAME.U)
  if (u <= 0.5) return null
  return [(dot3(dir, HOME_FRAME.E) * TITAN_RM) / u, (-dot3(dir, HOME_FRAME.N) * TITAN_RM) / u]
}
function geoOf(dir) {
  const g = geoOfDir(dir)
  return { lat: r6(g.lat), lon: r6(g.lon) }
}
function arcKm(a, b) {
  return (Math.acos(clampv(dot3(a, b), -1, 1)) * TITAN_RM) / 1000
}
// what is at a point (lat, lon east) or at the view's ground point: the region, the nearest named features,
// destinations and city addresses
function worldFeaturesAt(args) {
  let dir
  if (args.lat != null) dir = llDir(args.lat, -args.lon)
  else {
    const w = titanWhere()
    dir = llDir(w.lat, w.lonW)
  }
  const near = (list, km) =>
    list
      .map((x) => ({ ...x, distance_km: Math.round(arcKm(dir, x.dir) * 100) / 100 }))
      .filter((x) => x.distance_km <= km)
      .sort((a, b) => a.distance_km - b.distance_km)
  const region = regionAt(dir)
  const features = near(FEATURES.map((f) => ({ name: f.name, kind: 'feature', radius_km: f.r, dir: f.dir, ...geoOf(f.dir) })), 3000)
    .slice(0, 5)
    .map(({ dir: _, ...f }) => ({ ...f, inside: f.distance_km <= f.radius_km }))
  const dests = near(DESTS.filter((d) => !d.space).map((d) => ({ id: d.id, name: d.name, kind: 'destination', dir: llDir(d.lat, d.lon), ...geoOf(llDir(d.lat, d.lon)) })), 20000)
    .slice(0, 3)
    .map(({ dir: _, ...d }) => d)
  const city = near(PLACES.map((p) => ({ id: p.id, name: p.name, kind: p.room ? 'venue' : 'city', dir: homeDir(p.x, p.z), ...geoOf(homeDir(p.x, p.z)) })), 5)
    .slice(0, 5)
    .map(({ dir: _, ...p }) => p)
  return { crs: TITAN_CRS, at: geoOf(dir), region: region.name, features, destinations: dests, addresses: city }
}
// go to a point on Titan (lat, lon east). In the city's area (within 9 km of its anchor) the camera is placed over
// the point at once; elsewhere a trip (or a hop, with instant) to a landing site there.
function worldGoPoint(args) {
  const lat = Number(args.lat), lon = Number(args.lon)
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 360)) throw new Error('Give lat (-90..90) and lon (degrees east).')
  const dir = llDir(lat, -lon)
  const local = homeLocal(dir)
  depart()
  if (local && Math.hypot(local[0], local[1]) < 9000) {
    if (NAV.site.id !== 'home' || NAV.mode !== 'surface') hop(HOME_DEST)
    st.x = local[0] - REG.ox
    st.z = local[1] - REG.oz
    st.y = Math.max(terrSurfAt(st.x, st.z), 0) + (Number(args.alt_m) > 0 ? Number(args.alt_m) : 120)
    st.vx = st.vy = st.vz = 0
    return { ...worldWhere(), found: { kind: 'point', lat, lon, in_city: true, instant: true } }
  }
  const g = geoOfDir(dir)
  const region = regionAt(dir)
  const dest = { id: 'point', name: region.name + ' (' + lat.toFixed(2) + ', ' + lon.toFixed(2) + ')', lat: g.lat, lon: g.lonW, type: region.type, note: 'A landing site at ' + lat.toFixed(3) + ' N, ' + lon.toFixed(3) + ' E (' + region.name + ').' }
  if (args.instant) hop(dest)
  else startTrip(dest)
  return { ...worldWhere(), found: { kind: 'point', lat, lon, region: region.name } }
}
// set the light from a titan-utc instant: the Sun's direction in IAU body-fixed axes (titan-time.js in the engine)
function worldSetSun(args) {
  const v = args.sun_iau
  if (!Array.isArray(v) || v.length !== 3 || !v.every(Number.isFinite)) throw new Error('sun_iau is a unit vector [x, y, z].')
  const look = args.look
  if (!['day', 'dusk', 'night'].includes(look)) throw new Error('look is day, dusk or night.')
  taleWantTime(look)
  const sunT = norm3(fromIau(v))
  const loc = toLocal(NAV.siteF, sunT)
  NAV.sunT = sunT
  NAV.sunOverride = loc[1] > -0.05 ? norm3(loc) : null
  Object.assign(TITAN_CLOCK, { instant: args.instant ?? null, look, sun_iau: v.slice() })
  return worldWhere()
}
function worldFind(query, scope) {
  const q = String(query || '')
    .trim()
    .toLowerCase()
  scope ??= q ? 'all' : 'destinations'
  if (!['destinations', 'city', 'all'].includes(scope)) throw new Error('Unknown place scope.')
  const matches = (p) => !q || p.id.includes(q) || p.name.toLowerCase().includes(q)
  const places = []
  if (scope !== 'city') {
    for (const d of DESTS)
      if (matches(d)) places.push({ id: d.id, name: d.name, kind: d.space ? 'space' : 'surface' })
  }
  if (scope !== 'destinations') {
    for (const p of PLACES)
      if (matches(p)) places.push({ id: p.id, name: p.name, kind: p.room ? 'venue' : 'city' })
  }
  return places
}
function worldGo(args) {
  const q = String(args.place ?? '')
    .trim()
    .toLowerCase()
  if (!q) throw new Error('Give a place name or id, or lat and lon.')
  const results = worldFind(q, 'all')
  const found = results.find((x) => x.id === q || x.name.toLowerCase() === q) || results[0]
  if (!found) throw new Error('Unknown place. Use find_places.')
  // Reject bad requests before interrupting the opening, guide or story.
  depart()
  if (args.instant) jump(found.id)
  else if (found.kind === 'city' || found.kind === 'venue') visitAddress(found.id)
  else goTo(found.id)
  return { ...worldWhere(), found }
}
const WORLD_TOOLS = [
  {
    name: 'get_view',
    readOnly: true,
    description: 'Current camera, destination id, arrival state, venue and time.',
    inputSchema: { type: 'object', properties: {} },
    run: () => worldWhere(),
  },
  {
    name: 'describe_view',
    readOnly: true,
    description: 'Describe the view in one sentence.',
    inputSchema: { type: 'object', properties: {} },
    run: () => {
      const w = worldWhere()
      const when = w.time === 'snow' ? 'in the snow' : w.time === 'day' ? 'by day' : 'at ' + w.time
      const target = w.mode === 'trip' ? NAV.trip.dest : w.mode === 'space' ? destById(w.id) : null
      const place = target?.name || w.place
      const motion = w.arriving ? 'Flying to ' : 'At '
      const detail = target?.space ? '' : ' on Titan, ' + when
      return { ...w, text: motion + place + detail + '.' }
    },
  },
  {
    name: 'find_places',
    readOnly: true,
    description:
      'List destinations. Search by name or id across city venues, Titan and space. Use scope all for every address.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        scope: { type: 'string', enum: ['destinations', 'city', 'all'] },
      },
    },
    run: (a) => ({ places: worldFind(a.query, a.scope) }),
  },
  {
    name: 'go_to',
    description:
      'Travel to any place returned by find_places, or to a point on Titan (lat, lon east; IAU_2015:60600). Set instant for a direct jump.',
    inputSchema: {
      type: 'object',
      properties: {
        place: { type: 'string' },
        lat: { type: 'number', minimum: -90, maximum: 90 },
        lon: { type: 'number', minimum: -360, maximum: 360 },
        alt_m: { type: 'number', minimum: 1, maximum: 5000 },
        instant: { type: 'boolean' },
      },
    },
    run: (a) => (a.place == null && a.lat != null ? worldGoPoint(a) : worldGo(a)),
  },
  {
    name: 'features_at',
    readOnly: true,
    description:
      'What is at a point on Titan (lat, lon east; IAU_2015:60600) or under the view: the region, the nearest named features, landing sites and city addresses with distances in km.',
    inputSchema: {
      type: 'object',
      properties: { lat: { type: 'number', minimum: -90, maximum: 90 }, lon: { type: 'number', minimum: -360, maximum: 360 } },
    },
    run: (a) => worldFeaturesAt(a),
  },
  {
    name: 'set_time',
    description:
      'Choose day, dusk, night or snow lighting; or (from the titan-utc time system) the Sun direction sun_iau in Titan body-fixed axes with its look.',
    inputSchema: {
      type: 'object',
      properties: {
        time: { type: 'string', enum: ['day', 'dusk', 'night', 'snow'] },
        sun_iau: { type: 'array', items: { type: 'number' }, minItems: 3, maxItems: 3 },
        look: { type: 'string', enum: ['day', 'dusk', 'night'] },
        instant: { type: 'string' },
      },
    },
    run: (a) => {
      if (a.sun_iau) return worldSetSun(a)
      if (!['day', 'dusk', 'night', 'snow'].includes(a.time))
        throw new Error('Use day, dusk, night or snow.')
      TITAN_CLOCK.instant = TITAN_CLOCK.look = TITAN_CLOCK.sun_iau = null
      taleWantTime(a.time)
      return worldWhere()
    },
  },
  {
    name: 'start_tour',
    description:
      'Start the Grand tour of Titan and Saturn, or a short or full narrated tour of Drift City.',
    inputSchema: {
      type: 'object',
      properties: { route: { type: 'string', enum: ['grand', 'short', 'full'] } },
    },
    run: ({ route = 'grand' }) => {
      if (!['grand', 'short', 'full'].includes(route)) throw new Error('Unknown tour.')
      depart()
      if (route === 'grand') goTo('tour')
      else guideStart(route)
      return worldWhere()
    },
  },
  {
    name: 'stop_tour',
    description: 'End the narrated flight or pause the Grand tour.',
    inputSchema: { type: 'object', properties: {} },
    run: () => {
      if (GUIDE.on) guideStop(false)
      tourHold()
      return worldWhere()
    },
  },
]
function worldToolCall(name, args) {
  const t = WORLD_TOOLS.find((x) => x.name === name)
  if (!t) throw new Error('Unknown Titan tool.')
  return t.run(args && typeof args === 'object' ? args : {})
}
